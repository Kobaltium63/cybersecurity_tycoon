import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v1Save = JSON.parse(readFileSync(new URL('../fixtures/save-v1-etape1.json', import.meta.url), 'utf-8'));

/**
 * Partie de l'étape 1 enregistrée à l'instant, temps du jeu arrêté. La visibilité de la page
 * est pilotée par le test (window.__hidden), comme quand le joueur change d'application.
 */
async function start(page: Page) {
  const save = JSON.stringify({ ...v1Save, savedAt: Date.now() });
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
      const win = window as unknown as { __hidden?: boolean };
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => win.__hidden === true });
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => (win.__hidden === true ? 'hidden' : 'visible'),
      });
    },
    [SAVE_KEY, save] as const,
  );
  await page.clock.install({ time: new Date('2026-12-16T10:00:00') });
  await page.goto('./');
  await page.clock.pauseAt(new Date('2026-12-16T10:00:01'));
  await page.clock.runFor(100);
}

async function setHidden(page: Page, hidden: boolean) {
  await page.evaluate((value) => {
    (window as unknown as { __hidden?: boolean }).__hidden = value;
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}

async function playTime(page: Page): Promise<string> {
  await page.locator('#tab-more').click();
  const text = (await page.locator('.stats-row').filter({ hasText: 'Temps de jeu' }).textContent()) ?? '';
  return text.replace('Temps de jeu', '').trim();
}

test('retour après un onglet caché : gains récupérés et affichage à jour', async ({ page }) => {
  await start(page);
  const moneyBefore = await page.locator('.money-value').textContent();

  // Le joueur passe sur une autre application pendant 2 heures.
  await setHidden(page, true);
  await page.clock.fastForward(2 * 3600 * 1000);
  await setHidden(page, false);
  await page.clock.runFor(100);

  const welcome = page.getByRole('dialog', { name: 'Bon retour !' });
  await expect(welcome).toBeVisible();
  await expect(welcome).toContainText('2 h');
  await welcome.getByRole('button', { name: 'Récupérer' }).click();
  await expect(welcome).toBeHidden();

  // Le compteur montre les gains récupérés, sans attendre une autre action du joueur.
  await expect(page.locator('.money-value')).not.toHaveText(moneyBefore ?? '');
  // L'absence n'est comptée qu'une fois : elle ne s'ajoute pas au temps de jeu.
  expect(await playTime(page)).toMatch(/^\d+ s$/);
});

test('retour après une mise en veille sans changement d’onglet : gains récupérés', async ({ page }, testInfo) => {
  await start(page);
  const moneyBefore = await page.locator('.money-value').textContent();

  // L'appareil se met en veille : la page est figée sans être signalée comme cachée,
  // puis reprend 2 heures plus tard.
  await page.clock.fastForward(2 * 3600 * 1000);
  await page.clock.runFor(100);

  const welcome = page.getByRole('dialog', { name: 'Bon retour !' });
  await expect(welcome).toBeVisible();
  await expect(welcome).toContainText('2 h');
  await page.screenshot({ path: testInfo.outputPath('1-retour-veille.png') });
  await welcome.getByRole('button', { name: 'Récupérer' }).click();
  await expect(welcome).toBeHidden();
  await expect(page.locator('.money-value')).not.toHaveText(moneyBefore ?? '');
  await page.screenshot({ path: testInfo.outputPath('2-apres-recuperer.png') });
});
