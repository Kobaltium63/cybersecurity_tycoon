import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const BROKEN_SAVE_KEY = 'cybersecurity_tycoon.save.illisible';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));

/** Une sauvegarde de l'étape 4, enregistrée en clair comme le faisait le jeu à l'époque. */
const v4Save = {
  ...v3Save,
  version: 4,
  contract: undefined,
  contracts: [],
  stats: { ...v3Save.stats, prestiges: 0 },
  settings: { ...v3Save.settings, autoBuy: [] },
};

/**
 * Avant chaque chargement de page : place éventuellement une sauvegarde de départ, puis
 * applique la modification « à la main » demandée par le test (comme un tricheur le ferait
 * dans les outils du navigateur pendant que le jeu est fermé).
 */
async function prepare(page: Page, initial: string | null = null) {
  await page.addInitScript(
    ([key, value]) => {
      if (value !== null && !sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
      const tamper = sessionStorage.getItem('tamper');
      const stored = localStorage.getItem(key);
      if (tamper && stored) {
        sessionStorage.removeItem('tamper');
        if (tamper === 'caractere') {
          // Un seul caractère changé au milieu de la sauvegarde.
          const i = Math.floor(stored.length / 2);
          localStorage.setItem(key, stored.slice(0, i) + (stored[i] === 'A' ? 'B' : 'A') + stored.slice(i + 1));
        } else {
          // Une sauvegarde récente réécrite en clair, avec un solde gonflé.
          localStorage.setItem(key, tamper);
        }
      }
    },
    [SAVE_KEY, initial] as const,
  );
}

async function clickDuck(page: Page, times: number): Promise<void> {
  const duck = page.locator('.duck-button');
  for (let i = 0; i < times; i++) await duck.click();
}

const stagiaire = (page: Page) => page.locator('[data-defense="stagiaire"]');
const stored = (page: Page) => page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);

/** Petite partie : 11 clics, un Stagiaire acheté. */
async function playALittle(page: Page) {
  await page.goto('./');
  await clickDuck(page, 11);
  await stagiaire(page).locator('.buy-btn').click();
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');
}

test('la sauvegarde du navigateur est brouillée, et la partie revient après rechargement', async ({ page }) => {
  await prepare(page);
  await playALittle(page);
  await page.reload();
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');
  const saved = await stored(page);
  expect(saved).toMatch(/^CTY2-/);
  for (const word of ['money', 'stagiaire', 'version', '{']) expect(saved).not.toContain(word);
});

test('une sauvegarde modifiée à la main dans le navigateur est refusée', async ({ page }, testInfo) => {
  await prepare(page);
  await playALittle(page);
  await page.evaluate(() => sessionStorage.setItem('tamper', 'caractere'));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('modifiée en dehors du jeu');
  await expect(page.locator('.money-value')).toHaveText('0');
  await expect(stagiaire(page)).toHaveAttribute('data-state', 'locked');
  // La sauvegarde refusée est gardée de côté, telle quelle.
  const kept = await page.evaluate((key) => localStorage.getItem(key), BROKEN_SAVE_KEY);
  expect(kept).toMatch(/^CTY2-/);
  await page.screenshot({ path: testInfo.outputPath('1-sauvegarde-refusee.png') });
});

test('une sauvegarde récente réécrite en clair est refusée', async ({ page }) => {
  await prepare(page);
  await playALittle(page);
  const plain = JSON.stringify({ ...v4Save, version: 5, money: 1e12, savedAt: Date.now() });
  await page.evaluate((value) => sessionStorage.setItem('tamper', value), plain);
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('modifiée en dehors du jeu');
  await expect(page.locator('.money-value')).toHaveText('0');
});

test('une sauvegarde aux chiffres impossibles est refusée', async ({ page }) => {
  // Une sauvegarde de l'étape 4 avec un solde bien plus élevé que les gains.
  await prepare(page, JSON.stringify({ ...v4Save, savedAt: Date.now(), money: 5e12 }));
  await page.goto('./');
  await expect(page.getByRole('alert')).toContainText('chiffres impossibles');
  await expect(page.locator('.money-value')).toHaveText('0');
});

test('une sauvegarde de l’étape 4 se charge sans perte, puis est protégée', async ({ page }) => {
  await prepare(page, JSON.stringify({ ...v4Save, savedAt: Date.now() }));
  await page.goto('./');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('25');
  await expect(page.locator('[data-defense="analysteSoc"] .defense-owned')).toHaveText('4');
  await page.reload();
  await expect(page.locator('[data-defense="antivirus"] .defense-owned')).toHaveText('22');
  expect(await stored(page)).toMatch(/^CTY2-/);
});

test('un code d’export modifié est refusé sans toucher à la partie ; un ancien code s’importe', async ({ page }, testInfo) => {
  await prepare(page);
  await playALittle(page);
  await page.locator('#tab-more').click();
  await page.getByRole('button', { name: 'Créer le code' }).click();
  const code = await page.getByRole('textbox', { name: 'Code de sauvegarde' }).inputValue();
  expect(code).toMatch(/^CTY2-/);
  expect(code).not.toContain('stagiaire');

  const importBox = page.getByRole('textbox', { name: 'Code à importer' });
  const i = Math.floor(code.length / 2);
  await importBox.fill(code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1));
  await page.getByRole('button', { name: 'Importer', exact: true }).click();
  await expect(page.locator('.form-message')).toContainText('modifié ou abîmé');
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');
  await page.screenshot({ path: testInfo.outputPath('2-code-refuse.png') });

  // Un code créé à l'étape 4 (JSON en clair encodé en base64) s'importe toujours.
  const oldCode = 'CTY1-' + Buffer.from(JSON.stringify({ ...v4Save, savedAt: Date.now() }), 'utf-8').toString('base64');
  await importBox.fill(oldCode);
  await page.getByRole('button', { name: 'Importer', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remplacer' }).click();
  await expect(page.locator('.form-message')).toContainText('Partie importée');
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('25');
});
