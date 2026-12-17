/**
 * Bouton caché de relance de la Boulangerie du coin : il apparaît avec ?relance-boulangerie
 * dans l'adresse, et une fois activé, le contrat se signe à nouveau dès qu'il se termine.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));

async function seed(page: Page) {
  const save = JSON.stringify({ ...v3Save, savedAt: Date.now(), contract: null });
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
    },
    [SAVE_KEY, save] as const,
  );
}

/** Avance l'horloge de la page par petits pas, pour que la boucle de jeu suive. */
async function forward(page: Page, seconds: number) {
  let remaining = seconds * 1000;
  while (remaining > 0) {
    const step = Math.min(remaining, 5000);
    await page.clock.fastForward(step);
    remaining -= step;
  }
  await page.clock.runFor(600);
}

test('sans le paramètre, pas de bouton de relance', async ({ page }) => {
  await seed(page);
  await page.goto('./');
  await expect(page.locator('.duck-button')).toBeVisible();
  await expect(page.locator('#relance-boulangerie-cachee')).toHaveCount(0);
});

test('la Boulangerie se relance toute seule à chaque fin', async ({ page }, testInfo) => {
  await seed(page);
  await page.clock.install();
  await page.goto('./?relance-boulangerie');
  const toggle = page.locator('#relance-boulangerie-cachee');
  await expect(toggle).toHaveText('Relance auto : Boulangerie du coin (arrêtée)');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  await page.locator('#tab-contracts').click();
  const bakery = page.locator('[data-contract="boulangerie"]');
  await expect(bakery).toHaveAttribute('data-state', 'available');

  // Activé : le contrat est signé tout de suite.
  await toggle.click();
  await expect(toggle).toHaveText('Relance auto : Boulangerie du coin (active)');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(600);
  await expect(bakery).toHaveAttribute('data-state', 'active');
  await page.screenshot({ path: testInfo.outputPath('1-relance-active.png') });

  // Une minute plus tard : terminé, payé, et déjà relancé.
  await forward(page, 61);
  await expect(page.locator('.toasts')).toContainText('Contrat terminé : Boulangerie du coin');
  await expect(bakery).toHaveAttribute('data-state', 'active');
  await page.locator('#tab-more').click();
  // La partie de départ avait déjà terminé quelques contrats : un de plus.
  const done = Number(v3Save.stats.contractsCompleted) + 1;
  await expect(page.locator('.stats-row').filter({ hasText: 'Contrats terminés' })).toContainText(String(done));
  await page.locator('#tab-contracts').click();
  await page.screenshot({ path: testInfo.outputPath('2-relancee.png') });

  // Arrêté : le contrat en cours se termine, puis n'est plus relancé.
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await forward(page, 61);
  await expect(bakery).toHaveAttribute('data-state', 'available');

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});
