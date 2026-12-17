/**
 * Côté page de l'application installable (PWA) :
 * - enregistre le service worker (seulement dans la version compilée) ;
 * - propose « Mettre à jour » quand une nouvelle version est prête ;
 * - affiche, dans « Plus », comment installer le jeu sur l'écran d'accueil.
 */
import { t } from '../i18n/index.ts';
import { el, setText } from './dom.ts';

export interface UpdateHandlers {
  /** Une nouvelle version attend : `apply` l'installe puis recharge la page. */
  onUpdateReady(apply: () => void): void;
  /** Juste avant de recharger : sauvegarder la partie. */
  beforeReload(): void;
}

/** Vérifie s'il existe une nouvelle version toutes les 30 minutes, et au retour sur le jeu. */
const UPDATE_CHECK_MS = 30 * 60 * 1000;

export function registerServiceWorker(handlers: UpdateHandlers): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const container = navigator.serviceWorker;
  let updateRequested = false;
  let reloading = false;
  // Le nouveau service worker a pris la main : on recharge, mais seulement si le joueur
  // l'a demandé (la toute première installation prend aussi la main, sans recharger).
  container.addEventListener('controllerchange', () => {
    if (!updateRequested || reloading) return;
    reloading = true;
    window.location.reload();
  });

  let offered: ServiceWorker | null = null;
  const offer = (worker: ServiceWorker) => {
    if (offered === worker) return;
    offered = worker;
    handlers.onUpdateReady(() => {
      updateRequested = true;
      handlers.beforeReload();
      worker.postMessage({ type: 'SKIP_WAITING' });
    });
  };

  container
    .register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
    .then((registration) => {
      // Une version déjà téléchargée attend (par exemple pendant une visite précédente).
      if (registration.waiting && container.controller) offer(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && container.controller) offer(worker);
        });
      });
      const check = () => void registration.update().catch(() => undefined);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) check();
      });
      window.setInterval(check, UPDATE_CHECK_MS);
    })
    .catch(() => {
      // Sans service worker (navigation privée, navigateur ancien), le jeu marche en ligne.
    });
}

/** Évènement non standard de Chrome et Edge qui permet d'ouvrir la fenêtre d'installation. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Section « Installer le jeu » de l'onglet Plus. */
export function installSection(): HTMLElement {
  const status = el('p', { class: 'hint', role: 'status' });
  const button = el('button', { type: 'button', class: 'btn btn-primary', text: t.install.button, hidden: true });
  const howTo = el('ul', { class: 'install-steps hint' }, ...t.install.steps.map((step) => el('li', { text: step })));
  let deferred: InstallPromptEvent | null = null;

  const refresh = () => {
    const installed = isStandalone();
    button.hidden = installed || deferred === null;
    howTo.hidden = installed || deferred !== null;
    setText(status, installed ? t.install.installed : '');
  };

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event as InstallPromptEvent;
    refresh();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    refresh();
    setText(status, t.install.done);
  });
  button.addEventListener('click', async () => {
    const prompt = deferred;
    if (!prompt) return;
    deferred = null;
    await prompt.prompt();
    const choice = await prompt.userChoice.catch(() => null);
    refresh();
    if (choice?.outcome === 'accepted') setText(status, t.install.done);
  });
  refresh();

  const id = 'install-title';
  return el(
    'section',
    { class: 'more-section', 'aria-labelledby': id },
    el('h3', { id, class: 'more-title', text: t.install.title }),
    el('p', { class: 'hint', text: t.install.help }),
    button,
    howTo,
    status,
  );
}
