/**
 * Contrats clients. Ils avancent selon l'horloge réelle (Date.now), donc aussi quand le
 * jeu est fermé. Signer un contrat coûte des mini-canards (étape 7) ; la récompense est
 * calculée à la fin, sur la production sans bonus temporaires.
 * Un seul contrat à la fois, deux avec l'avantage de prestige à 50 canards de platine.
 */
import { CONTRACTS, MIN_CONTRACT_PRICE, getContract, type ContractDef, type ContractId } from '../data/contracts.ts';
import { PERK_CONTRACT_SLOTS } from '../data/prestige.ts';
import { baseProductionPerSecond } from './economy.ts';
import { earn } from './game.ts';
import { hasPerk } from './prestige.ts';
import type { ActiveContract, GameState } from './state.ts';

export function isContractUnlocked(state: GameState, contract: ContractDef): boolean {
  return state.runEarnings >= contract.requiredRunEarnings;
}

/** Nombre de contrats possibles en même temps. */
export function contractSlots(state: GameState): number {
  return hasPerk(state, 'secondContract') ? PERK_CONTRACT_SLOTS : 1;
}

export function activeContract(state: GameState, id: ContractId): ActiveContract | undefined {
  return state.contracts.find((c) => c.id === id);
}

/**
 * Prix pour signer un contrat (étape 7) : quelques secondes de production sans bonus
 * temporaires, comme la récompense, mais nettement moins. Au moins MIN_CONTRACT_PRICE.
 */
export function contractPrice(state: GameState, contract: ContractDef): number {
  return Math.max(MIN_CONTRACT_PRICE, baseProductionPerSecond(state) * contract.priceSeconds);
}

/** Le contrat est débloqué et le joueur a de quoi le payer. */
export function canStartContract(state: GameState, contract: ContractDef): boolean {
  return isContractUnlocked(state, contract) && state.money >= contractPrice(state, contract);
}

/**
 * Démarre un contrat s'il est débloqué, pas déjà en cours, qu'il reste une place et que le
 * joueur peut le payer. Le prix est retiré tout de suite.
 */
export function startContract(state: GameState, id: ContractId, now: number): boolean {
  if (state.contracts.length >= contractSlots(state) || activeContract(state, id)) return false;
  const contract = getContract(id);
  if (!canStartContract(state, contract)) return false;
  state.money -= contractPrice(state, contract);
  state.contracts.push({ id, startedAt: now });
  return true;
}

/**
 * Relance automatique (bouton caché) : signe à nouveau chacun de ces contrats s'il n'est pas
 * en cours, au prix normal. Rien ne se passe tant qu'il manque une place ou des mini-canards.
 * Renvoie les contrats signés.
 */
export function relaunchContracts(state: GameState, ids: readonly ContractId[], now: number): ContractId[] {
  return ids.filter((id) => startContract(state, id, now));
}

export interface ContractProgress {
  contract: ContractDef;
  /** Secondes écoulées (0 si l'horloge a reculé avant le début). */
  elapsed: number;
  remaining: number;
  ratio: number;
}

/** Avancement d'un contrat en cours, ou null s'il n'est pas en cours. */
export function contractProgress(state: GameState, id: ContractId, now: number): ContractProgress | null {
  const active = activeContract(state, id);
  if (!active) return null;
  const contract = getContract(id);
  const elapsed = Math.min(contract.durationSeconds, Math.max(0, (now - active.startedAt) / 1000));
  return { contract, elapsed, remaining: contract.durationSeconds - elapsed, ratio: elapsed / contract.durationSeconds };
}

export interface ContractResult {
  contract: ContractDef;
  reward: number;
}

/** Termine les contrats dont la durée est écoulée, et verse leurs récompenses. */
export function completeContractsIfDone(state: GameState, now: number): ContractResult[] {
  const results: ContractResult[] = [];
  for (const active of [...state.contracts]) {
    const progress = contractProgress(state, active.id, now);
    if (!progress || progress.remaining > 0) continue;
    const reward = baseProductionPerSecond(state) * progress.contract.rewardSeconds;
    earn(state, reward);
    state.contracts = state.contracts.filter((c) => c !== active);
    state.stats.contractsCompleted += 1;
    results.push({ contract: progress.contract, reward });
  }
  return results;
}

export { CONTRACTS };
