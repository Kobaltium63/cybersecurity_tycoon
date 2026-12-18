/**
 * Grosse mise à jour : les 4 nouvelles défenses, leurs améliorations et les nouveaux succès
 * s'affichent dans les deux thèmes, sans défilement horizontal.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));

/** Une partie de fin de jeu : les 4 nouvelles défenses sont découvertes, 15 Satellites de veille. */
async function seedLateGame(page: Page, patch: Record<string, unknown> = {}) {
  const save = JSON.stringify({
    ...v3Save,
    savedAt: Date.now(),
    contract: null,
    money: 4e14,
    runEarnings: 2e15,
    totalEarnings: 2e15,
    ...patch,
    owned: {
      stagiaire: 100,
      antivirus: 100,
      pareFeu: 100,
      analysteSoc: 80,
      pentester: 60,
      honeypot: 50,
      iaDetection: 40,
      datacenter: 30,
      satellite: 15,
      quantique: 10,
      alliance: 1,
      baseLunaire: 0,
      ...(patch['owned'] as Record<string, number> | undefined),
    },
    upgrades: [],
    achievements: [...v3Save.achievements, 'premierSatellite', 'premierQuantique', 'premiereAlliance', 'coinCoinDore'],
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
}

async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test('les 4 nouvelles défenses, leurs améliorations et les nouveaux succès', async ({ page }, testInfo) => {
  await seedLateGame(page);
  await page.goto('./');

  const satellite = page.locator('[data-defense="satellite"]');
  await expect(satellite).toContainText('Satellites de veille');
  await expect(page.locator('[data-defense="quantique"]')).toContainText('Ordinateur quantique');
  await expect(page.locator('[data-defense="alliance"]')).toContainText('Alliance mondiale');
  await expect(page.locator('[data-defense="baseLunaire"]')).toContainText('Base lunaire');
  await page.locator('[data-defense="alliance"]').scrollIntoViewIfNeeded();
  await noHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath('1-defenses.png') });

  // 15 Satellites de veille : leur amélioration est à acheter.
  await page.locator('#tab-upgrades').click();
  const upgrades = page.locator('#panel-upgrades');
  await expect(upgrades).toContainText('Liaisons chiffrées');
  await page.screenshot({ path: testInfo.outputPath('2-ameliorations.png') });

  // Les succès dans « Plus » : 60 en tout.
  await page.locator('#tab-more').click();
  const more = page.locator('#panel-more');
  await expect(more).toContainText('sur 60 débloqués');
  const achievement = more.locator('[data-achievement="premierSatellite"]');
  await expect(achievement).toContainText('Tête dans les étoiles');
  await achievement.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('3-succes.png') });

  // Même chose dans le thème Pipeau Tycoon (la page se recharge, la partie est gardée).
  await more.getByText('Pipeau Tycoon', { exact: true }).click();
  await expect(page.locator('[data-defense="satellite"]')).toContainText('Le Nuage');
  await expect(page.locator('[data-defense="quantique"]')).toContainText('Oscar');
  await expect(page.locator('[data-defense="alliance"]')).toContainText('Tournée mondiale');
  await expect(page.locator('[data-defense="baseLunaire"]')).toContainText('Concert sur la Lune');
  await page.locator('[data-defense="alliance"]').scrollIntoViewIfNeeded();
  await noHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath('4-equipe-pipeau.png') });

  await page.locator('#tab-upgrades').click();
  await expect(page.locator('#panel-upgrades')).toContainText('Nuage turbo');
  await page.locator('#tab-more').click();
  const pipeauAchievement = page.locator('#panel-more [data-achievement="premierSatellite"]');
  await expect(pipeauAchievement).toContainText('Sur mon nuage');
  await pipeauAchievement.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('5-succes-pipeau.png') });
});

