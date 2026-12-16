import { describe, expect, it } from 'vitest';
import { completeContractIfDone, contractProgress, isContractUnlocked, startContract } from '../../src/core/contracts.ts';
import { applyAbsence } from '../../src/core/offline.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { CONTRACTS, getContract } from '../../src/data/contracts.ts';
import { parseSave, stringifySave } from '../../src/save/serialize.ts';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const T0 = 1_800_000_000_000;

/** 10 Antivirus = 20 mini-canards par seconde, et assez de gains pour le Cabinet dentaire. */
function readyState(): GameState {
  const state = createInitialState(T0);
  state.owned.antivirus = 10;
  state.runEarnings = 600_000;
  state.totalEarnings = 600_000;
  return state;
}

describe('contrats clients', () => {
  it('suivent le tableau de CLAUDE.md', () => {
    expect(CONTRACTS.map((c) => [c.requiredRunEarnings, c.durationSeconds, c.rewardSeconds])).toEqual([
      [5_000, 60, 30],
      [500_000, 5 * 60, 2 * 60],
      [50e6, 15 * 60, 5 * 60],
      [5e9, 30 * 60, 9 * 60],
      [500e9, 3600, 15 * 60],
      [50_000e9, 4 * 3600, 50 * 60],
    ]);
  });

  it('se débloquent avec les gains de la partie', () => {
    const state = readyState();
    expect(isContractUnlocked(state, getContract('dentiste'))).toBe(true);
    expect(isContractUnlocked(state, getContract('lycee'))).toBe(false);
    expect(startContract(state, 'lycee', T0)).toBe(false);
    expect(state.contract).toBeNull();
  });

  it('un seul contrat à la fois', () => {
    const state = readyState();
    expect(startContract(state, 'boulangerie', T0)).toBe(true);
    expect(startContract(state, 'dentiste', T0)).toBe(false);
    expect(state.contract).toEqual({ id: 'boulangerie', startedAt: T0 });
  });

  it('se termine à la fin de sa durée, avec la récompense prévue', () => {
    const state = readyState();
    startContract(state, 'dentiste', T0);
    expect(completeContractIfDone(state, T0 + 4 * MINUTE)).toBeNull();
    expect(contractProgress(state, T0 + 4 * MINUTE)?.remaining).toBeCloseTo(60);
    const result = completeContractIfDone(state, T0 + 5 * MINUTE);
    // 2 minutes de production à 20/s.
    expect(result?.reward).toBeCloseTo(20 * 120);
    expect(state.money).toBeCloseTo(2400);
    expect(state.contract).toBeNull();
    expect(state.stats.contractsCompleted).toBe(1);
    // Une seule récompense.
    expect(completeContractIfDone(state, T0 + 10 * MINUTE)).toBeNull();
  });

  it('la récompense ignore les bonus temporaires', () => {
    const state = readyState();
    startContract(state, 'boulangerie', T0);
    state.events.effects.push({ kind: 'golden', endsAt: 1e9, productionMultiplier: 5, clickMultiplier: 5 });
    expect(completeContractIfDone(state, T0 + MINUTE)?.reward).toBeCloseTo(20 * 30);
  });

  it('se termine correctement quand le jeu est fermé', () => {
    // Le joueur accepte le contrat puis ferme le jeu : la partie est sauvegardée.
    const state = readyState();
    startContract(state, 'dentiste', T0);
    const saved = stringifySave(state, T0 + 10 * SECOND);

    // Il revient 2 heures plus tard.
    const back = T0 + 2 * 60 * MINUTE;
    const loaded = parseSave(saved, back);
    if (!loaded.ok) throw new Error('sauvegarde illisible');
    const game = loaded.state;
    expect(game.contract).toEqual({ id: 'dentiste', startedAt: T0 });
    const absence = applyAbsence(game, loaded.savedAt, back, 'closed');
    const result = completeContractIfDone(game, back);
    expect(result?.contract.id).toBe('dentiste');
    expect(result?.reward).toBeCloseTo(20 * 120);
    expect(game.money).toBeCloseTo(absence.offlineGain + 20 * 120);
    expect(game.contract).toBeNull();
    expect(game.stats.contractsCompleted).toBe(1);
  });

  it('jeu fermé avant la fin : le contrat continue avec le temps restant', () => {
    const state = readyState();
    startContract(state, 'dentiste', T0);
    const loaded = parseSave(stringifySave(state, T0 + MINUTE), T0 + 3 * MINUTE);
    if (!loaded.ok) throw new Error('sauvegarde illisible');
    expect(completeContractIfDone(loaded.state, T0 + 3 * MINUTE)).toBeNull();
    expect(contractProgress(loaded.state, T0 + 3 * MINUTE)?.remaining).toBeCloseTo(120);
  });

  it('horloge reculée : le contrat ne se termine pas en avance', () => {
    const state = readyState();
    startContract(state, 'boulangerie', T0);
    const progress = contractProgress(state, T0 - 3600 * SECOND);
    expect(progress?.elapsed).toBe(0);
    expect(completeContractIfDone(state, T0 - 3600 * SECOND)).toBeNull();
    expect(state.contract).not.toBeNull();
  });
});
