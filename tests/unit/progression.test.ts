import { describe, expect, it } from 'vitest';
import { checkAchievements } from '../../src/core/achievements.ts';
import { clickValue, isDefenseUnlocked, productionPerSecond } from '../../src/core/economy.ts';
import { click } from '../../src/core/game.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { buyUpgrade, clickShare, upgradeStatus } from '../../src/core/upgrades.ts';
import { ACHIEVEMENTS } from '../../src/data/achievements.ts';
import { getDefense, type DefenseId } from '../../src/data/defenses.ts';
import { CLICK_UPGRADES, DEFENSE_UPGRADES, SECRET_UPGRADES, UPGRADES, getUpgrade } from '../../src/data/upgrades.ts';
import { fr } from '../../src/i18n/fr.ts';
import { nounours } from '../../src/i18n/nounours.ts';
import { ANTIVIRUS, STAGIAIRE, TEN_ANTIVIRUS, TEN_FIREWALLS } from './production.ts';

const unlocked = (state: GameState) => (id: DefenseId) => isDefenseUnlocked(state, getDefense(id));

describe('données des améliorations', () => {
  it('une par défense, au prix de 50 fois le prix de départ, à 15 exemplaires', () => {
    expect(DEFENSE_UPGRADES).toHaveLength(16);
    expect(getUpgrade('amelioration-antivirus').price).toBe(6_000);
    expect(getUpgrade('amelioration-datacenter').price).toBe(90_000_000_000);
    expect(getUpgrade('amelioration-baseLunaire').price).toBe(17_500_000_000_000_000);
    for (const upgrade of DEFENSE_UPGRADES) {
      expect(upgrade.required).toBe(15);
      expect(upgrade.multiplier).toBe(1.5);
    }
  });

  it('quatre pour le clic : 2 à 5 %, de 10 000 à 10 milliards', () => {
    expect(CLICK_UPGRADES.map((u) => [u.share, u.price])).toEqual([
      [0.02, 10_000],
      [0.03, 1_000_000],
      [0.04, 100_000_000],
      [0.05, 10_000_000_000],
    ]);
    expect(UPGRADES).toHaveLength(30);
  });

  it('une secrète pour les Stagiaires : montrée à 450, achetable à 500, production × 1 000', () => {
    expect(SECRET_UPGRADES).toHaveLength(2);
    const upgrade = getUpgrade('stagiaires-cdi');
    expect(upgrade).toMatchObject({ kind: 'defense', defense: 'stagiaire', required: 500, visibleFrom: 450, multiplier: 1_000 });
  });

  it('une deuxième secrète pour les Stagiaires : montrée à 950, achetable à 1 000, encore × 1 000', () => {
    const upgrade = getUpgrade('stagiaires-associes');
    expect(upgrade).toMatchObject({ kind: 'defense', defense: 'stagiaire', required: 1_000, visibleFrom: 950, multiplier: 1_000 });
  });
});

describe('amélioration secrète des Stagiaires', () => {
  const upgrade = getUpgrade('stagiaires-cdi');

  it('reste invisible sous 450 Stagiaires, même avec de quoi la payer', () => {
    const state = createInitialState(0);
    state.money = 1e33;
    for (const owned of [0, 15, 100, 449]) {
      state.owned.stagiaire = owned;
      expect(upgradeStatus(state, upgrade, unlocked(state))).toBe('hidden');
      expect(buyUpgrade(state, upgrade.id, unlocked(state))).toBe(false);
    }
  });

  it('apparaît avec un cadenas de 450 à 499 Stagiaires', () => {
    const state = createInitialState(0);
    state.money = 1e33;
    for (const owned of [450, 499]) {
      state.owned.stagiaire = owned;
      expect(upgradeStatus(state, upgrade, unlocked(state))).toBe('locked');
      expect(buyUpgrade(state, upgrade.id, unlocked(state))).toBe(false);
    }
  });

  it('s’achète à 500 Stagiaires et multiplie leur production par 1 000', () => {
    const state = createInitialState(0);
    state.owned.stagiaire = 500;
    state.upgrades = ['amelioration-stagiaire'];
    state.money = upgrade.price;
    expect(upgradeStatus(state, upgrade, unlocked(state))).toBe('available');
    // 500 Stagiaires : 12 paliers de quantité (10, 25, 50, 100, puis 150 à 500), donc × 4 096.
    const before = 500 * STAGIAIRE * 4_096 * 1.5;
    expect(productionPerSecond(state)).toBeCloseTo(before);
    expect(buyUpgrade(state, upgrade.id, unlocked(state))).toBe(true);
    expect(state.money).toBe(0);
    expect(productionPerSecond(state)).toBeCloseTo(before * 1_000);
    expect(upgradeStatus(state, upgrade, unlocked(state))).toBe('owned');
  });

  it('a un nom et un texte', () => {
    expect(fr.secretUpgradeInfo['stagiaires-cdi'].name).toBe('Stagiaires en CDI');
  });
});

