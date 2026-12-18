/** Avantages permanents débloqués par les canards de platine (section 3 de CLAUDE.md). */

export const PERK_IDS = [
  'offline12h',
  'secondContract',
  'autoBuy',
  'goldenFrequency',
  'offlineFull',
  'goldenLonger',
  'attackShield',
  'platinumLegend',
] as const;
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
  // Deuxième série (demandée par Baptiste) : quatre avantages de très longue durée, jusqu'à
  // 20 Bn (2 × 10¹³) canards de platine, environ ×1 000 entre deux paliers.
  { id: 'offlineFull', platinum: 100_000 },
  { id: 'goldenLonger', platinum: 100_000_000 },
  { id: 'attackShield', platinum: 100_000_000_000 },
  { id: 'platinumLegend', platinum: 20_000_000_000_000 },
];

/** Avec l'avantage « 12 h » : gains hors ligne jusqu'à 12 heures au lieu de 8. */
export const PERK_OFFLINE_MAX_SECONDS = 12 * 3600;
/** Avec l'avantage « deuxième contrat » : deux contrats en même temps. */
export const PERK_CONTRACT_SLOTS = 2;
/** Avec l'avantage « canard doré » : il passe deux fois plus souvent. */
export const PERK_GOLDEN_FREQUENCY = 2;
/** À 100 000 canards de platine : gains hors ligne à 100 % au lieu de 50 %. */
export const PERK_OFFLINE_RATE = 1;
/** À 100 millions : le bonus du canard doré dure 60 secondes au lieu de 30. */
export const PERK_GOLDEN_EFFECT_SECONDS = 60;
/** À 20 Bn : toute la production ×2. */
export const PERK_LEGEND_MULTIPLIER = 2;
