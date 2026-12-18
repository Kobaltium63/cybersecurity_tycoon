import { describe, expect, it } from 'vitest';
import { contractPrice } from '../../src/core/contracts.ts';
import { baseProductionPerSecond, clickValue, productionPerSecond } from '../../src/core/economy.ts';
import { advance } from '../../src/core/game.ts';
import { findImpossibleValues } from '../../src/core/integrity.ts';
import { platinumForEarnings, prestigePreview, sellCompany } from '../../src/core/prestige.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { CALIBRATION_FACTOR } from '../../src/data/balance.ts';
import { getContract } from '../../src/data/contracts.ts';
import { decodeSave, encodeSave, toSaveData } from '../../src/save/serialize.ts';
import { KNOWN_OPTIONS, calibrationFromAddress, nameKey } from '../../src/ui/addressOptions.ts';
import { TEN_ANTIVIRUS } from './production.ts';

const B = CALIBRATION_FACTOR;

function withAntivirus(calibration: number): GameState {
  const state = createInitialState(0);
  state.owned.antivirus = 10;
  state.calibration = calibration;
  return state;
}

describe('étalonnage : lu dans l’adresse', () => {
  // Table d'essai : le nom « essai » demande l'étalonnage.
  const table = new Map([[nameKey('essai'), B]]);

  it('empreinte FNV-1a sur 32 bits', () => {
    expect(nameKey('')).toBe(0x811c9dc5);
    expect(nameKey('a')).toBe(0xe40c292c);
  });

  it('sans nom reconnu, rien ne change', () => {
    expect(calibrationFromAddress('', table)).toBe(1);
    expect(calibrationFromAddress('?relance-boulangerie', table)).toBe(1);
    expect(calibrationFromAddress('?achat-auto=essai', table)).toBe(1);
    expect(calibrationFromAddress('?relance-boulangerie&achat-auto=antivirus')).toBe(1);
  });

  it('avec un nom reconnu, seul ou avec d’autres paramètres', () => {
    expect(CALIBRATION_FACTOR).toBe(10);
    expect(calibrationFromAddress('?essai', table)).toBe(B);
    expect(calibrationFromAddress('?essai=1', table)).toBe(B);
    expect(calibrationFromAddress('?relance-boulangerie&essai', table)).toBe(B);
  });

  it('la table du jeu donne toujours le même facteur', () => {
    expect(KNOWN_OPTIONS.size).toBe(2);
    for (const factor of KNOWN_OPTIONS.values()) expect(factor).toBe(B);
  });
});

describe('étalonnage : effet sur la production', () => {
  it('multiplie la production totale et celle sans bonus temporaires', () => {
    const normal = withAntivirus(1);
    const calibrated = withAntivirus(B);
    expect(productionPerSecond(normal)).toBeCloseTo(TEN_ANTIVIRUS);
    expect(productionPerSecond(calibrated)).toBeCloseTo(B * TEN_ANTIVIRUS);
    expect(baseProductionPerSecond(calibrated)).toBeCloseTo(B * baseProductionPerSecond(normal));
  });

  it('se cumule avec le canard doré', () => {
    const calibrated = withAntivirus(B);
    calibrated.events.effects.push({ kind: 'golden', endsAt: 1e9, productionMultiplier: 5, clickMultiplier: 5 });
    expect(productionPerSecond(calibrated)).toBeCloseTo(5 * B * TEN_ANTIVIRUS);
  });

  it('les gains du temps qui passe suivent, la partie fixe du clic ne change pas', () => {
    const normal = withAntivirus(1);
    const calibrated = withAntivirus(B);
    expect(advance(calibrated, 60)).toBeCloseTo(B * advance(normal, 60));
    const empty = createInitialState(0);
    empty.calibration = B;
    expect(clickValue(empty)).toBe(1);
  });

  it('les contrats suivent la production multipliée (prix et récompense)', () => {
    const bakery = getContract('boulangerie');
    const normal = withAntivirus(1);
    const calibrated = withAntivirus(B);
    normal.owned.antivirus = calibrated.owned.antivirus = 100;
    expect(contractPrice(calibrated, bakery)).toBeCloseTo(B * contractPrice(normal, bakery));
  });

  it('n’est jamais sauvegardé : la partie rechargée repart sans bonus', () => {
    const calibrated = withAntivirus(B);
    // Des gains qui couvrent les 10 Antivirus, pour une partie plausible.
    calibrated.runEarnings = calibrated.totalEarnings = 10_000;
    expect(toSaveData(calibrated, 1_700_000_000_000)).not.toHaveProperty('calibration');
    const loaded = decodeSave(encodeSave(calibrated, 1_700_000_000_000), 1_700_000_000_000);
    expect(loaded.ok && loaded.state.calibration).toBe(1);
  });
});

describe('étalonnage : canards de platine', () => {
  /** Une partie à 4 milliards de gains cumulés : 20 canards de platine en temps normal. */
  function rich(calibration: number, platinum = 0): GameState {
    const state = createInitialState(0);
    state.runEarnings = state.totalEarnings = 4e9;
    state.platinum = platinum;
    // Canards de platine déjà possédés, reçus à une revente faite avec ce même étalonnage.
    state.platinumBase = Math.min(platinum / calibration, platinumForEarnings(state.totalEarnings));
    state.stats.prestiges = platinum > 0 ? 1 : 0;
    state.calibration = calibration;
    return state;
  }

  it('la revente rapporte ×10 canards de platine', () => {
    expect(platinumForEarnings(4e9)).toBe(20);
    expect(prestigePreview(rich(1)).gain).toBe(20);
    expect(prestigePreview(rich(B)).gain).toBe(20 * B);
    const state = rich(B);
    expect(sellCompany(state)).toBe(20 * B);
    expect(state.platinum).toBe(20 * B);
  });

  it('compte ceux déjà possédés : on reçoit seulement la différence', () => {
    expect(prestigePreview(rich(B, 50)).gain).toBe(20 * B - 50);
    // En temps normal, 200 canards de platine dépassent déjà les 20 du calcul normal.
    expect(prestigePreview(rich(1, 20 * B)).gain).toBe(0);
  });

  it('une partie revendue avec l’étalonnage se recharge sans être refusée', () => {
    const state = rich(B);
    sellCompany(state);
    state.calibration = 1;
    expect(findImpossibleValues(state, 1_700_000_000_000)).not.toContain('platine');
    const loaded = decodeSave(encodeSave(state, 1_700_000_000_000), 1_700_000_000_000);
    expect(loaded.ok && loaded.state.platinum).toBe(20 * B);
  });

  it('au-delà de ×10, les canards de platine restent impossibles', () => {
    const state = rich(1, 20 * B + 1);
    expect(findImpossibleValues(state, 1_700_000_000_000)).toContain('platine');
  });
});
