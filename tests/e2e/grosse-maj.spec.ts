/**
 * Grosse mise à jour : les 4 nouvelles défenses, leurs améliorations et les nouveaux succès
 * s'affichent dans les deux thèmes, sans défilement horizontal.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v3Save = JSON.parse(readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8'));

/** Une partie de fin de jeu : les 4 nouvelles défenses sont découvertes, 15 Satellites de veille. */
async function seedLateGame(page: Page) {
  const save = JSON.stringify({
    ...v3Save,
    savedAt: Date.now(),
    contract: null,
    money: 4e14,
    runEarnings: 2e15,
    totalEarnings: 2e15,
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

  // Les succès dans « Plus » : 50 en tout.
  await page.locator('#tab-more').click();
  const more = page.locator('#panel-more');
  await expect(more).toContainText('sur 50 débloqués');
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
