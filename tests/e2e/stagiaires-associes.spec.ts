/** Deuxième amélioration secrète des Stagiaires : montrée à 950, achetable à 1 000. */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));

/**
 * Charge une partie de l'étape 3 avec beaucoup de Stagiaires et « Stagiaires en CDI » déjà
 * achetée. Les gains et la meilleure production sont gonflés pour que la vérification des
 * valeurs impossibles l'accepte.
 */
async function seedStagiaires(page: Page, stagiaires: number) {
  const save = JSON.stringify({
    ...v3Save,
    savedAt: Date.now(),
    contract: null,
    money: 1e61,
    runEarnings: 1e64,
    totalEarnings: 1e64,
    owned: { ...v3Save.owned, stagiaire: stagiaires },
    upgrades: [...v3Save.upgrades, 'stagiaires-cdi'],
    stats: { ...v3Save.stats, bestProduction: 1e60 },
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

const card = (page: Page) => page.locator('[data-upgrade="stagiaires-associes"]');

async function openUpgrades(page: Page) {
  // Sur téléphone, les améliorations sont dans leur onglet ; sur PC, toujours visibles.
  const tab = page.locator('#tab-upgrades');
  if (await tab.isVisible()) await tab.click();
}

test('Stagiaires associés : invisible sous 950 Stagiaires', async ({ page }) => {
  await seedStagiaires(page, 949);
  await page.goto('./');
  await openUpgrades(page);
  await expect(page.locator('[data-upgrade="stagiaires-cdi"]')).toHaveAttribute('data-state', 'owned');
  await expect(card(page)).toHaveCount(0);
});

test('Stagiaires associés : montrée avec un cadenas à partir de 950', async ({ page }, testInfo) => {
  await seedStagiaires(page, 980);
  await page.goto('./');
  await openUpgrades(page);
  await expect(card(page)).toHaveAttribute('data-state', 'locked');
  await expect(card(page)).toContainText('Stagiaires associés');
  await expect(card(page)).toContainText('tu en as 980');
  await card(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('1-cadenas.png') });
});

test('Stagiaires associés : achetable à 1 000, production des Stagiaires encore × 1 000', async ({ page }, testInfo) => {
  await seedStagiaires(page, 1_000);
  await page.goto('./');
  await openUpgrades(page);
  await expect(card(page)).toHaveAttribute('data-state', 'available');
  await expect(card(page)).toContainText('Stagiaire : production ×1 000');
  await card(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('2-achetable.png') });
  const production = page.locator('[data-defense="stagiaire"] .defense-production');
  const before = await production.textContent();
  await card(page).getByRole('button').click();
  await expect(card(page)).toHaveAttribute('data-state', 'owned');
  await expect(production).not.toHaveText(before ?? '');
  await card(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('3-acquise.png') });
});

test('Stagiaires associés : dans le thème Pipeau Tycoon', async ({ page }, testInfo) => {
  await seedStagiaires(page, 1_000);
  await page.goto('./');
  await page.locator('#tab-more').click();
  await page.getByRole('radio', { name: 'Pipeau Tycoon' }).click();
  await expect(page.locator('.game-title')).toHaveText('Pipeau Tycoon');
  await openUpgrades(page);
  await expect(card(page)).toHaveAttribute('data-state', 'available');
  await expect(card(page)).toContainText('L’orchestre des mille Nicolas');
  await card(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('4-pipeau.png') });
});
