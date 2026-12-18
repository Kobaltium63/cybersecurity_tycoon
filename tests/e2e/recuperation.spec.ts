/**
 * Non-régression : une partie très avancée (plus de 9 × 10¹⁵ canards de platine) refusée
 * par une ancienne version a été gardée en copie de secours. Au chargement, le jeu la reprend
 * et la remet en place, à la place de la nouvelle partie commencée entre-temps.
 */
import { expect, test } from '@playwright/test';
import { platinumForEarnings } from '../../src/core/prestige.ts';
import { createInitialState } from '../../src/core/state.ts';
import { CALIBRATION_FACTOR } from '../../src/data/balance.ts';
import { protect } from '../../src/save/protection.ts';
import { encodeSave, toSaveData } from '../../src/save/serialize.ts';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const BROKEN_SAVE_KEY = 'cybersecurity_tycoon.save.illisible';
const HOUR = 3600 * 1000;

/** La partie refusée : 12 heures de jeu, revendue 31 fois, avec l'étalonnage. */
function keptSave(now: number): string {
  const state = createInitialState(now - 14 * HOUR);
  state.totalEarnings = 4.23e39;
  state.runEarnings = 1e39;
  state.money = 5e38;
  state.platinum = platinumForEarnings(3e39) * CALIBRATION_FACTOR;
  state.stats.prestiges = 31;
  state.stats.bestProduction = 3e35;
  state.stats.playSeconds = 12 * 3600;
  state.owned.stagiaire = 120;
  state.owned.trouNoir = 40;
  return encodeSave(state, now - 2 * 60 * 1000);
}

/** La nouvelle partie commencée après le refus : quelques clics. */
function freshSave(now: number): string {
  const state = createInitialState(now - 60 * 1000);
  state.money = 12;
  state.runEarnings = 12;
  state.totalEarnings = 12;
  state.stats.clicks = 12;
  state.stats.clickEarnings = 12;
  return encodeSave(state, now - 30 * 1000);
}

test('la partie refusée par une ancienne version est remise en place', async ({ page }, testInfo) => {
  const now = Date.now();
  await page.addInitScript(
    ([key, brokenKey, current, kept]) => {
      if (sessionStorage.getItem('seeded')) return;
      localStorage.setItem(key, current);
      localStorage.setItem(brokenKey, kept);
      sessionStorage.setItem('seeded', '1');
    },
    [SAVE_KEY, BROKEN_SAVE_KEY, freshSave(now), keptSave(now)] as const,
  );
  await page.goto('./');
  await expect(page.getByRole('alert')).toContainText('retrouvée et remise en place');
  await expect(page.locator('.platinum-chip')).toBeVisible();
  await expect(page.locator('[data-defense="trouNoir"] .defense-owned')).toHaveText('40');
  await page.screenshot({ path: testInfo.outputPath('partie-retrouvee.png') });

  // La copie de secours a servi : elle est retirée, et la partie reprise est bien sauvegardée.
  expect(await page.evaluate((k) => localStorage.getItem(k), BROKEN_SAVE_KEY)).toBeNull();
  await page.reload();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.locator('[data-defense="trouNoir"] .defense-owned')).toHaveText('40');
});

/**
 * Non-régression : la partie retrouvée avait été revendue avec ?canards (×10 sur les canards
 * de platine). Rouverte sans ?canards, le bouton de revente restait grisé pour toujours.
 */
test('une partie revendue avec ?canards se revend aussi sans', async ({ page }, testInfo) => {
  const now = Date.now();
  const state = createInitialState(now - 14 * HOUR);
  state.totalEarnings = 3.6e39;
  state.runEarnings = 6e38;
  state.money = 1e38;
  state.platinum = platinumForEarnings(3e39) * CALIBRATION_FACTOR;
  state.stats.prestiges = 31;
  state.stats.bestProduction = 3e35;
  state.stats.playSeconds = 12 * 3600;
  state.owned.stagiaire = 120;
  state.owned.trouNoir = 40;
  // Enregistrée par la version d'avant le correctif (format 7).
  const { platinumBase: _base, ...data } = toSaveData(state, now);
  const save = protect(JSON.stringify({ ...data, version: 7 }), Math.random);
  await page.addInitScript(
    ([key, value]) => {
      if (sessionStorage.getItem('seeded')) return;
      localStorage.setItem(key, value);
      sessionStorage.setItem('seeded', '1');
    },
    [SAVE_KEY, save] as const,
  );
  await page.goto('./');
  await page.locator('#tab-prestige').click();
  const panel = page.locator('#panel-prestige');
  const sell = panel.getByRole('button', { name: 'Revendre l’entreprise' });
  await expect(sell).toBeEnabled();
  await expect(panel).toContainText('Revendre maintenant rapporte');
  await page.screenshot({ path: testInfo.outputPath('revente-possible.png') });
  await sell.click();
  await page.getByRole('dialog', { name: 'Revendre l’entreprise ?' }).getByRole('button', { name: 'Revendre', exact: true }).click();
  // Revendue : retour au garage, sans mini-canards ni défenses, et plus rien à revendre.
  await expect(page.locator('.decor')).toHaveAttribute('data-decor', 'garage');
  await expect(page.locator('.money-value')).toHaveText('0');
  await expect(page.locator('[data-defense="stagiaire"]')).toHaveAttribute('data-state', 'locked');
  await expect(panel).toContainText('ne rapporterait aucun canard de platine');
});
