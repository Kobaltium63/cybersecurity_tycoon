/**
 * Améliorations de fin de partie : huit niveaux qui multiplient toute la production,
 * le dernier à 2 × 10²⁴ mini-canards.
 */
import { describe, expect, it } from 'vitest';
import { baseProductionPerSecond, isDefenseUnlocked, productionPerSecond } from '../../src/core/economy.ts';
import { findImpossibleValues, spentThisRun } from '../../src/core/integrity.ts';
import { sellCompany } from '../../src/core/prestige.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { buyUpgrade, globalUpgradeMultiplier, upgradeStatus } from '../../src/core/upgrades.ts';
import { getDefense, type DefenseId } from '../../src/data/defenses.ts';
import { GLOBAL_UPGRADES, UPGRADES, getUpgrade, isSecretUpgradeId } from '../../src/data/upgrades.ts';
import { fr } from '../../src/i18n/fr.ts';
import { nounours } from '../../src/i18n/nounours.ts';
import { decodeSave, encodeSave } from '../../src/save/serialize.ts';

const unlocked = (state: GameState) => (id: DefenseId) => isDefenseUnlocked(state, getDefense(id));

function richState(): GameState {
  const state = createInitialState(0);
  state.owned.datacenter = 10;
  state.runEarnings = state.totalEarnings = 1e25;
  state.money = 5e24;
  return state;
}

describe('améliorations de fin de partie', () => {
  it('huit niveaux, de 2 × 10¹⁷ à 2 × 10²⁴, ×10 à chaque niveau', () => {
    expect(GLOBAL_UPGRADES.map((u) => u.price)).toEqual([2e17, 2e18, 2e19, 2e20, 2e21, 2e22, 2e23, 2e24]);
    expect(GLOBAL_UPGRADES.map((u) => u.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const upgrade of GLOBAL_UPGRADES) expect(upgrade.multiplier).toBe(1.25);
  });

  it('la dernière amélioration du jeu coûte 2 × 10²⁴ (hors amélioration secrète)', () => {
    const regular = UPGRADES.filter((u) => !isSecretUpgradeId(u.id));
    expect(Math.max(...regular.map((u) => u.price))).toBe(2e24);
    expect(getUpgrade('global8').price).toBe(2e24);
  });

  it('montrée à la moitié de son prix en gains de la partie, puis niveau par niveau', () => {
    const state = createInitialState(0);
    const first = getUpgrade('global1');
    state.runEarnings = 0.99e17;
    expect(upgradeStatus(state, first, unlocked(state))).toBe('hidden');
    state.runEarnings = 1e17;
    expect(upgradeStatus(state, first, unlocked(state))).toBe('available');
    // Le niveau 2 attend le niveau 1, même avec assez de gains.
    state.runEarnings = 1e19;
    expect(upgradeStatus(state, getUpgrade('global2'), unlocked(state))).toBe('hidden');
  });

  it('chaque niveau multiplie toute la production par 1,25, et se perd à la revente', () => {
    const state = richState();
    const before = productionPerSecond(state);
    for (const upgrade of GLOBAL_UPGRADES) expect(buyUpgrade(state, upgrade.id, unlocked(state))).toBe(true);
    expect(globalUpgradeMultiplier(state)).toBeCloseTo(1.25 ** 8);
    expect(productionPerSecond(state)).toBeCloseTo(before * 1.25 ** 8);
    expect(state.money).toBeCloseTo(5e24 - 2.2222222e24, -18);
    sellCompany(state);
    expect(globalUpgradeMultiplier(state)).toBe(1);
  });

  it('un niveau trop cher reste à acheter', () => {
    const state = richState();
    state.money = 1e17;
    expect(buyUpgrade(state, 'global1', unlocked(state))).toBe(false);
    expect(state.upgrades).toEqual([]);
  });

  it('ont un nom et un texte dans les deux thèmes', () => {
    for (const upgrade of GLOBAL_UPGRADES) {
      expect(fr.globalUpgradeInfo[upgrade.id].name).toBeTruthy();
      expect(nounours.globalUpgradeInfo[upgrade.id].name).toBeTruthy();
      expect(nounours.globalUpgradeInfo[upgrade.id].name).not.toBe(fr.globalUpgradeInfo[upgrade.id].name);
    }
  });
});

describe('sauvegarde et contrôle des améliorations de fin de partie', () => {
  /** Une longue partie : 50 Bases lunaires et les deux premiers niveaux achetés. */
  function boughtTwo(): GameState {
    const state = createInitialState(0);
    state.owned.baseLunaire = 50;
    state.upgrades = ['global1', 'global2'];
    state.runEarnings = state.totalEarnings = spentThisRun(state) + 1e17;
    state.money = 1e17;
    state.stats.playSeconds = 100 * 3600;
    state.stats.bestProduction = baseProductionPerSecond(state);
    return state;
  }

  it('une partie honnête passe et se recharge sans perte', () => {
    const state = boughtTwo();
    expect(findImpossibleValues(state, 100 * 3600 * 1000)).toEqual([]);
    const loaded = decodeSave(encodeSave(state, 100 * 3600 * 1000, () => 0.42), 100 * 3600 * 1000);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.state.upgrades).toEqual(['global1', 'global2']);
  });

  it('un niveau acheté sans le précédent est repéré', () => {
    const state = boughtTwo();
    state.upgrades = ['global2'];
    expect(findImpossibleValues(state, 100 * 3600 * 1000)).toContain('amelioration');
  });
});
