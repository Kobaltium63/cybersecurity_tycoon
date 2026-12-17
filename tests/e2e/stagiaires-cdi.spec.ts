import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));

/**
 * Charge une partie de l'étape 3 avec beaucoup de Stagiaires. Les gains et la meilleure
 * production sont gonflés pour que la vérification des valeurs impossibles l'accepte.
 */
async function seedStagiaires(page: Page, stagiaires: number) {
  const save = JSON.stringify({
    ...v3Save,
    savedAt: Date.now(),
    contract: null,
    money: 1e31,
    runEarnings: 1e33,
    totalEarnings: 1e33,
    owned: { ...v3Save.owned, stagiaire: stagiaires },
    stats: { ...v3Save.stats, bestProduction: 1e30 },
  });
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

const card = (page: Page) => page.locator('[data-upgrade="stagiaires-cdi"]');

async function openUpgrades(page: Page) {
  // Sur téléphone, les améliorations sont dans leur onglet ; sur PC, toujours visibles.
  const tab = page.locator('#tab-upgrades');
  if (await tab.isVisible()) await tab.click();
}

test('Stagiaires en CDI : invisible sous 450 Stagiaires', async ({ page }) => {
  await seedStagiaires(page, 449);
  await page.goto('./');
  await openUpgrades(page);
  await expect(page.locator('[data-upgrade="amelioration-stagiaire"]')).toHaveAttribute('data-state', 'owned');
  await expect(card(page)).toHaveCount(0);
});

test('Stagiaires en CDI : montrée avec un cadenas à partir de 450', async ({ page }, testInfo) => {
  await seedStagiaires(page, 480);
  await page.goto('./');
  await openUpgrades(page);
  await expect(card(page)).toHaveAttribute('data-state', 'locked');
  await expect(card(page)).toContainText('Stagiaires en CDI');
  await expect(card(page)).toContainText('Il faut 500 Stagiaire (tu en as 480)');
  await card(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('1-cadenas.png') });
});

test('Stagiaires en CDI : achetable à 500, production des Stagiaires × 1 000', async ({ page: page2 }, testInfo) => {
  await seedStagiaires(page2, 500);
  await page2.goto('./');
  await openUpgrades(page2);
  await expect(card(page2)).toHaveAttribute('data-state', 'available');
  await expect(card(page2)).toContainText('Stagiaire : production ×1 000');
  await card(page2).scrollIntoViewIfNeeded();
  await page2.screenshot({ path: testInfo.outputPath('2-achetable.png') });
  const production = page2.locator('[data-defense="stagiaire"] .defense-production');
  const before = await production.textContent();
  await card(page2).getByRole('button').click();
  await expect(card(page2)).toHaveAttribute('data-state', 'owned');
  await expect(production).not.toHaveText(before ?? '');
  await card(page2).scrollIntoViewIfNeeded();
  await page2.screenshot({ path: testInfo.outputPath('3-acquise.png') });
});
