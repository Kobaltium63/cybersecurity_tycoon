/**
 * Extension Vite qui fabrique le service worker (sw.js) à la compilation.
 *
 * Elle relève tous les fichiers produits (page, scripts, styles, icônes, manifeste), en
 * calcule une empreinte, puis publie src/pwa/serviceWorker.ts converti en JavaScript avec
 * cette liste. Si un seul fichier change, l'empreinte change, donc le nom du cache et le
 * contenu de sw.js aussi : le navigateur voit qu'une nouvelle version existe.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { transformWithOxc, type Plugin } from 'vite';

export const SERVICE_WORKER_FILE = 'sw.js';
const CACHE_PREFIX = 'cybersecurity_tycoon-';

/** Fichiers publiés mais inutiles hors ligne : l'image de partage n'est lue que par les réseaux sociaux. */
const NOT_CACHED = [/\.map$/, /^share\.png$/, new RegExp(`^${SERVICE_WORKER_FILE.replace('.', '\\.')}$`)];

export interface BuiltFile {
  name: string;
  content: string | Uint8Array;
}

/** Liste triée des fichiers à garder pour jouer sans connexion. */
export function precacheList(names: readonly string[]): string[] {
  return [...new Set(names)].filter((name) => !NOT_CACHED.some((pattern) => pattern.test(name))).sort();
}

/** Nom du cache d'une version : il dépend du contenu de tous les fichiers gardés. */
export function cacheName(files: readonly BuiltFile[]): string {
  const hash = createHash('sha256');
  for (const file of [...files].sort((a, b) => a.name.localeCompare(b.name))) {
    hash.update(file.name);
    hash.update('\0');
    hash.update(file.content);
    hash.update('\0');
  }
  return CACHE_PREFIX + hash.digest('hex').slice(0, 16);
}

function listFiles(dir: string, root = dir): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? listFiles(path, root) : [relative(root, path).split(sep).join('/')];
  });
}

export function serviceWorkerPlugin(): Plugin {
  let publicDir = '';
  return {
    name: 'cybersecurity-tycoon:service-worker',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    async generateBundle(_options, bundle) {
      const files: BuiltFile[] = Object.values(bundle).map((item) => ({
        name: item.fileName,
        content: item.type === 'chunk' ? item.code : item.source,
      }));
      if (publicDir) {
        for (const name of listFiles(publicDir)) files.push({ name, content: readFileSync(join(publicDir, name)) });
      }
      if (!files.some((file) => file.name === 'index.html')) this.error('index.html introuvable : le service worker ne peut pas être créé.');

      const names = precacheList(files.map((file) => file.name));
      const kept = files.filter((file) => names.includes(file.name));
      const build = { cache: cacheName(kept), files: names };

      const sourcePath = new URL('../src/pwa/serviceWorker.ts', import.meta.url);
      const { code } = await transformWithOxc(readFileSync(sourcePath, 'utf-8'), 'serviceWorker.ts', { lang: 'ts' });
      // Un service worker classique n'est pas un module : on retire l'« export {} » de fin.
      const body = code.replace(/^\s*export\s*\{\s*\};?\s*$/m, '');
      this.emitFile({
        type: 'asset',
        fileName: SERVICE_WORKER_FILE,
        source: `// Généré par scripts/pwa.ts à partir de src/pwa/serviceWorker.ts.\nconst SW_BUILD = ${JSON.stringify(build)};\n${body}`,
      });
    },
  };
}
