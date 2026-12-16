import { describe, expect, it } from 'vitest';
import { completeContractsIfDone, contractProgress, contractSlots, isContractUnlocked, startContract } from '../../src/core/contracts.ts';
import { applyAbsence } from '../../src/core/offline.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { CONTRACTS, getContract } from '../../src/data/contracts.ts';
import { parseSave, stringifySave } from '../../src/save/serialize.ts';
import { TEN_ANTIVIRUS } from './production.ts';

/** Termine le contrat s'il est fini et retourne son résultat (ou null). */
const completeContractIfDone = (state: GameState, now: number) => completeContractsIfDone(state, now)[0] ?? null;

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const T0 = 1_800_000_000_000;

/** 10 Antivirus, et assez de gains pour le Cabinet dentaire. */
const RATE = TEN_ANTIVIRUS;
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
    expect(state.contracts).toEqual([]);
  });

  it('un seul contrat à la fois', () => {
    const state = readyState();
    expect(startContract(state, 'boulangerie', T0)).toBe(true);
    expect(startContract(state, 'dentiste', T0)).toBe(false);
    expect(state.contracts).toEqual([{ id: 'boulangerie', startedAt: T0 }]);
  });

  it('se termine à la fin de sa durée, avec la récompense prévue', () => {
    const state = readyState();
    startContract(state, 'dentiste', T0);
    expect(completeContractIfDone(state, T0 + 4 * MINUTE)).toBeNull();
    expect(contractProgress(state, 'dentiste', T0 + 4 * MINUTE)?.remaining).toBeCloseTo(60);
    const result = completeContractIfDone(state, T0 + 5 * MINUTE);
    // 2 minutes de production.
    expect(result?.reward).toBeCloseTo(RATE * 120);
    expect(state.money).toBeCloseTo(RATE * 120);
    expect(state.contracts).toEqual([]);
    expect(state.stats.contractsCompleted).toBe(1);
    // Une seule récompense.
    expect(completeContractIfDone(state, T0 + 10 * MINUTE)).toBeNull();
  });

  it('la récompense ignore les bonus temporaires', () => {
    const state = readyState();
    startContract(state, 'boulangerie', T0);
    state.events.effects.push({ kind: 'golden', endsAt: 1e9, productionMultiplier: 5, clickMultiplier: 5 });
    expect(completeContractIfDone(state, T0 + MINUTE)?.reward).toBeCloseTo(RATE * 30);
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
    expect(game.contracts).toEqual([{ id: 'dentiste', startedAt: T0 }]);
    const absence = applyAbsence(game, loaded.savedAt, back, 'closed');
    const result = completeContractIfDone(game, back);
    expect(result?.contract.id).toBe('dentiste');
    expect(result?.reward).toBeCloseTo(RATE * 120);
    expect(game.money).toBeCloseTo(absence.offlineGain + RATE * 120);
    expect(game.contracts).toEqual([]);
    expect(game.stats.contractsCompleted).toBe(1);
  });

  it('jeu fermé avant la fin : le contrat continue avec le temps restant', () => {
    const state = readyState();
    startContract(state, 'dentiste', T0);
    const loaded = parseSave(stringifySave(state, T0 + MINUTE), T0 + 3 * MINUTE);
    if (!loaded.ok) throw new Error('sauvegarde illisible');
    expect(completeContractIfDone(loaded.state, T0 + 3 * MINUTE)).toBeNull();
    expect(contractProgress(loaded.state, 'dentiste', T0 + 3 * MINUTE)?.remaining).toBeCloseTo(120);
  });

  it('horloge reculée : le contrat ne se termine pas en avance', () => {
    const state = readyState();
    startContract(state, 'boulangerie', T0);
    const progress = contractProgress(state, 'boulangerie', T0 - 3600 * SECOND);
    expect(progress?.elapsed).toBe(0);
    expect(completeContractIfDone(state, T0 - 3600 * SECOND)).toBeNull();
    expect(state.contracts).toHaveLength(1);
  });
});

describe('deuxième contrat simultané (50 canards de platine)', () => {
  it('donne deux places, mais jamais deux fois le même client', () => {
    const state = readyState();
    expect(contractSlots(state)).toBe(1);
    state.platinum = 50;
    expect(contractSlots(state)).toBe(2);
    expect(startContract(state, 'boulangerie', T0)).toBe(true);
    expect(startContract(state, 'boulangerie', T0)).toBe(false);
    expect(startContract(state, 'dentiste', T0)).toBe(true);
    expect(startContract(state, 'lycee', T0)).toBe(false);
    expect(state.contracts.map((c) => c.id)).toEqual(['boulangerie', 'dentiste']);
  });

  it('chaque contrat se termine à son heure', () => {
    const state = readyState();
    state.platinum = 50;
    startContract(state, 'boulangerie', T0);
    startContract(state, 'dentiste', T0);
    const first = completeContractsIfDone(state, T0 + MINUTE);
    expect(first.map((r) => r.contract.id)).toEqual(['boulangerie']);
    expect(state.contracts.map((c) => c.id)).toEqual(['dentiste']);
    const both = completeContractsIfDone(state, T0 + 10 * MINUTE);
    expect(both.map((r) => r.contract.id)).toEqual(['dentiste']);
    expect(state.stats.contractsCompleted).toBe(2);
  });
});
