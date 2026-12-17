/**
 * Service worker du jeu : il garde une copie de tous les fichiers du jeu pour qu'il se
 * relance sans connexion, et laisse une nouvelle version remplacer proprement l'ancienne.
 *
 * Ce fichier n'est pas importé par le jeu : à la compilation, scripts/pwa.ts le convertit
 * en JavaScript, y ajoute SW_BUILD (liste des fichiers et nom du cache, qui change à chaque
 * nouvelle version) et le publie sous le nom sw.js.
 *
 * Fonctionnement :
 * - installation : tous les fichiers de la version sont mis en cache ;
 * - activation : les caches des anciennes versions sont supprimés ;
 * - requêtes : le jeu est servi depuis le cache, puis depuis le réseau s'il manque un fichier ;
 * - mise à jour : la nouvelle version attend que le joueur clique sur « Mettre à jour »
 *   (message SKIP_WAITING), ou que tous les onglets du jeu soient fermés.
 */

interface SwBuild {
  /** Nom du cache de cette version (contient une empreinte de tous les fichiers). */
  cache: string;
  /** Fichiers à garder, relatifs au dossier du jeu. */
  files: readonly string[];
}
declare const SW_BUILD: SwBuild;

interface ExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}
interface FetchEvent extends ExtendableEvent {
  readonly request: Request;
  respondWith(response: Promise<Response> | Response): void;
}
interface ServiceWorkerScope {
  readonly registration: ServiceWorkerRegistration;
  readonly location: Location;
  readonly clients: { claim(): Promise<void> };
  skipWaiting(): Promise<void>;
  addEventListener(type: 'install' | 'activate', listener: (event: ExtendableEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: FetchEvent) => void): void;
  addEventListener(type: 'message', listener: (event: MessageEvent<unknown>) => void): void;
}
declare const self: ServiceWorkerScope;

/** Tous les caches du jeu commencent ainsi : on ne touche jamais à ceux d'un autre site. */
const CACHE_PREFIX = 'cybersecurity_tycoon-';
const scope = self.registration.scope;
const pageUrl = new URL('index.html', scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SW_BUILD.cache).then((cache) =>
      // « reload » : on prend les fichiers sur le serveur, pas dans le cache HTTP du navigateur.
      cache.addAll(SW_BUILD.files.map((file) => new Request(new URL(file, scope).href, { cache: 'reload' }))),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== SW_BUILD.cache).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (typeof data === 'object' && data !== null && (data as { type?: unknown }).type === 'SKIP_WAITING') void self.skipWaiting();
});

async function fromCacheOrNetwork(request: Request, cacheKey: string | Request, ignoreSearch: boolean): Promise<Response> {
  const cache = await caches.open(SW_BUILD.cache);
  // ignoreVary : la page et ses scripts sont les mêmes fichiers, quels que soient les en-têtes envoyés.
  const cached = await cache.match(cacheKey, { ignoreSearch, ignoreVary: true });
  return cached ?? fetch(request);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  // Ouverture du jeu (avec ou sans paramètres dans l'adresse) : la page de cette version.
  if (request.mode === 'navigate') event.respondWith(fromCacheOrNetwork(request, pageUrl, true));
  else event.respondWith(fromCacheOrNetwork(request, request, false));
});

export {};
