/** Avantages permanents débloqués par les canards de platine (section 3 de CLAUDE.md). */

export const PERK_IDS = ['offline12h', 'secondContract', 'autoBuy', 'goldenFrequency'] as const;
export type PerkId = (typeof PERK_IDS)[number];

export interface PerkDef {
  readonly id: PerkId;
  /** Canards de platine nécessaires. */
  readonly platinum: number;
}

export const PERKS: readonly PerkDef[] = [
  { id: 'offline12h', platinum: 10 },
  { id: 'secondContract', platinum: 50 },
  { id: 'autoBuy', platinum: 100 },
  { id: 'goldenFrequency', platinum: 500 },
];

/** Avec l'avantage « 12 h » : gains hors ligne jusqu'à 12 heures au lieu de 8. */
export const PERK_OFFLINE_MAX_SECONDS = 12 * 3600;
/** Avec l'avantage « deuxième contrat » : deux contrats en même temps. */
export const PERK_CONTRACT_SLOTS = 2;
/** Avec l'avantage « canard doré » : il passe deux fois plus souvent. */
export const PERK_GOLDEN_FREQUENCY = 2;
