/**
 * Étape 7 : contrats payants. Le prix est affiché sur le bouton, qui reste inactif tant
 * que le joueur n'a pas la somme ; signer retire le prix tout de suite.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));

/** Lit le compteur affiché (« 1 234 », « 3,05 k »…) en nombre approché. */
async function money(page: Page): Promise<number> {
  const text = (await page.locator('.money-value').textContent()) ?? '';
  const match = /^([\d\s\u202f\u00a0]+(?:,\d+)?)\s*(k|M|Md)?$/.exec(text.trim());
  if (!match) throw new Error(`Compteur illisible : ${text}`);
  const value = Number((match[1] ?? '').replace(/[\s\u202f\u00a0]/g, '').replace(',', '.'));
  const unit = { k: 1e3, M: 1e6, Md: 1e9 }[match[2] ?? ''] ?? 1;
  return value * unit;
}

test('un contrat se paie en le signant, et attend que le joueur ait la somme', async ({ page }, testInfo) => {
  // Une partie de l'étape 3, presque à sec et sans contrat en cours.
  const save = JSON.stringify({ ...v3Save, savedAt: Date.now(), contract: null, money: 20 });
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
  await page.locator('#tab-contracts').click();
  const card = page.locator('[data-contract="boulangerie"]');
  const sign = card.getByRole('button', { name: /Accepter le contrat Boulangerie du coin/ });

  await expect(card).toContainText('Prix : 10 s de production');
  await expect(sign).toHaveAttribute('aria-disabled', 'true');
  await expect(sign).toHaveAccessibleName(/Pas assez de mini-canards/);
  // Un clic sur le bouton inactif ne fait rien (force : Playwright attendrait sinon qu'il s'active).
  await sign.click({ force: true });
  await expect(card).toHaveAttribute('data-state', 'available');
  await page.screenshot({ path: testInfo.outputPath('1-contrat-trop-cher.png') });

  // La production remplit la caisse : le bouton s'active tout seul.
  await expect(sign).toHaveAttribute('aria-disabled', 'false', { timeout: 30_000 });
  const before = await money(page);
  await sign.click();
  await expect(card).toHaveAttribute('data-state', 'active');
  const after = await money(page);
  expect(after).toBeLessThan(before);
  await page.screenshot({ path: testInfo.outputPath('2-contrat-signe.png') });
});
