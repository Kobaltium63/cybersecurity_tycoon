import { describe, expect, it } from 'vitest';
import { canStartContract, completeContractsIfDone, contractPrice, contractProgress, contractSlots, isContractUnlocked, relaunchContracts, startContract } from '../../src/core/contracts.ts';
import { applyAbsence } from '../../src/core/offline.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { CONTRACTS, MIN_CONTRACT_PRICE, getContract, type ContractId } from '../../src/data/contracts.ts';
import { decodeSave, encodeSave } from '../../src/save/serialize.ts';
import { TEN_ANTIVIRUS } from './production.ts';

/** Termine le contrat s'il est fini et retourne son résultat (ou null). */
const completeContractIfDone = (state: GameState, now: number) => completeContractsIfDone(state, now)[0] ?? null;

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const T0 = 1_800_000_000_000;

/** 10 Antivirus, assez de gains pour le Cabinet dentaire et de quoi payer les contrats. */
const RATE = TEN_ANTIVIRUS;
const MONEY = 1_000;
function readyState(): GameState {
  const state = createInitialState(T0);
  state.owned.antivirus = 10;
  state.runEarnings = 600_000;
  state.totalEarnings = 600_000;
  state.money = MONEY;
  return state;
}

/** Prix d'un contrat pour la partie de readyState() (10 Antivirus). */
const priceOf = (id: ContractId) => contractPrice(readyState(), getContract(id));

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
    // 2 minutes de production, après avoir payé le contrat en le signant.
    expect(result?.reward).toBeCloseTo(RATE * 120);
    expect(state.money).toBeCloseTo(MONEY - priceOf('dentiste') + RATE * 120);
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
    const saved = encodeSave(state, T0 + 10 * SECOND);

    // Il revient 2 heures plus tard.
    const back = T0 + 2 * 60 * MINUTE;
    const loaded = decodeSave(saved, back);
    if (!loaded.ok) throw new Error('sauvegarde illisible');
    const game = loaded.state;
    expect(game.contracts).toEqual([{ id: 'dentiste', startedAt: T0 }]);
    const absence = applyAbsence(game, loaded.savedAt, back, 'closed');
    const result = completeContractIfDone(game, back);
    expect(result?.contract.id).toBe('dentiste');
    expect(result?.reward).toBeCloseTo(RATE * 120);
    expect(game.money).toBeCloseTo(MONEY - priceOf('dentiste') + absence.offlineGain + RATE * 120);
    expect(game.contracts).toEqual([]);
    expect(game.stats.contractsCompleted).toBe(1);
  });

  it('jeu fermé avant la fin : le contrat continue avec le temps restant', () => {
    const state = readyState();
    startContract(state, 'dentiste', T0);
    const loaded = decodeSave(encodeSave(state, T0 + MINUTE), T0 + 3 * MINUTE);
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

describe('contrats payants (étape 7)', () => {
  it('coûtent quelques secondes de production, bien moins que la récompense', () => {
    expect(CONTRACTS.map((c) => c.priceSeconds)).toEqual([10, 40, 100, 180, 300, 1000]);
    for (const contract of CONTRACTS) expect(contract.rewardSeconds).toBeGreaterThanOrEqual(2 * contract.priceSeconds);
    // 10 Antivirus : 40 secondes de production pour le Cabinet dentaire.
    expect(priceOf('dentiste')).toBeCloseTo(RATE * 40);
  });

  it('ont un prix minimal, même sans production', () => {
    const state = readyState();
    state.owned.antivirus = 0;
    expect(contractPrice(state, getContract('boulangerie'))).toBe(MIN_CONTRACT_PRICE);
  });

  it('le prix est retiré en signant', () => {
    const state = readyState();
    expect(startContract(state, 'dentiste', T0)).toBe(true);
    expect(state.money).toBeCloseTo(MONEY - priceOf('dentiste'));
  });

  it('sont refusés tant que le joueur n’a pas la somme, sans rien changer', () => {
    const state = readyState();
    state.money = priceOf('dentiste') - 1;
    expect(canStartContract(state, getContract('dentiste'))).toBe(false);
    expect(startContract(state, 'dentiste', T0)).toBe(false);
    expect(state.money).toBe(priceOf('dentiste') - 1);
    expect(state.contracts).toEqual([]);
    state.money += 1;
    expect(startContract(state, 'dentiste', T0)).toBe(true);
    expect(state.money).toBeCloseTo(0);
  });

  it('une partie de l’étape 6 avec un contrat en cours le garde, sans rien payer', () => {
    // Contrat signé avant l'étape 7, quand c'était gratuit : la sauvegarde ne connaît pas de prix.
    const state = readyState();
    state.contracts = [{ id: 'dentiste', startedAt: T0 }];
    const loaded = decodeSave(encodeSave(state, T0 + MINUTE), T0 + MINUTE);
    if (!loaded.ok) throw new Error('sauvegarde refusée');
    expect(loaded.state.contracts).toEqual([{ id: 'dentiste', startedAt: T0 }]);
    expect(loaded.state.money).toBe(MONEY);
    const result = completeContractIfDone(loaded.state, T0 + 5 * MINUTE);
    expect(result?.reward).toBeCloseTo(RATE * 120);
    expect(loaded.state.money).toBeCloseTo(MONEY + RATE * 120);
  });
});

describe('deuxième contrat simultané (50 canards de platine)', () => {
  it('donne deux places, mais jamais deux fois le même client', () => {
    const state = readyState();
    expect(contractSlots(state)).toBe(1);
    state.platinum = 50;
    state.money = 100_000;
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
    state.money = 100_000;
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

describe('relance automatique de la Boulangerie (bouton caché)', () => {
  it('signe à nouveau le contrat dès qu’il se termine, au prix normal', () => {
    const state = readyState();
    const price = priceOf('boulangerie');
    expect(relaunchContracts(state, ['boulangerie'], T0)).toEqual(['boulangerie']);
    expect(state.money).toBeCloseTo(MONEY - price);
    // Pas encore fini : rien à relancer.
    expect(relaunchContracts(state, ['boulangerie'], T0 + 30 * SECOND)).toEqual([]);
    expect(state.contracts).toHaveLength(1);

    const end = T0 + MINUTE;
    const result = completeContractIfDone(state, end);
    expect(result?.reward).toBeCloseTo(RATE * 30);
    expect(relaunchContracts(state, ['boulangerie'], end)).toEqual(['boulangerie']);
    expect(state.contracts).toEqual([{ id: 'boulangerie', startedAt: end }]);
    expect(state.money).toBeCloseTo(MONEY - price + RATE * 30 - price);
    expect(state.stats.contractsCompleted).toBe(1);
  });

  it('attend que le joueur ait la somme, sans rien changer', () => {
    const state = readyState();
    state.money = 0;
    expect(relaunchContracts(state, ['boulangerie'], T0)).toEqual([]);
    expect(state.contracts).toEqual([]);
    expect(state.money).toBe(0);
  });

  it('ne prend pas la place d’un autre contrat en cours', () => {
    const state = readyState();
    expect(startContract(state, 'dentiste', T0)).toBe(true);
    expect(relaunchContracts(state, ['boulangerie'], T0)).toEqual([]);
    expect(state.contracts.map((c) => c.id)).toEqual(['dentiste']);
  });

  it('bouton arrêté : rien n’est relancé', () => {
    const state = readyState();
    expect(relaunchContracts(state, [], T0)).toEqual([]);
    expect(state.contracts).toEqual([]);
  });
});
