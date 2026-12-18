/**
 * Non-régression : une partie très avancée (plus de 9 × 10¹⁵ canards de platine, atteints
 * vers 10 à 12 heures de jeu, plus tôt avec l'étalonnage) était refusée au chargement, et le
 * joueur repartait de zéro. Ces tests vérifient qu'elle se charge, et que la copie de secours
 * gardée par une ancienne version est bien reprise.
 */
import { describe, expect, it } from 'vitest';
import { findImpossibleValues } from '../../src/core/integrity.ts';
import { canPrestige, platinumForEarnings, prestigePreview, sellCompany } from '../../src/core/prestige.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { CALIBRATION_FACTOR } from '../../src/data/balance.ts';
import { exportGame, importGame } from '../../src/save/exportCode.ts';
import { findRecoverableSave } from '../../src/save/recovery.ts';
import { protect } from '../../src/save/protection.ts';
import { decodeSave, encodeSave, toSaveData } from '../../src/save/serialize.ts';

const HOUR = 3600 * 1000;
const fixedRandom = () => 0.4242;

/** Partie de 12 heures, revendue plusieurs fois avec l'étalonnage : platine au-delà de 9 × 10¹⁵. */
function lateGame(): GameState {
  const state = createInitialState(0);
  state.totalEarnings = 4.23e39;
  state.runEarnings = 1e39;
  state.money = 5e38;
  state.platinumBase = platinumForEarnings(3e39);
  state.platinum = state.platinumBase * CALIBRATION_FACTOR;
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

  it('une revente à ces niveaux donne le bon total, et la partie se recharge', () => {
    const state = lateGame();
    state.calibration = CALIBRATION_FACTOR;
    expect(sellCompany(state)).toBeGreaterThan(0);
    const expected = platinumForEarnings(state.totalEarnings) * CALIBRATION_FACTOR;
    expect(Math.abs(state.platinum - expected) / expected).toBeLessThan(1e-12);
    expect(state.platinumBase).toBe(platinumForEarnings(state.totalEarnings));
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

/**
 * Non-régression : une partie revendue avec ?canards (×10 sur les canards de platine) ne
 * pouvait plus être revendue sans : il fallait 100 fois plus de gains pour dépasser les
 * canards de platine déjà possédés. C'était le cas des parties retrouvées.
 */
describe('revente d’une partie revendue avec l’étalonnage', () => {
  /** Sauvegarde enregistrée avant la version 8 (sans canards de platine de base). */
  function version7Save(state: GameState, savedAt: number): string {
    const { platinumBase: _base, ...data } = toSaveData(state, savedAt);
    return protect(JSON.stringify({ ...data, version: 7 }), fixedRandom);
  }

  /** La partie retrouvée : revendue avec ?canards, puis encore 20 % de gains en plus. */
  function recoveredGame(): GameState {
    const state = lateGame();
    state.totalEarnings = 3e39 * 1.2;
    return state;
  }

  it('une ancienne sauvegarde revendue avec ?canards peut être revendue sans', () => {
    const loaded = decodeSave(version7Save(recoveredGame(), 12 * HOUR), 12 * HOUR + 1000);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    const state = loaded.state;
    expect(state.calibration).toBe(1);
    // La base devient celle des gains actuels : la revente rapporte ce qui est gagné ensuite.
    expect(state.platinumBase).toBe(platinumForEarnings(state.totalEarnings));
    state.totalEarnings *= 1.5;
    state.runEarnings *= 1.5;
    expect(canPrestige(state)).toBe(true);
    const before = state.platinum;
    const gain = sellCompany(state);
    expect(gain).toBe(platinumForEarnings(state.totalEarnings) - platinumForEarnings(3e39 * 1.2));
    expect(state.platinum).toBe(before + gain);
    expect(decodeSave(encodeSave(state, 13 * HOUR, fixedRandom), 13 * HOUR + 1000).ok).toBe(true);
  });

  it('sans ?canards, la revente marche dès que les gains augmentent, même après des reventes ×10', () => {
    const state = createInitialState(0);
    state.totalEarnings = state.runEarnings = 4e9;
    state.calibration = CALIBRATION_FACTOR;
    expect(sellCompany(state)).toBe(200);
    // Le joueur rouvre le jeu sans ?canards et gagne un peu plus : la revente reste possible.
    state.calibration = 1;
    state.totalEarnings = state.runEarnings = 9e9;
    expect(prestigePreview(state).gain).toBe(10);
    expect(sellCompany(state)).toBe(10);
    expect(state.platinum).toBe(210);
    // Et de nouveau avec ?canards.
    state.calibration = CALIBRATION_FACTOR;
    state.totalEarnings = state.runEarnings = 16e9;
    expect(sellCompany(state)).toBe(100);
    expect(state.platinum).toBe(310);
    expect(findImpossibleValues(state, 0)).not.toContain('platine');
  });

  it('une ancienne partie sans étalonnage garde tous ses canards de platine comme base', () => {
    const state = createInitialState(0);
    state.totalEarnings = 9e9;
    state.platinum = 20;
    state.stats.prestiges = 1;
    state.stats.bestProduction = 1e7;
    const loaded = decodeSave(version7Save(state, HOUR), HOUR);
    expect(loaded.ok && loaded.state.platinumBase).toBe(20);
    expect(loaded.ok && prestigePreview(loaded.state).gain).toBe(10);
  });

  it('plus de canards de platine de base que les gains ne le permettent est refusé', () => {
    const state = lateGame();
    state.platinumBase = platinumForEarnings(state.totalEarnings) + 1e6;
    expect(findImpossibleValues(state, 12 * HOUR)).toContain('platine');
  });
});
