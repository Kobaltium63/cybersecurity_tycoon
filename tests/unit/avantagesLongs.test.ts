/**
 * Quatre avantages permanents de très longue durée, jusqu'à 20 Bn (2 × 10¹³) canards de platine.
 */
import { describe, expect, it } from 'vitest';
import { productionPerSecond } from '../../src/core/economy.ts';
import { catchGoldenDuck, effectRemaining, finishAttack, startAttack } from '../../src/core/events.ts';
import { computeAbsence } from '../../src/core/offline.ts';
import { hasPerk, nextPerk, perkProductionMultiplier, prestigeMultiplier, prestigePreview } from '../../src/core/prestige.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { GOLDEN_DUCK } from '../../src/data/events.ts';
import { PERKS } from '../../src/data/prestige.ts';
import { fr } from '../../src/i18n/fr.ts';
import { nounours } from '../../src/i18n/nounours.ts';
import { TEN_ANTIVIRUS } from './production.ts';

const T0 = 1_800_000_000_000;
const HOUR = 3600;

function stateWith(platinum: number): GameState {
  const state = createInitialState(T0);
  state.owned.antivirus = 10;
  state.platinum = platinum;
  return state;
}

describe('avantages de très longue durée', () => {
  it('à 100 000, 100 millions, 100 milliards et 20 Bn canards de platine', () => {
    expect(PERKS.slice(4).map((p) => [p.id, p.platinum])).toEqual([
      ['offlineFull', 1e5],
      ['goldenLonger', 1e8],
      ['attackShield', 1e11],
      ['platinumLegend', 2e13],
    ]);
    // Huit avantages en tout, de plus en plus chers.
    expect(PERKS).toHaveLength(8);
    for (let i = 1; i < PERKS.length; i++) expect(PERKS[i]!.platinum).toBeGreaterThan(PERKS[i - 1]!.platinum);
    expect(nextPerk(2e13 - 1)?.id).toBe('platinumLegend');
    expect(nextPerk(2e13)).toBeNull();
  });

  it('100 000 : gains hors ligne à 100 % au lieu de 50 %', () => {
    const before = stateWith(99_999);
    const after = stateWith(100_000);
    const half = computeAbsence(before, T0, T0 + HOUR * 1000, 'closed');
    const full = computeAbsence(after, T0, T0 + HOUR * 1000, 'closed');
    expect(half.offlineGain).toBeCloseTo(productionPerSecond(before) * 0.5 * HOUR);
    expect(full.offlineGain).toBeCloseTo(productionPerSecond(after) * HOUR);
  });

  it('100 millions : le bonus du canard doré dure 60 secondes au lieu de 30', () => {
    for (const [platinum, seconds] of [[99_999_999, GOLDEN_DUCK.effectSeconds], [100_000_000, 60]] as const) {
      const state = stateWith(platinum);
      state.events.active = { kind: 'golden', endsAt: 12 };
      expect(catchGoldenDuck(state)).toBe(true);
      expect(effectRemaining(state, 'golden')).toBe(seconds);
    }
  });

  it('100 milliards : une attaque ratée ne réduit plus la production, mais compte toujours', () => {
    const state = stateWith(100_000_000_000);
    const rate = productionPerSecond(state);
    state.events.active = { kind: 'attack', attack: 'ddos', phase: 'warning', endsAt: 30 };
    startAttack(state);
    expect(finishAttack(state, 'failure')).toBe(0);
    expect(state.stats.attacksLost).toBe(1);
    expect(effectRemaining(state, 'attackPenalty')).toBe(0);
    expect(productionPerSecond(state)).toBeCloseTo(rate);
  });

  it('20 Bn : toute la production ×2, en plus du bonus de chaque canard de platine', () => {
    const below = stateWith(2e13 - 1);
    const legend = stateWith(2e13);
    expect(perkProductionMultiplier(below)).toBe(1);
    expect(perkProductionMultiplier(legend)).toBe(2);
    expect(productionPerSecond(legend)).toBeCloseTo(TEN_ANTIVIRUS * prestigeMultiplier(2e13) * 2, -6);
  });

  it('l’écran de revente annonce les nouveaux avantages', () => {
    const state = stateWith(0);
    // 10 × √(10¹⁷ / 10⁹) = 100 000 canards de platine.
    state.totalEarnings = 1e17;
    state.runEarnings = 1e17;
    expect(prestigePreview(state).newPerks).toContain('offlineFull');
    expect(hasPerk(state, 'offlineFull')).toBe(false);
  });

  it('ont un nom et un texte dans les deux thèmes', () => {
    for (const perk of PERKS) {
      expect(fr.prestige.perks[perk.id].name).toBeTruthy();
      expect(nounours.prestige.perks[perk.id].name).toBeTruthy();
    }
  });
});