test('améliorations de fin de partie : la première, puis la suivante, jusqu’à 2 × 10²⁴', async ({ page }, testInfo) => {
  // 320 millions de milliards gagnés pendant la partie : le premier niveau (2 × 10¹⁷) est en vue.
  await seedLateGame(page, { money: 3e17, runEarnings: 3.2e17, totalEarnings: 3.2e17, owned: { baseLunaire: 10 } });
  await page.goto('./');
  await page.locator('#tab-upgrades').click();
  const panel = page.locator('#panel-upgrades');
  const first = panel.locator('[data-upgrade="global1"]');
  await expect(first).toContainText('Inventaire complet');
  await expect(first).toContainText('Toute la production ×1,25');
  await expect(panel.locator('[data-upgrade="global2"]')).toBeHidden();
  await first.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('6-fin-de-partie.png') });

  const rateBefore = await page.locator('.rate').textContent();
  await first.getByRole('button').click();
  await expect(first).toHaveAttribute('data-state', 'owned');
  await expect(page.locator('.rate')).not.toHaveText(rateBefore ?? '');
  // Le niveau 2 (2 × 10¹⁸) n'apparaît qu'à la moitié de son prix en gains de la partie.
  await expect(panel.locator('[data-upgrade="global2"]')).toBeHidden();

  // Thème Pipeau Tycoon : même amélioration, autre nom.
  await page.locator('#tab-more').click();
  await page.locator('#panel-more').getByText('Pipeau Tycoon', { exact: true }).click();
  await page.locator('#tab-upgrades').click();
  const pipeau = page.locator('#panel-upgrades [data-upgrade="global1"]');
  await expect(pipeau).toContainText('Inventaire des pipeaux');
  await expect(pipeau).toHaveAttribute('data-state', 'owned');
  await pipeau.scrollIntoViewIfNeeded();
  await noHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath('7-fin-de-partie-pipeau.png') });
});

test('deuxième série : défenses 13 à 16 et avantages jusqu’à 20 Bn canards de platine', async ({ page }, testInfo) => {
  // 100 millions de canards de platine (10²³ gains cumulés) : six avantages sur huit. Sauvegarde
  // au format 4 (le premier qui compte les reventes), encore lisible en clair.
  await seedLateGame(page, {
    version: 4,
    contract: undefined,
    contracts: [],
    settings: { ...v3Save.settings, autoBuy: [] },
    money: 5e19,
    runEarnings: 1e20,
    totalEarnings: 1e23,
    platinum: 100_000_000,
    stats: { ...v3Save.stats, prestiges: 12 },
    owned: { stationMartienne: 3, bouclierSolaire: 1 },
  });
  await page.goto('./');
  await expect(page.locator('[data-defense="stationMartienne"]')).toContainText('Station martienne');
  await expect(page.locator('[data-defense="bouclierSolaire"]')).toContainText('Bouclier solaire');
  await expect(page.locator('[data-defense="sphereDyson"]')).toContainText('Sphère de Dyson');
  await expect(page.locator('[data-defense="trouNoir"]')).toContainText('Trou noir de quarantaine');
  await page.locator('[data-defense="sphereDyson"]').scrollIntoViewIfNeeded();
  await noHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath('8-defenses-13-16.png') });

  await page.locator('#tab-prestige').click();
  const prestige = page.locator('#panel-prestige');
  await expect(prestige.locator('[data-perk="goldenLonger"]')).toHaveAttribute('data-state', 'unlocked');
  await expect(prestige.locator('[data-perk="attackShield"]')).toContainText('À 100 Md canards de platine');
  await expect(prestige.locator('[data-perk="platinumLegend"]')).toContainText('Légende de la cybersécurité');
  await expect(prestige.locator('[data-perk="platinumLegend"]')).toContainText('À 20,0 Bn canards de platine');
  await prestige.locator('[data-perk="platinumLegend"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('9-avantages.png') });

  await page.locator('#tab-more').click();
  await page.locator('#panel-more').getByText('Pipeau Tycoon', { exact: true }).click();
  await expect(page.locator('[data-defense="stationMartienne"]')).toContainText('La Fusée de Nounours');
  await expect(page.locator('[data-defense="trouNoir"]')).toContainText('Le Big Bang');
  await page.locator('[data-defense="sphereDyson"]').scrollIntoViewIfNeeded();
  await noHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath('10-equipe-13-16-pipeau.png') });
  await page.locator('#tab-prestige').click();
  await expect(page.locator('#panel-prestige [data-perk="platinumLegend"]')).toContainText('Légende du pipeau');
  await page.locator('#panel-prestige [data-perk="platinumLegend"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('11-avantages-pipeau.png') });
});
