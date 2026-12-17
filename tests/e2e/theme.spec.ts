/**
 * Choix du thème : Cybersecurity Tycoon (par défaut) ou la parodie Pipeau Tycoon.
 * Le thème change les textes et les dessins, jamais la partie.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));

async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

/** Choisit un thème dans « Plus » ; la page se recharge. */
async function chooseTheme(page: Page, name: 'Cybersecurity Tycoon' | 'Pipeau Tycoon'): Promise<void> {
  await page.locator('#tab-more').click();
  // Pas de check() : la page se recharge aussitôt, la case n'est plus la même.
  await page.getByRole('radio', { name }).click();
  await expect(page.locator('.game-title')).toHaveText(name);
}

const stagiaire = (page: Page) => page.locator('[data-defense="stagiaire"]');

test('le thème d’origine reste par défaut, la parodie se choisit dans « Plus » sans toucher à la partie', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.game-title')).toHaveText('Cybersecurity Tycoon');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'cyber');

  const duck = page.locator('.duck-button');
  for (let i = 0; i < 12; i++) await duck.click();
  await stagiaire(page).locator('.buy-btn').click();
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');

  await page.locator('#tab-more').click();
  await expect(page.getByRole('radio', { name: 'Cybersecurity Tycoon' })).toBeChecked();
  await chooseTheme(page, 'Pipeau Tycoon');

  // Mêmes chiffres, autres textes et dessins.
  await expect(page).toHaveTitle('Pipeau Tycoon');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nounours');
  await expect(stagiaire(page).locator('.defense-name')).toHaveText('Nicolas');
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');
  expect(Number(await page.locator('.money-value').textContent())).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.duck-button')).toHaveAttribute('aria-label', /Nounours : gagner .* pipeaux/);
  await expect(page.locator('.duck-button')).toHaveAttribute('aria-label', /pipeaux/);
  await expect(page.locator('body')).not.toContainText(/mini-canard/i);
  await expectNoHorizontalScroll(page);

  // Le choix est sauvegardé.
  await page.reload();
  await expect(page.locator('.game-title')).toHaveText('Pipeau Tycoon');
  await page.locator('#tab-more').click();
  await expect(page.getByRole('radio', { name: 'Pipeau Tycoon' })).toBeChecked();

  // Et on revient au thème d'origine quand on veut.
  await chooseTheme(page, 'Cybersecurity Tycoon');
  await expect(stagiaire(page).locator('.defense-name')).toHaveText('Stagiaire');
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');
});

test('le thème Pipeau Tycoon en images', async ({ page }, testInfo) => {
  // Une partie bien avancée, pour voir l'équipe, le décor et les concerts.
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
  await page.goto('./');
  await chooseTheme(page, 'Pipeau Tycoon');
  // Petite pause : les panneaux apparaissent en fondu.
  const shot = async (name: string) => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: testInfo.outputPath(name) });
  };

  // Sur PC, l'équipe est toujours au centre ; sur téléphone, c'est un onglet.
  if (await page.locator('#tab-defenses').isVisible()) await page.locator('#tab-defenses').click();
  await expect(page.locator('[data-defense="analysteSoc"] .defense-name')).toHaveText('Mixtape de Nounours');
  await expect(page.locator('.decor')).toHaveAttribute('data-decor', 'bureau');
  await expectNoHorizontalScroll(page);
  await shot('1-equipe.png');

  await page.locator('#tab-upgrades').click();
  await expect(page.locator('#panel-upgrades')).toContainText('Cours de pipeau');
  await shot('2-ameliorations.png');

  await page.locator('#tab-contracts').click();
  await expect(page.locator('#panel-contracts')).toContainText('Goûter chez Pimprenelle');
  await expectNoHorizontalScroll(page);
  await shot('3-concerts.png');

  await page.locator('#tab-prestige').click();
  await expect(page.locator('#panel-prestige')).toContainText('disques d’or');
  await shot('4-disque-or.png');

  await page.locator('#tab-more').click();
  await expect(page.locator('#panel-more')).toContainText('Thème du jeu');
  await expectNoHorizontalScroll(page);
  await shot('5-plus.png');
});
