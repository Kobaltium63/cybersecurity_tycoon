/**
 * Étape 6 : jeu installable, relancé sans connexion, mise à jour qui remplace l'ancienne
 * version, sons qui attendent une première action, image de partage.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const stagiaire = (page: Page) => page.locator('[data-defense="stagiaire"]');

async function clickDuck(page: Page, times: number): Promise<void> {
  const duck = page.locator('.duck-button');
  for (let i = 0; i < times; i++) await duck.click();
}

/** Attend que le service worker ait tout mis en cache et contrôle la page. */
async function waitForOfflineReady(page: Page): Promise<void> {
  await page.waitForFunction(async () => {
    const registration = await navigator.serviceWorker.ready;
    return registration.active?.state === 'activated' && navigator.serviceWorker.controller !== null;
  });
}

test('le jeu est installable : manifeste, icônes, service worker', async ({ page }) => {
  await page.goto('./');
  const manifestUrl = await page.locator('link[rel="manifest"]').evaluate((link) => (link as HTMLLinkElement).href);
  const manifest = await (await page.request.get(manifestUrl)).json();
  expect(manifest).toMatchObject({ name: 'Cybersecurity Tycoon', display: 'standalone', start_url: './', lang: 'fr' });
  for (const icon of manifest.icons as { src: string; type: string }[]) {
    const response = await page.request.get(new URL(icon.src, manifestUrl).href);
    expect(response.ok(), icon.src).toBe(true);
    expect(response.headers()['content-type']).toContain(icon.type);
  }
  await waitForOfflineReady(page);

  // Le navigateur lui-même confirme que rien n'empêche l'installation.
  const cdp = await page.context().newCDPSession(page);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  expect(installabilityErrors).toEqual([]);
});

test('le jeu se relance sans connexion et retrouve la partie', async ({ page, context }, testInfo) => {
  await page.goto('./');
  await waitForOfflineReady(page);
  await clickDuck(page, 11);
  await stagiaire(page).locator('.buy-btn').click();
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');

  await context.setOffline(true);
  await page.reload();
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');
  await expect(page.locator('.duck-button')).toBeVisible();

  // Comme un lancement depuis l'écran d'accueil : un nouvel onglet, toujours sans réseau.
  const relaunched = await context.newPage();
  await relaunched.goto('./');
  await expect(stagiaire(relaunched).locator('.defense-owned')).toHaveText('1');
  await clickDuck(relaunched, 3);
  await relaunched.screenshot({ path: testInfo.outputPath('hors-ligne.png') });
  await context.setOffline(false);
});

/**
 * Petit serveur qui publie une copie du jeu compilé, comme GitHub Pages : on peut ensuite
 * y « publier » une nouvelle version en modifiant les fichiers de la copie.
 */
async function servedCopy(): Promise<{ root: string; url: string; close: () => Promise<void> }> {
  const root = mkdtempSync(join(tmpdir(), 'cybersecurity_tycoon-'));
  cpSync(fileURLToPath(new URL('../../dist/', import.meta.url)), root, { recursive: true });
  const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webmanifest': 'application/manifest+json',
  };
  const prefix = '/cybersecurity_tycoon/';
  const server = createServer((request, response) => {
    const path = decodeURIComponent((request.url ?? '/').split('?')[0] ?? '/');
    if (!path.startsWith(prefix) || path.includes('..')) {
      response.writeHead(404).end();
      return;
    }
    const file = join(root, path.slice(prefix.length) || 'index.html');
    try {
      const body = readFileSync(file);
      response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'max-age=600' });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    root,
    url: `http://127.0.0.1:${port}${prefix}`,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
        rmSync(root, { recursive: true, force: true });
      }),
  };
}

test('une nouvelle version remplace l’ancienne, sans perdre la partie', async ({ page }, testInfo) => {
  const site = await servedCopy();
  try {
    await page.goto(site.url);
    await waitForOfflineReady(page);
    await clickDuck(page, 11);
    await stagiaire(page).locator('.buy-btn').click();
    const gameCaches = () => page.evaluate(async () => (await caches.keys()).filter((name) => name.startsWith('cybersecurity_tycoon-')));
    const [oldCache] = await gameCaches();
    expect(oldCache).toBeDefined();

    // Nouvelle version publiée : la page change (une marque), donc sw.js et son cache aussi.
    const indexFile = join(site.root, 'index.html');
    writeFileSync(indexFile, readFileSync(indexFile, 'utf-8').replace('<head>', '<head><meta name="version-de-test" content="2">'));
    const swFile = join(site.root, 'sw.js');
    writeFileSync(swFile, readFileSync(swFile, 'utf-8').replace(/"cache":"cybersecurity_tycoon-[0-9a-f]+"/, '"cache":"cybersecurity_tycoon-nouvelle"'));

    // Le jeu vérifie les mises à jour quand on revient dessus ; ici, on le lui demande.
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update());
    const banner = page.locator('.banner-update');
    await expect(banner).toContainText('nouvelle version');
    // Tant que le joueur n'a pas cliqué, l'ancienne version continue de tourner.
    await expect(page.locator('meta[name="version-de-test"]')).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath('mise-a-jour.png') });

    await Promise.all([page.waitForEvent('load'), banner.getByRole('button', { name: 'Mettre à jour' }).click()]);
    await expect(page.locator('meta[name="version-de-test"]')).toHaveCount(1);
    await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');
    await expect(page.locator('.banner-update')).toHaveCount(0);
    // L'ancien cache a été supprimé : il ne reste que la nouvelle version.
    await expect.poll(gameCaches).toEqual(['cybersecurity_tycoon-nouvelle']);
  } finally {
    await site.close();
  }
});

test('les sons attendent une première action et se coupent dans « Plus »', async ({ page }) => {
  // Compte les contextes audio créés par la page.
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    const counter = window as unknown as { audioContexts: number };
    counter.audioContexts = 0;
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        counter.audioContexts += 1;
      }
    };
  });
  const audioContexts = () => page.evaluate(() => (window as unknown as { audioContexts: number }).audioContexts);

  await page.goto('./');
  await page.waitForTimeout(1000);
  expect(await audioContexts()).toBe(0);
  await clickDuck(page, 1);
  expect(await audioContexts()).toBe(1);

  await page.locator('#tab-more').click();
  const sound = page.getByRole('checkbox', { name: /^Sons/ });
  await expect(sound).toBeChecked();
  await sound.uncheck();
  await page.reload();
  await page.locator('#tab-more').click();
  await expect(page.getByRole('checkbox', { name: /^Sons/ })).not.toBeChecked();
  // Sur téléphone, on revient à l'onglet du canard (sur PC, il est toujours visible).
  const defensesTab = page.locator('#tab-defenses');
  if (await defensesTab.isVisible()) await defensesTab.click();
  await clickDuck(page, 3);
  expect(await audioContexts()).toBe(0);
});

test('le lien partagé affiche une image d’aperçu', async ({ page }) => {
  await page.goto('./');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toBe('https://kobaltium63.github.io/cybersecurity_tycoon/share.png');
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  // Le fichier publié avec le jeu fait bien 1200 × 630.
  const response = await page.request.get('share.png');
  expect(response.headers()['content-type']).toContain('image/png');
  const png = await response.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});
