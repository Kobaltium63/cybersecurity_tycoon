import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v1Save = JSON.parse(readFileSync(new URL('../fixtures/save-v1-etape1.json', import.meta.url), 'utf-8'));

test('une partie de l’étape 1 se charge, avec les gains hors ligne', async ({ page }, testInfo) => {
  // Sauvegarde de l'étape 1, laissée il y a 2 heures.
  const save = JSON.stringify({ ...v1Save, savedAt: Date.now() - 2 * 3600 * 1000 });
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

  const dialog = page.getByRole('dialog', { name: 'Bon retour !' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('2 h');
  await expect(dialog).toContainText('50 %');
  await page.screenshot({ path: testInfo.outputPath('1-bon-retour.png') });
  await dialog.getByRole('button', { name: 'Récupérer' }).click();
  await expect(dialog).toBeHidden();

  // Les défenses de l'étape 1 sont toujours là.
  await expect(page.locator('[data-defense="stagiaire"] .defense-owned')).toHaveText('12');
  await expect(page.locator('[data-defense="antivirus"] .defense-owned')).toHaveText('9');
  await expect(page.locator('[data-defense="pareFeu"] .defense-owned')).toHaveText('3');
  // Le mode d'achat ×10 enregistré à l'étape 1 est conservé.
  await expect(page.getByRole('button', { name: '×10', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('améliorations, succès, statistiques et mini-infos', async ({ page }, testInfo) => {
  const save = JSON.stringify({
    ...v1Save,
    savedAt: Date.now(),
    money: 50_000,
    owned: { ...v1Save.owned, stagiaire: 15, antivirus: 9 },
    settings: { reduceEffects: false, buyMode: 'x1' },
  });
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

  // Bandeau de mini-infos.
  const activeTip = page.locator('.tip-item[data-active]');
  await expect(activeTip).toHaveCount(1);
  await expect(activeTip).not.toBeEmpty();
  const firstTip = await activeTip.textContent();
  await page.getByRole('button', { name: 'Mini-info suivante' }).click();
  await expect(activeTip).not.toHaveText(firstTip ?? '');

  // Améliorations : celle du Stagiaire est achetable (15 exemplaires).
  await page.locator('#tab-upgrades').click();
  const stagiaireUpgrade = page.locator('[data-upgrade="amelioration-stagiaire"]');
  await expect(stagiaireUpgrade).toHaveAttribute('data-state', 'available');
  const antivirusUpgrade = page.locator('[data-upgrade="amelioration-antivirus"]');
  await expect(antivirusUpgrade).toHaveAttribute('data-state', 'locked');
  await expect(antivirusUpgrade).toContainText('tu en as 9');
  await page.screenshot({ path: testInfo.outputPath('2-ameliorations.png') });
  await stagiaireUpgrade.getByRole('button').click();
  await expect(stagiaireUpgrade).toHaveAttribute('data-state', 'owned');
  await expect(stagiaireUpgrade).toContainText('Acquise');

  // Succès et statistiques dans « Plus ».
  await page.locator('#tab-more').click();
  await expect(page.locator('[data-achievement="premiereAmelioration"]')).toHaveAttribute('data-state', 'unlocked');
  await expect(page.locator('[data-achievement="premierStagiaire"]')).toHaveAttribute('data-state', 'unlocked');
  await expect(page.locator('[data-achievement="milliardaire"]')).toHaveAttribute('data-state', 'locked');
  await expect(page.locator('.stats-list')).toContainText('Améliorations achetées');
  await page.screenshot({ path: testInfo.outputPath('3-plus.png') });

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

test('chaque mini-info tient entièrement dans le bandeau', async ({ page }) => {
  await page.goto('./');
  const text = page.locator('.tip-item[data-active]');
  const box = page.locator('.tip-text');
  const next = page.getByRole('button', { name: 'Mini-info suivante' });
  const seen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const content = (await text.textContent()) ?? '';
    seen.add(content);
    // Hauteur réelle du texte comparée à la hauteur du bandeau.
    const boxRect = await box.boundingBox();
    const overflow = await text.evaluate((node, outer) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      return !outer || rect.top < outer.y - 1 || rect.bottom > outer.y + outer.height + 1;
    }, boxRect);
    expect(overflow, content).toBe(false);
    await next.click();
  }
  expect(seen.size).toBeGreaterThanOrEqual(40);
});
