/**
 * Contrats clients. Ils avancent selon l'horloge réelle (Date.now), donc aussi quand le
 * jeu est fermé. La récompense est calculée à la fin, sur la production sans bonus temporaires.
 */
import { CONTRACTS, getContract, type ContractDef, type ContractId } from '../data/contracts.ts';
import { baseProductionPerSecond } from './economy.ts';
import { earn } from './game.ts';
import type { GameState } from './state.ts';

export function isContractUnlocked(state: GameState, contract: ContractDef): boolean {
  return state.runEarnings >= contract.requiredRunEarnings;
}

/** Démarre un contrat s'il est débloqué et qu'aucun autre n'est en cours. */
export function startContract(state: GameState, id: ContractId, now: number): boolean {
  if (state.contract !== null) return false;
  const contract = getContract(id);
  if (!isContractUnlocked(state, contract)) return false;
  state.contract = { id, startedAt: now };
  return true;
}

export interface ContractProgress {
  contract: ContractDef;
  /** Secondes écoulées (0 si l'horloge a reculé avant le début). */
  elapsed: number;
  remaining: number;
  ratio: number;
}

export function contractProgress(state: GameState, now: number): ContractProgress | null {
  if (!state.contract) return null;
  const contract = getContract(state.contract.id);
  const elapsed = Math.min(contract.durationSeconds, Math.max(0, (now - state.contract.startedAt) / 1000));
  return { contract, elapsed, remaining: contract.durationSeconds - elapsed, ratio: elapsed / contract.durationSeconds };
}

export interface ContractResult {
  contract: ContractDef;
  reward: number;
}

/** Termine le contrat en cours si sa durée est écoulée, et verse la récompense. */
export function completeContractIfDone(state: GameState, now: number): ContractResult | null {
  const progress = contractProgress(state, now);
  if (!progress || progress.remaining > 0) return null;
  const reward = baseProductionPerSecond(state) * progress.contract.rewardSeconds;
  earn(state, reward);
  state.contract = null;
  state.stats.contractsCompleted += 1;
  return { contract: progress.contract, reward };
}

export { CONTRACTS };
