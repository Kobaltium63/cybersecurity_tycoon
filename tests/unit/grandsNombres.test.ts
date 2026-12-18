/**
 * Non-régression : une partie très avancée (plus de 9 × 10¹⁵ canards de platine, atteints
 * vers 10 à 12 heures de jeu, plus tôt avec l'étalonnage) était refusée au chargement, et le
 * joueur repartait de zéro. Ces tests vérifient qu'elle se charge, et que la copie de secours
 * gardée par une ancienne version est bien reprise.
 */
import { describe, expect, it } from 'vitest';
import { findImpossibleValues } from '../../src/core/integrity.ts';
import { platinumForEarnings, sellCompany } from '../../src/core/prestige.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { CALIBRATION_FACTOR } from '../../src/data/balance.ts';
import { exportGame, importGame } from '../../src/save/exportCode.ts';
import { findRecoverableSave } from '../../src/save/recovery.ts';
import { decodeSave, encodeSave } from '../../src/save/serialize.ts';

const HOUR = 3600 * 1000;
const fixedRandom = () => 0.4242;

/** Partie de 12 heures, revendue plusieurs fois avec l'étalonnage : platine au-delà de 9 × 10¹⁵. */
function lateGame(): GameState {
  const state = createInitialState(0);
  state.totalEarnings = 4.23e39;
  state.runEarnings = 1e39;
  state.money = 5e38;
  state.platinum = platinumForEarnings(3e39) * CALIBRATION_FACTOR;
  state.stats.prestiges = 31;
  state.stats.bestProduction = 3e35;
  state.stats.playSeconds = 12 * 3600;
  state.owned.stagiaire = 120;
  state.owned.trouNoir = 40;
  return state;
}

describe('parties aux très grands nombres', () => {
  it('la partie de test dépasse bien la limite des entiers « sûrs » et reste cohérente', () => {
    const state = lateGame();
    expect(state.platinum).toBeGreaterThan(Number.MAX_SAFE_INTEGER);
    expect(findImpossibleValues(state, 12 * HOUR)).toEqual([]);
  });

  it('une sauvegarde avec plus de 9 × 10¹⁵ canards de platine se charge sans perte', () => {
    const state = lateGame();
    const loaded = decodeSave(encodeSave(state, 12 * HOUR, fixedRandom), 12 * HOUR + 1000);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.platinum).toBe(state.platinum);
    expect(loaded.state.totalEarnings).toBe(state.totalEarnings);
    expect(loaded.state.owned.trouNoir).toBe(40);
  });

  it('le code d\'export d\'une telle partie s\'importe aussi', () => {
    const state = lateGame();
    const result = importGame(exportGame(state, 12 * HOUR, fixedRandom), 12 * HOUR + 1000);
    expect(result.ok).toBe(true);
  });

  it('une revente à ces niveaux donne le total exact, et la partie se recharge', () => {
    const state = lateGame();
    state.calibration = CALIBRATION_FACTOR;
    state.platinum = 17_560_000_000_000_002;
    expect(sellCompany(state)).toBeGreaterThan(0);
    expect(state.platinum).toBe(platinumForEarnings(state.totalEarnings) * CALIBRATION_FACTOR);
    expect(decodeSave(encodeSave(state, 12 * HOUR, fixedRandom), 12 * HOUR + 1000).ok).toBe(true);
  });

  it('un nombre de canards de platine à virgule ou négatif reste refusé', () => {
    for (const platinum of [1.5, -10, Number.POSITIVE_INFINITY]) {
      const state = lateGame();
      state.platinum = platinum;
      const loaded = decodeSave(encodeSave(state, 12 * HOUR, fixedRandom), 12 * HOUR + 1000);
      expect(loaded.ok).toBe(false);
    }
  });

  it('plus de canards de platine que les gains ne le permettent reste refusé', () => {
    const state = lateGame();
    state.platinum = platinumForEarnings(state.totalEarnings) * CALIBRATION_FACTOR * 2;
    const loaded = decodeSave(encodeSave(state, 12 * HOUR, fixedRandom), 12 * HOUR + 1000);
    expect(loaded).toEqual({ ok: false, error: 'incoherente' });
  });
});

describe('reprise de la copie de secours', () => {
  const now = 13 * HOUR;
  const kept = () => encodeSave(lateGame(), 12 * HOUR, fixedRandom);

  it('reprend une partie refusée autrefois, plus avancée que la nouvelle partie', () => {
    const fresh = createInitialState(12 * HOUR);
    fresh.totalEarnings = 5_000;
    const recovered = findRecoverableSave(kept(), fresh, now);
    expect(recovered?.state.platinum).toBe(lateGame().platinum);
  });

  it('reprend la copie quand la sauvegarde actuelle ne se charge pas', () => {
    expect(findRecoverableSave(kept(), null, now)?.ok).toBe(true);
  });

  it('garde la partie actuelle si elle est plus avancée que la copie', () => {
    const current = lateGame();
    current.totalEarnings = 1e40;
    expect(findRecoverableSave(kept(), current, now)).toBeNull();
  });

  it('ne reprend jamais une copie modifiée à la main, ni une copie absente', () => {
    const text = kept();
    const i = Math.floor(text.length / 2);
    const tampered = text.slice(0, i) + (text[i] === 'A' ? 'B' : 'A') + text.slice(i + 1);
    expect(findRecoverableSave(tampered, null, now)).toBeNull();
    expect(findRecoverableSave(null, null, now)).toBeNull();
  });
});
