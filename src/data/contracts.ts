/** Contrats clients (section 3 de CLAUDE.md). Les noms sont dans src/i18n/fr.ts. */

export const CONTRACT_IDS = ['boulangerie', 'dentiste', 'lycee', 'banque', 'hopital', 'agenceSpatiale'] as const;
export type ContractId = (typeof CONTRACT_IDS)[number];

export interface ContractDef {
  readonly id: ContractId;
  /** Gains de la partie nécessaires pour proposer ce contrat. */
  readonly requiredRunEarnings: number;
  /** Durée du contrat, en secondes. */
  readonly durationSeconds: number;
  /** Récompense : ce nombre de secondes de production (sans bonus temporaires). */
  readonly rewardSeconds: number;
  /** Prix pour signer : ce nombre de secondes de production (sans bonus temporaires). */
  readonly priceSeconds: number;
}

/** Prix minimal d'un contrat, en mini-canards. */
export const MIN_CONTRACT_PRICE = 100;

export const CONTRACTS: readonly ContractDef[] = [
  { id: 'boulangerie', requiredRunEarnings: 5_000, durationSeconds: 60, rewardSeconds: 30, priceSeconds: 10 },
  { id: 'dentiste', requiredRunEarnings: 500_000, durationSeconds: 5 * 60, rewardSeconds: 2 * 60, priceSeconds: 40 },
  { id: 'lycee', requiredRunEarnings: 50_000_000, durationSeconds: 15 * 60, rewardSeconds: 5 * 60, priceSeconds: 100 },
  { id: 'banque', requiredRunEarnings: 5_000_000_000, durationSeconds: 30 * 60, rewardSeconds: 9 * 60, priceSeconds: 180 },
  { id: 'hopital', requiredRunEarnings: 500_000_000_000, durationSeconds: 3600, rewardSeconds: 15 * 60, priceSeconds: 300 },
  { id: 'agenceSpatiale', requiredRunEarnings: 50_000_000_000_000, durationSeconds: 4 * 3600, rewardSeconds: 50 * 60, priceSeconds: 1000 },
];

export function getContract(id: ContractId): ContractDef {
  const contract = CONTRACTS.find((c) => c.id === id);
  if (!contract) throw new Error(`Contrat inconnu : ${id}`);
  return contract;
}

export function isContractId(value: unknown): value is ContractId {
  return typeof value === 'string' && (CONTRACT_IDS as readonly string[]).includes(value);
}