describe('deuxième amélioration secrète des Stagiaires', () => {
  const upgrade = getUpgrade('stagiaires-associes');

  it('reste invisible sous 950 Stagiaires, même avec de quoi la payer', () => {
    const state = createInitialState(0);
    state.money = 1e63;
    for (const owned of [0, 500, 949]) {
      state.owned.stagiaire = owned;
      expect(upgradeStatus(state, upgrade, unlocked(state))).toBe('hidden');
      expect(buyUpgrade(state, upgrade.id, unlocked(state))).toBe(false);
    }
  });

  it('apparaît avec un cadenas de 950 à 999 Stagiaires', () => {
    const state = createInitialState(0);
    state.money = 1e63;
    for (const owned of [950, 999]) {
      state.owned.stagiaire = owned;
      expect(upgradeStatus(state, upgrade, unlocked(state))).toBe('locked');
      expect(buyUpgrade(state, upgrade.id, unlocked(state))).toBe(false);
    }
  });

  it('s’achète à 1 000 Stagiaires et multiplie encore leur production par 1 000', () => {
    const state = createInitialState(0);
    state.owned.stagiaire = 1_000;
    state.upgrades = ['amelioration-stagiaire', 'stagiaires-cdi'];
    state.money = upgrade.price;
    expect(upgradeStatus(state, upgrade, unlocked(state))).toBe('available');
    // 1 000 Stagiaires : 22 paliers de quantité (10, 25, 50, 100, puis 150 à 1 000), donc × 2²².
    const before = 1_000 * STAGIAIRE * 2 ** 22 * 1.5 * 1_000;
    expect(productionPerSecond(state) / before).toBeCloseTo(1);
    expect(buyUpgrade(state, upgrade.id, unlocked(state))).toBe(true);
    expect(state.money).toBe(0);
    expect(productionPerSecond(state) / before).toBeCloseTo(1_000);
    expect(upgradeStatus(state, upgrade, unlocked(state))).toBe('owned');
  });

  it('a un nom et un texte dans les deux thèmes', () => {
    expect(fr.secretUpgradeInfo['stagiaires-associes'].name).toBe('Stagiaires associés');
    expect(nounours.secretUpgradeInfo['stagiaires-associes'].name).toBe('L’orchestre des mille Nicolas');
  });
});

