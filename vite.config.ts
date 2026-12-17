import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { serviceWorkerPlugin } from './scripts/pwa.ts';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string };

// Le jeu est publié sur https://kobaltium63.github.io/cybersecurity_tycoon/
export default defineConfig({
  base: '/cybersecurity_tycoon/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    target: 'es2022',
  },
  // Jeu installable et jouable sans connexion : voir src/pwa/serviceWorker.ts.
  plugins: [serviceWorkerPlugin()],
});
