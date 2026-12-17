import { describe, expect, it } from 'vitest';
import {
  bulkPrice,
  clickValue,
  defenseProduction,
  isDefenseUnlocked,
  maxAffordable,
  nextQuantityThreshold,
  previousQuantityThreshold,
  productionPerSecond,
  quantityMultiplier,
  thresholdsCrossed,
  unitPrice,
} from '../../src/core/economy.ts';
import { platinumForEarnings, platinumGain, prestigeMultiplier } from '../../src/core/prestige.ts';
import { createInitialState } from '../../src/core/state.ts';
import { DEFENSES, getDefense } from '../../src/data/defenses.ts';
import { ANTIVIRUS, STAGIAIRE, TEN_FIREWALLS } from './production.ts';

const stagiaire = getDefense('stagiaire');
const antivirus = getDefense('antivirus');

describe('valeurs de contrôle (section 2)', () => {
  it('51e Antivirus avec 50 possédés : environ 130 039', () => {
    expect(unitPrice(antivirus, 50)).toBeCloseTo(130_038.9, 0);
    expect(Math.round(unitPrice(antivirus, 50))).toBe(130_039);
  });

  it('10 premiers Stagiaires achetés ensemble : environ 203,04', () => {
    expect(bulkPrice(stagiaire, 0, 10)).toBeCloseTo(203.04, 2);
  });

  it('canards de platine pour 1, 4 et 100 milliards : 10, 20 et 100', () => {
    expect(platinumForEarnings(1e9)).toBe(10);
    expect(platinumForEarnings(4e9)).toBe(20);
    expect(platinumForEarnings(100e9)).toBe(100);
  });
});

describe('prix', () => {
  it('le premier exemplaire coûte le prix de départ', () => {
    for (const def of DEFENSES) expect(unitPrice(def, 0)).toBe(def.basePrice);
  });

  it('le prix groupé vaut la somme des prix unitaires', () => {
    for (const def of DEFENSES) {
      let sum = 0;
      for (let i = 0; i < 25; i++) sum += unitPrice(def, 7 + i);
      expect(bulkPrice(def, 7, 25) / sum).toBeCloseTo(1, 10);
    }
  });

  it('acheter zéro exemplaire ne coûte rien', () => {
    expect(bulkPrice(antivirus, 3, 0)).toBe(0);
  });

  it('maxAffordable trouve le plus grand nombre payable', () => {
    expect(maxAffordable(stagiaire, 0, 0)).toBe(0);
    expect(maxAffordable(stagiaire, 0, 9.99)).toBe(0);
    expect(maxAffordable(stagiaire, 0, 10)).toBe(1);
    expect(maxAffordable(stagiaire, 0, 203.03)).toBe(9);
    expect(maxAffordable(stagiaire, 0, bulkPrice(stagiaire, 0, 10))).toBe(10);
    for (const money of [55, 1234, 98_765, 3.2e9]) {
      for (const def of DEFENSES) {
        const n = maxAffordable(def, 4, money);
        expect(bulkPrice(def, 4, n)).toBeLessThanOrEqual(money);
        expect(bulkPrice(def, 4, n + 1)).toBeGreaterThan(money);
      }
    }
  });
});

