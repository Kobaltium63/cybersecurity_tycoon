import { expect, test, type Page } from '@playwright/test';

/** Vérifie qu'aucun défilement horizontal n'apparaît. */
async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

async function clickDuck(page: Page, times: number): Promise<void> {
  const duck = page.locator('.duck-button');
  for (let i = 0; i < times; i++) await duck.click();
}

const stagiaire = (page: Page) => page.locator('[data-defense="stagiaire"]');

test('parcours : cliquer, acheter, retrouver la partie après rechargement', async ({ page }, testInfo) => {
  await page.goto('./');
  await expect(page.locator('.money-value')).toHaveText('0');
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath('1-debut.png') });

  // La première défense est d'abord une silhouette « ??? ».
  await expect(stagiaire(page)).toHaveAttribute('data-state', 'locked');
  await expect(stagiaire(page).locator('.defense-name')).toHaveText('???');

  await clickDuck(page, 12);
  await expect(page.locator('.money-value')).toHaveText('12');
  await expect(stagiaire(page)).toHaveAttribute('data-state', 'unlocked');

  const buyButton = stagiaire(page).locator('.buy-btn');
  await expect(buyButton).toHaveAttribute('aria-disabled', 'false');
  await buyButton.click();
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');
  await expect(page.locator('.money-value')).toHaveText('2');
  // L'achat suivant est trop cher : le bouton l'indique autrement que par la couleur.
  await expect(buyButton).toHaveAttribute('aria-disabled', 'true');
  await expect(buyButton).toHaveAttribute('aria-label', /Pas assez de mini-canards/);
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath('2-premier-achat.png') });

  await page.reload();
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');
  await expect(stagiaire(page)).toHaveAttribute('data-state', 'unlocked');
  const money = Number((await page.locator('.money-value').textContent())?.replace(/\D/g, ''));
  expect(money).toBeGreaterThanOrEqual(2);
});

test('achat ×10 et Max', async ({ page }) => {
  await page.goto('./');
  await clickDuck(page, 30);
  await page.getByRole('button', { name: 'Max', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Max', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // 30 mini-canards : 10 + 11,5 = 21,5 pour deux Stagiaires, le troisième coûterait 13,2 de plus.
  await expect(stagiaire(page).locator('.buy-label')).toHaveText('Acheter ×2');
  await stagiaire(page).locator('.buy-btn').click();
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('2');

  await page.getByRole('button', { name: '×10', exact: true }).click();
  await expect(stagiaire(page).locator('.buy-label')).toHaveText('Acheter ×10');
  await expect(stagiaire(page).locator('.buy-btn')).toHaveAttribute('aria-disabled', 'true');
  await expectNoHorizontalScroll(page);
});

test('export et import par code texte', async ({ page }, testInfo) => {
  await page.goto('./');
  await clickDuck(page, 11);
  await stagiaire(page).locator('.buy-btn').click();
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');

  await page.locator('#tab-more').click();
  await page.getByRole('button', { name: 'Créer le code' }).click();
  const code = await page.getByRole('textbox', { name: 'Code de sauvegarde' }).inputValue();
  expect(code).toMatch(/^CTY2-/);
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath('3-plus.png'), fullPage: true });

  // Un code invalide est refusé avec un message clair, sans toucher à la partie.
  const importBox = page.getByRole('textbox', { name: 'Code à importer' });
  await importBox.fill('ceci n’est pas un code');
  await page.getByRole('button', { name: 'Importer', exact: true }).click();
  await expect(page.locator('.form-message')).toContainText('n’est pas une sauvegarde');
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');

  // Nouvelle partie, puis import du code : la partie revient.
  await page.getByRole('button', { name: 'Effacer ma partie' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Oui, tout effacer' }).click();
  await expect(page.locator('.money-value')).toHaveText('0');

  await importBox.fill(code);
  await page.getByRole('button', { name: 'Importer', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remplacer' }).click();
  await expect(page.locator('.form-message')).toContainText('Partie importée');
  await expect(stagiaire(page).locator('.defense-owned')).toHaveText('1');
});

test('les éléments tactiles font au moins 44 × 44 px', async ({ page }) => {
  await page.goto('./');
  await clickDuck(page, 12);
  const targets = page.locator('.duck-button, .buy-mode, .tab:visible, .buy-btn:visible');
  const count = await targets.count();
  expect(count).toBeGreaterThan(5);
  for (let i = 0; i < count; i++) {
    const box = await targets.nth(i).boundingBox();
    expect(box, `élément ${i}`).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
});

test('le canard se joue au clavier', async ({ page }) => {
  await page.goto('./');
  await page.locator('.duck-button').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.locator('.money-value')).toHaveText('2');
});
