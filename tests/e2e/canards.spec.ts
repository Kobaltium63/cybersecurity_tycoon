/**
 * Patch « canards » : avec ?canards dans l'adresse, toute la production est doublée.
 * Sans le paramètre, la même partie produit normalement.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));
const SUFFIXES: Record<string, number> = { k: 1e3, M: 1e6, Md: 1e9, Bn: 1e12, Bd: 1e15, Tn: 1e18 };

async function seed(page: Page) {
  const save = JSON.stringify({ ...v3Save, savedAt: Date.now(), contract: null });
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE_KEY, save] as const);
}

/** Lit « 12,3 k par seconde » en nombre (12 300). */
async function rate(page: Page): Promise<number> {
  const text = (await page.locator('.rate').textContent()) ?? '';
  const match = /^([\d\s\u202f\u00a0]+(?:,\d+)?)\s*(k|Md|M|Bn|Bd|Tn)?\s/.exec(text);
  if (!match) throw new Error(`Production illisible : ${text}`);
  const value = Number((match[1] ?? '').replace(/[\s\u202f\u00a0]/g, '').replace(',', '.'));
  return value * (SUFFIXES[match[2] ?? ''] ?? 1);
}

test('sans le paramètre, la production reste normale', async ({ page }) => {
  await seed(page);
  await page.goto('./?relance-boulangerie');
  await expect(page.locator('.duck-button')).toBeVisible();
  await expect(page.locator('.toasts')).not.toContainText('Patch « canards »');
});

test('avec ?canards, toute la production est doublée', async ({ page }, testInfo) => {
  await seed(page);
  await page.goto('./');
  await expect(page.locator('.duck-button')).toBeVisible();
  const normal = await rate(page);
  expect(normal).toBeGreaterThan(0);

  await page.goto('./?relance-boulangerie&canards');
  await expect(page.locator('.toasts')).toContainText('Patch « canards » activé : toute la production ×2');
  const boosted = await rate(page);
  // L'affichage arrondit à trois chiffres : on compare à 1 % près.
  expect(boosted / normal).toBeGreaterThan(1.98);
  expect(boosted / normal).toBeLessThan(2.02);
  // Le paramètre de la Boulangerie marche toujours à côté.
  await expect(page.locator('#relance-boulangerie-cachee')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('canards.png') });

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});
