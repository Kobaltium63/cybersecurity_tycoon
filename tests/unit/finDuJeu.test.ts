/**
 * Fin du jeu : à 10¹⁰⁰ mini-canards gagnés depuis toujours, tous les mini-canards de
 * l'univers ont été créés. La page de fin s'affiche, puis tout recommence à zéro.
 */
import { describe, expect, it } from 'vitest';
import { endingSummary, isUniverseComplete, restartGame } from '../../src/core/ending.ts';
import { earn } from '../../src/core/game.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { UNIVERSE_EARNINGS } from '../../src/data/balance.ts';
import { fr } from '../../src/i18n/fr.ts';
import { nounours } from '../../src/i18n/nounours.ts';
import { decodeSave, encodeSave } from '../../src/save/serialize.ts';

const DAY = 86_400_000;

/** Une partie qui vient d'atteindre la fin du jeu. */
function universeState(now: number): GameState {
  const state = createInitialState(now - 300 * DAY);
  state.totalEarnings = UNIVERSE_EARNINGS;
  state.runEarnings = UNIVERSE_EARNINGS;
  state.money = 1e99;
  state.platinum = 3e46;
  state.owned.trouNoir = 400;
  state.upgrades = ['clic1', 'clic2'];
  state.achievements = ['premierCoinCoin', 'premierStagiaire'];
  state.stats.prestiges = 42;
  state.stats.clicks = 123_456;
  state.stats.playSeconds = 900 * 3600;
  state.stats.bestProduction = 1e96;
  state.settings = { reduceEffects: true, buyMode: 'max', moreTime: true, autoBuy: ['stagiaire'], sound: false, theme: 'nounours' };
  state.contracts = [{ id: 'boulangerie', startedAt: now - 1000 }];
  state.calibration = 1;
  return state;
}

describe('fin du jeu', () => {
  it('arrive à 10¹⁰⁰ mini-canards gagnés depuis toujours (un gogol)', () => {
    expect(UNIVERSE_EARNINGS).toBe(1e100);
  });

  it('pas encore atteinte juste avant, atteinte dès que les gains franchissent 10¹⁰⁰', () => {
    const state = createInitialState(0);
    state.totalEarnings = state.runEarnings = 9.9e99;
    expect(isUniverseComplete(state)).toBe(false);
    earn(state, 1e98);
    expect(isUniverseComplete(state)).toBe(true);
  });

  it('compte les gains depuis toujours, pas le solde ni les gains de la partie', () => {
    const state = createInitialState(0);
    state.money = state.runEarnings = 2e100;
    state.totalEarnings = 9e99;
    expect(isUniverseComplete(state)).toBe(false);
  });

  it('remise à zéro complète : seuls les réglages sont gardés', () => {
    const now = 1_800_000_000_000;
    const before = universeState(now);
    const after = restartGame(before, now);
    const fresh = createInitialState(now);
    expect(after.money).toBe(0);
    expect(after.runEarnings).toBe(0);
    expect(after.totalEarnings).toBe(0);
    expect(after.platinum).toBe(0);
    expect(after.owned).toEqual(fresh.owned);
    expect(after.upgrades).toEqual([]);
    expect(after.achievements).toEqual([]);
    expect(after.contracts).toEqual([]);
    expect(after.stats).toEqual(fresh.stats);
    expect(after.settings).toEqual(before.settings);
    expect(after.settings).not.toBe(before.settings);
    expect(isUniverseComplete(after)).toBe(false);
  });

  it('garde l’étalonnage de la page en cours', () => {
    const state = universeState(0);
    state.calibration = 10;
    expect(restartGame(state, 0).calibration).toBe(10);
  });

  it('la page de fin résume la partie avant la remise à zéro', () => {
    expect(endingSummary(universeState(0))).toEqual({
      totalEarnings: 1e100,
      playSeconds: 900 * 3600,
      clicks: 123_456,
      prestiges: 42,
      platinum: 3e46,
    });
  });

  it('une partie arrivée à la fin se sauvegarde et se recharge sans être refusée', () => {
    const now = 1_800_000_000_000;
    const loaded = decodeSave(encodeSave(universeState(now), now), now);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(isUniverseComplete(loaded.state)).toBe(true);
  });

  it('la page de fin existe dans les deux thèmes', () => {
    expect(fr.ending.title).toContain('canards');
    expect(fr.ending.lines.join(' ')).toContain('mini-canards possibles dans l’univers');
    expect(nounours.ending.lines.join(' ')).toContain('pipeaux possibles dans l’univers');
    expect(nounours.ending.restart).not.toBe(fr.ending.restart);
  });
});