describe('améliorations de défense', () => {
  it('demandent 15 exemplaires', () => {
    const state = createInitialState(0);
    state.money = 1e6;
    state.owned.antivirus = 14;
    const upgrade = getUpgrade('amelioration-antivirus');
    expect(upgradeStatus(state, upgrade, unlocked(state))).toBe('locked');
    expect(buyUpgrade(state, upgrade.id, unlocked(state))).toBe(false);
    state.owned.antivirus = 15;
    expect(upgradeStatus(state, upgrade, unlocked(state))).toBe('available');
  });

  it('sont cachées tant que la défense n’est pas découverte', () => {
    const state = createInitialState(0);
    expect(upgradeStatus(state, getUpgrade('amelioration-honeypot'), unlocked(state))).toBe('hidden');
  });

  it('multiplient la production de la défense par 1,5', () => {
    const state = createInitialState(0);
    state.owned.antivirus = 15; // bonus de quantité ×2
    state.money = 6_000;
    expect(productionPerSecond(state)).toBeCloseTo(15 * ANTIVIRUS * 2);
    expect(buyUpgrade(state, 'amelioration-antivirus', unlocked(state))).toBe(true);
    expect(state.money).toBe(0);
    expect(productionPerSecond(state)).toBeCloseTo(15 * ANTIVIRUS * 2 * 1.5);
    expect(state.stats.upgradesBought).toBe(1);
    expect(upgradeStatus(state, getUpgrade('amelioration-antivirus'), unlocked(state))).toBe('owned');
  });

  it('refusent un achat trop cher ou déjà fait', () => {
    const state = createInitialState(0);
    state.owned.antivirus = 15;
    state.money = 5_999;
    expect(buyUpgrade(state, 'amelioration-antivirus', unlocked(state))).toBe(false);
    state.money = 20_000;
    expect(buyUpgrade(state, 'amelioration-antivirus', unlocked(state))).toBe(true);
    expect(buyUpgrade(state, 'amelioration-antivirus', unlocked(state))).toBe(false);
    expect(state.money).toBe(14_000);
  });
});

describe('améliorations de clic', () => {
  it('s’achètent dans l’ordre et augmentent la part de production par clic', () => {
    const state = createInitialState(0);
    state.owned.pareFeu = 10;
    state.money = 2e10;
    expect(clickShare(state)).toBe(0.01);
    expect(upgradeStatus(state, getUpgrade('clic2'), unlocked(state))).toBe('hidden');
    expect(buyUpgrade(state, 'clic2', unlocked(state))).toBe(false);
    expect(buyUpgrade(state, 'clic1', unlocked(state))).toBe(true);
    expect(clickShare(state)).toBe(0.02);
    expect(clickValue(state)).toBeCloseTo(1 + 0.02 * TEN_FIREWALLS);
    for (const id of ['clic2', 'clic3', 'clic4'] as const) expect(buyUpgrade(state, id, unlocked(state))).toBe(true);
    expect(clickShare(state)).toBe(0.05);
  });
});

describe('succès', () => {
  it('il y en a 60, chacun avec un nom', () => {
    expect(ACHIEVEMENTS).toHaveLength(60);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(60);
    for (const achievement of ACHIEVEMENTS) expect(fr.achievements.names[achievement.id]).toBeTruthy();
  });

  it('se débloquent une seule fois et donnent +1 % de production chacun', () => {
    const state = createInitialState(0);
    state.owned.antivirus = 10;
    click(state);
    const first = checkAchievements(state).map((a) => a.id);
    expect(first).toContain('premierCoinCoin');
    expect(first).toContain('premierAntivirus');
    expect(first).toContain('goutteAGoutte');
    expect(checkAchievements(state)).toEqual([]);
    expect(productionPerSecond(state)).toBeCloseTo(TEN_ANTIVIRUS * (1 + 0.01 * state.achievements.length));
  });

  it('comptent l’export de la partie et le retour hors ligne', () => {
    const state = createInitialState(0);
    state.stats.exports = 1;
    state.stats.offlineReturns = 1;
    const ids = checkAchievements(state).map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(['sauvegardePrudente', 'bonRetour']));
  });

  it('« défense en profondeur » demande une défense de chaque type', () => {
    const state = createInitialState(0);
    for (const id of Object.keys(state.owned) as DefenseId[]) state.owned[id] = 1;
    state.owned.datacenter = 0;
    expect(checkAchievements(state).map((a) => a.id)).not.toContain('defenseEnProfondeur');
    state.owned.datacenter = 1;
    expect(checkAchievements(state).map((a) => a.id)).toContain('defenseEnProfondeur');
  });
});

describe('mini-infos', () => {
  it('au moins 40 conseils, sans doublon', () => {
    expect(fr.tips.list.length).toBeGreaterThanOrEqual(40);
    expect(new Set(fr.tips.list).size).toBe(fr.tips.list.length);
  });

  it('aucune marque réelle de mini-jeu ni adresse cliquable', () => {
    for (const tip of fr.tips.list) expect(tip).not.toMatch(/https?:|www\./);
  });
});
