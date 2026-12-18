/**
 * Contrôle de l'URSSOUF (parodie de l'Urssaf) : l'avis s'ouvre au milieu de l'écran, la
 * production baisse de moitié pendant 10 minutes, et recharger la page n'y change rien.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import type { ThemeId } from '../../src/core/state.ts';
import { encodeSave, fromSaveData } from '../../src/save/serialize.ts';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));

/** Une partie de l'étape 3 (Pare-feu achetés), dont le prochain contrôle tombe dans 2 secondes. */
function saveWithControlSoon(theme: ThemeId): string {
  const now = Date.now();
  const loaded = fromSaveData({ ...v3Save, contract: null }, now);
  if (!loaded.ok) throw new Error(`Sauvegarde de test refusée : ${loaded.error}`);
  loaded.state.urssaf.nextIn = 2;
  loaded.state.settings.theme = theme;
  return encodeSave(loaded.state, now);
}

async function seed(page: Page, theme: ThemeId): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      if (sessionStorage.getItem('seeded')) return;
      localStorage.setItem(key, value);
      sessionStorage.setItem('seeded', '1');
    },
    [SAVE_KEY, saveWithControlSoon(theme)] as const,
  );
}

/** Production affichée sous le compteur (« 1 234/s », « 3,05 k/s »…), en nombre approché. */
async function rate(page: Page): Promise<number> {
  const text = (await page.locator('.counter-sub .rate').textContent()) ?? '';
  const match = /([\d\s\u202f\u00a0]+(?:,\d+)?)\s*(k|M|Md)?/.exec(text);
  if (!match) throw new Error(`Production illisible : ${text}`);
  const value = Number((match[1] ?? '').replace(/[\s\u202f\u00a0]/g, '').replace(',', '.'));
  return value * ({ k: 1e3, M: 1e6, Md: 1e9 }[match[2] ?? ''] ?? 1);
}

test('le contrôle s’affiche au milieu de l’écran et résiste au rechargement', async ({ page }, testInfo) => {
  await seed(page, 'cyber');
  await page.goto('./');
  const before = await rate(page);

  const notice = page.getByRole('alertdialog', { name: /Contrôle de l’URSSOUF/ });
  await expect(notice).toBeVisible({ timeout: 15_000 });
  await expect(notice).toContainText('Union de Recouvrement des Sous Sur les Objets Un peu Flottants');
  await expect(notice).toContainText('pendant 10 minutes');

  // Au milieu de l'écran, à quelques pixels près.
  const viewport = page.viewportSize();
  const box = await notice.boundingBox();
  if (!viewport || !box) throw new Error('Avis introuvable');
  expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(4);
  expect(Math.abs(box.y + box.height / 2 - viewport.height / 2)).toBeLessThan(4);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  await page.screenshot({ path: testInfo.outputPath('1-avis.png') });

  // Le bouton a le focus : on peut fermer au clavier. Le malus, lui, continue.
  const pay = notice.getByRole('button', { name: 'Payer en ronchonnant' });
  await expect(pay).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(notice).toBeHidden();
  const chip = page.locator('.effect-urssaf');
  await expect(chip).toBeVisible();
  await expect(chip).toContainText('URSSOUF');
  await expect(chip).toContainText('−50');
  await expect.poll(() => rate(page)).toBeLessThan(before * 0.55);
  await page.screenshot({ path: testInfo.outputPath('2-malus.png') });

  // Recharger la page : le malus est toujours là, et l'avis ne se rouvre pas.
  await page.reload();
  await expect(page.locator('.effect-urssaf')).toBeVisible();
  await expect(page.locator('.effect-urssaf')).toContainText(/encore 9 min/);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  expect(await rate(page)).toBeLessThan(before * 0.55);
  await page.screenshot({ path: testInfo.outputPath('3-apres-rechargement.png') });
});

test('recharger pendant que l’avis est ouvert ne l’efface pas non plus', async ({ page }) => {
  await seed(page, 'cyber');
  await page.goto('./');
  await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.locator('.effect-urssaf')).toBeVisible();
});

test('dans Pipeau Tycoon, c’est l’URSSOFA', async ({ page }, testInfo) => {
  await seed(page, 'nounours');
  await page.goto('./');
  const notice = page.getByRole('alertdialog', { name: /Contrôle de l’URSSOFA/ });
  await expect(notice).toBeVisible({ timeout: 15_000 });
  await expect(notice).toContainText('Oreillers, Fauteuils et Assimilés');
  await page.screenshot({ path: testInfo.outputPath('4-avis-pipeau.png') });
  await notice.getByRole('button', { name: 'Raquer en râlant' }).click();
  await expect(page.locator('.effect-urssaf')).toContainText('URSSOFA');
});