describe('bonus de quantité', () => {
  it('double à 10, 25, 50 et 100, puis tous les 50', () => {
    expect(quantityMultiplier(0)).toBe(1);
    expect(quantityMultiplier(9)).toBe(1);
    expect(quantityMultiplier(10)).toBe(2);
    expect(quantityMultiplier(24)).toBe(2);
    expect(quantityMultiplier(25)).toBe(4);
    expect(quantityMultiplier(50)).toBe(8);
    expect(quantityMultiplier(99)).toBe(8);
    expect(quantityMultiplier(100)).toBe(16);
    expect(quantityMultiplier(149)).toBe(16);
    expect(quantityMultiplier(150)).toBe(32);
    expect(quantityMultiplier(200)).toBe(64);
    expect(quantityMultiplier(250)).toBe(128);
  });

  it('donne le prochain palier', () => {
    expect(nextQuantityThreshold(0)).toBe(10);
    expect(nextQuantityThreshold(10)).toBe(25);
    expect(nextQuantityThreshold(99)).toBe(100);
    expect(nextQuantityThreshold(100)).toBe(150);
    expect(nextQuantityThreshold(151)).toBe(200);
  });

  it('donne le dernier palier atteint', () => {
    expect(previousQuantityThreshold(0)).toBe(0);
    expect(previousQuantityThreshold(9)).toBe(0);
    expect(previousQuantityThreshold(10)).toBe(10);
    expect(previousQuantityThreshold(60)).toBe(50);
    expect(previousQuantityThreshold(100)).toBe(100);
    expect(previousQuantityThreshold(199)).toBe(150);
  });

  it('liste les paliers franchis par un achat', () => {
    expect(thresholdsCrossed(0, 9)).toEqual([]);
    expect(thresholdsCrossed(9, 10)).toEqual([10]);
    expect(thresholdsCrossed(5, 60)).toEqual([10, 25, 50]);
    expect(thresholdsCrossed(140, 210)).toEqual([150, 200]);
  });

  it('s’applique à la production de la défense', () => {
    expect(defenseProduction(antivirus, 9)).toBeCloseTo(9 * ANTIVIRUS);
    expect(defenseProduction(antivirus, 10)).toBeCloseTo(10 * ANTIVIRUS * 2);
    expect(defenseProduction(antivirus, 25)).toBeCloseTo(25 * ANTIVIRUS * 4);
  });
});

describe('production et clic', () => {
  it('additionne les défenses', () => {
    const state = createInitialState(0);
    state.owned.stagiaire = 3;
    state.owned.antivirus = 2;
    expect(productionPerSecond(state)).toBeCloseTo(3 * STAGIAIRE + 2 * ANTIVIRUS);
  });

  it('un clic vaut 1 + 1 % de la production par seconde', () => {
    const state = createInitialState(0);
    expect(clickValue(state)).toBe(1);
    state.owned.pareFeu = 10;
    expect(clickValue(state)).toBeCloseTo(1 + 0.01 * TEN_FIREWALLS);
  });

  it('le prestige donne +5 % par canard de platine (étape 7)', () => {
    expect(prestigeMultiplier(0)).toBe(1);
    expect(prestigeMultiplier(10)).toBeCloseTo(1.5);
    expect(prestigeMultiplier(20)).toBeCloseTo(2);
    const state = createInitialState(0);
    state.platinum = 10;
    state.owned.antivirus = 1;
    expect(productionPerSecond(state)).toBeCloseTo(ANTIVIRUS * 1.5);
    expect(clickValue(state)).toBeCloseTo(1.5 + 0.01 * ANTIVIRUS * 1.5);
  });

  it('platinumGain donne la différence avec ce qui est déjà possédé', () => {
    expect(platinumGain(4e9, 10)).toBe(10);
    expect(platinumGain(4e9, 25)).toBe(0);
    expect(platinumForEarnings(0)).toBe(0);
    expect(platinumForEarnings(5e8)).toBe(7);
  });
});

describe('apparition des défenses', () => {
  it('apparaît à 50 % du prix de départ', () => {
    const state = createInitialState(0);
    expect(isDefenseUnlocked(state, antivirus)).toBe(false);
    state.runEarnings = 59.9;
    expect(isDefenseUnlocked(state, antivirus)).toBe(false);
    state.runEarnings = 60;
    expect(isDefenseUnlocked(state, antivirus)).toBe(true);
  });

  it('reste visible si elle est possédée', () => {
    const state = createInitialState(0);
    state.owned.honeypot = 1;
    expect(isDefenseUnlocked(state, getDefense('honeypot'))).toBe(true);
  });
});
