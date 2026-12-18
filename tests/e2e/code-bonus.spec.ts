/**
 * Code « bonus » de l'adresse : ?code=CANARDS-GRATUITS fait venir un contrôle de l'URSSOUF
 * quelques secondes après le chargement, même dans une partie toute neuve.
 */
import { expect, test } from '@playwright/test';

test('?code=CANARDS-GRATUITS lance un contrôle de l’URSSOUF', async ({ page }, testInfo) => {
  await page.goto('./?code=CANARDS-GRATUITS');
  await expect(page.locator('.money-value')).toBeVisible();
  const notice = page.getByRole('alertdialog', { name: /Contrôle de l’URSSOUF/ });
  await expect(notice).toBeVisible({ timeout: 10_000 });
  await page.screenshot({ path: testInfo.outputPath('1-avis.png') });
  await notice.getByRole('button', { name: 'Payer en ronchonnant' }).click();
  await expect(page.locator('.effect-urssaf')).toContainText('−50');
  await page.screenshot({ path: testInfo.outputPath('2-malus.png') });
});

test('sans le code, pas de contrôle au chargement', async ({ page }) => {
  await page.goto('./?code=AUTRE-CODE');
  await expect(page.locator('.money-value')).toBeVisible();
  await page.waitForTimeout(6_000);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.locator('.effect-urssaf')).toBeHidden();
});
