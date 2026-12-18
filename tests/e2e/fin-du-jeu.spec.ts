/** Fin du jeu : à 10¹⁰⁰ mini-canards, page de fin, puis nouvelle partie à zéro. */
import { expect, test, type Page } from '@playwright/test';
import { createInitialState, type ThemeId } from '../../src/core/state.ts';
import { encodeSave } from '../../src/save/serialize.ts';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const DAY = 86_400_000;

/** Charge une partie qui a déjà créé 10¹⁰⁰ mini-canards (une seule fois par onglet). */
async function seedUniverse(page: Page, theme: ThemeId) {
  const now = Date.now();
  const state = createInitialState(now - 300 * DAY);
  state.totalEarnings = state.runEarnings = 1e100;
  state.money = 1e99;
  state.platinum = 3e46;
  state.owned.trouNoir = 400;
  state.stats.prestiges = 42;
  state.stats.clicks = 123_456;
  state.stats.playSeconds = 900 * 3600;
  state.stats.bestProduction = 1e96;
  state.settings.theme = theme;
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
    },
    [SAVE_KEY, encodeSave(state, now)] as const,
  );
}

async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  const dialog = page.locator('dialog.ending');
  const box = await dialog.evaluate((node) => ({ scroll: node.scrollWidth, client: node.clientWidth }));
  expect(box.scroll).toBeLessThanOrEqual(box.client);
}

test('fin du jeu : la page s’affiche, ne se ferme pas avec Échap, puis tout recommence à zéro', async ({ page }, testInfo) => {
  await seedUniverse(page, 'cyber');
  await page.goto('./');
  const ending = page.locator('dialog.ending');
  await expect(ending).toBeVisible();
  await expect(ending).toContainText('Fin du jeu');
  await expect(ending).toContainText('tous les mini-canards possibles dans l’univers');
  await expect(ending).toContainText('42');
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath('1-fin-du-jeu.png') });
  const restart = ending.getByRole('button', { name: 'Recommencer dans le garage' });
  await restart.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('2-fin-du-jeu-bas.png') });

  await page.keyboard.press('Escape');
  await expect(ending).toBeVisible();

  // Le temps ne compte plus pendant la page de fin : rien ne bouge en dessous.
  await restart.click();
  await expect(ending).toHaveCount(0);
  await expect(page.locator('.money-value')).toHaveText('0');
  await expect(page.locator('.platinum-chip')).toBeHidden();
  await expect(page.locator('[data-defense="stagiaire"]')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('3-nouvelle-partie.png') });

  // La remise à zéro est sauvegardée : pas de page de fin au rechargement.
  await page.reload();
  await expect(page.locator('.game-title')).toHaveText('Cybersecurity Tycoon');
  await expect(page.locator('.money-value')).toHaveText('0');
  await expect(page.locator('dialog.ending')).toHaveCount(0);
});

test('fin du jeu : fermer le jeu avant de recommencer remontre la page de fin', async ({ page }) => {
  await seedUniverse(page, 'cyber');
  await page.goto('./');
  await expect(page.locator('dialog.ending')).toBeVisible();
  await page.reload();
  await expect(page.locator('dialog.ending')).toBeVisible();
});

test('fin du jeu : dans le thème Pipeau Tycoon, et le thème est gardé', async ({ page }, testInfo) => {
  await seedUniverse(page, 'nounours');
  await page.goto('./');
  const ending = page.locator('dialog.ending');
  await expect(ending).toBeVisible();
  await expect(ending).toContainText('y a plus de pipeaux');
  await expect(ending).toContainText('tous les pipeaux possibles dans l’univers');
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath('4-fin-pipeau.png') });
  await ending.getByRole('button', { name: 'Retour dans la chambre des enfants' }).click();
  await expect(ending).toHaveCount(0);
  await expect(page.locator('.game-title')).toHaveText('Pipeau Tycoon');
  await expect(page.locator('.money-value')).toHaveText('0');
});
