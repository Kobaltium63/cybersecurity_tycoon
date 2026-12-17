import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));

/** Charge une partie de l'étape 3, modifiée pour le test. */
async function seed(page: Page, patch: Record<string, unknown>) {
  const save = JSON.stringify({ ...v3Save, savedAt: Date.now(), contract: null, ...patch });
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

test('prestige : verrouillé avant 1 milliard de gains cumulés', async ({ page }) => {
  await seed(page, {});
  await page.goto('./');
  await page.locator('#tab-prestige').click();
  const panel = page.locator('#panel-prestige');
  await expect(panel).toContainText('0 canards de platine');
  await expect(panel).toContainText('La revente sera possible à 1 Md');
  await expect(panel.getByRole('button', { name: 'Revendre l’entreprise' })).toBeHidden();
  await expect(panel.locator('[data-perk="offline12h"]')).toHaveAttribute('data-state', 'locked');
});

test('prestige : revendre, puis repartir du garage avec un bonus', async ({ page }, testInfo) => {
  // 4 milliards gagnés depuis toujours, un Honeypot : le décor est la tour.
  await seed(page, {
    money: 3e9,
    runEarnings: 4e9,
    totalEarnings: 4e9,
    owned: { ...v3Save.owned, analysteSoc: 10, pentester: 5, honeypot: 2 },
  });
  await page.goto('./');
  await expect(page.locator('.decor')).toHaveAttribute('data-decor', 'tour');
  await page.locator('#tab-prestige').click();
  const panel = page.locator('#panel-prestige');
  await expect(panel).toContainText('Revendre maintenant rapporte 20 canards de platine');
  await page.screenshot({ path: testInfo.outputPath('1-prestige.png') });

  // L'écran de confirmation montre le gain, le nouveau bonus et ce qui sera perdu.
  await panel.getByRole('button', { name: 'Revendre l’entreprise' }).click();
  const dialog = page.getByRole('dialog', { name: 'Revendre l’entreprise ?' });
  await expect(dialog).toContainText('Tu reçois 20 canards de platine (20 au total)');
  await expect(dialog).toContainText('+0 % → +100 %');
  await expect(dialog).toContainText('Nouvel avantage : Nuit blanche');
  await expect(dialog).toContainText('3,00 Md mini-canards');
  await expect(dialog).toContainText('Tu gardes');
  await page.screenshot({ path: testInfo.outputPath('2-confirmation.png') });

  // Annuler ne change rien.
  await dialog.getByRole('button', { name: 'Garder mon entreprise' }).click();
  await expect(dialog).toBeHidden();
  await expect(panel).toContainText('0 canards de platine');

  await panel.getByRole('button', { name: 'Revendre l’entreprise' }).click();
  await dialog.getByRole('button', { name: 'Revendre', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(panel).toContainText('20 canards de platine');
  await expect(panel).toContainText('+100 % de production et de clic');
  await expect(panel.locator('[data-perk="offline12h"]')).toHaveAttribute('data-state', 'unlocked');
  await expect(page.locator('.platinum-chip')).toContainText('20 canards de platine');
  await expect(page.locator('.money-value')).toHaveText(/^\d$/);
  await expect(page.locator('.decor')).toHaveAttribute('data-decor', 'garage');
  // Clic : 1 × bonus de prestige (×2, soit +5 % par canard de platine).
  await expect(page.locator('.click-info')).toContainText('+2 par clic');
  await page.screenshot({ path: testInfo.outputPath('3-apres-revente.png') });

  // La revente est sauvegardée : on la retrouve après rechargement.
  await page.reload();
  await expect(page.locator('.platinum-chip')).toContainText('20 canards de platine');
  await page.locator('#tab-more').click();
  await expect(page.locator('.stats-row').filter({ hasText: 'Entreprises revendues' })).toContainText('1');
  await expect(page.locator('.stats-row').filter({ hasText: 'Défenses recrutées' })).toContainText('70');

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

test('achat automatique : activable défense par défense à 100 canards de platine', async ({ page }) => {
  // Une partie de l'étape 4, après une revente.
  await seed(page, {
    version: 4,
    platinum: 100,
    money: 0,
    totalEarnings: 200e9,
    contracts: [],
    stats: { ...v3Save.stats, prestiges: 1 },
    settings: { ...v3Save.settings, autoBuy: [] },
  });
  await page.goto('./');
  const card = page.locator('[data-defense="stagiaire"]');
  const toggle = card.getByRole('checkbox', { name: 'Acheter automatiquement des Stagiaire' });
  await expect(toggle).toBeVisible();
  const before = Number(await card.locator('.defense-owned').textContent());
  await toggle.check();
  await expect.poll(async () => Number(await card.locator('.defense-owned').textContent()), { timeout: 10_000 }).toBeGreaterThan(before);
  await expect(page.locator('[data-defense="antivirus"] .defense-owned')).toHaveText('22');
});
