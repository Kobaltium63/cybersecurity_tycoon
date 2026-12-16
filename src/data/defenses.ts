/**
 * Les 8 défenses du jeu. Les chiffres d'équilibrage vivent ici et nulle part ailleurs.
 * Les noms et descriptions sont dans src/i18n/fr.ts.
 */

export const DEFENSE_IDS = [
  'stagiaire',
  'antivirus',
  'pareFeu',
  'analysteSoc',
  'pentester',
  'honeypot',
  'iaDetection',
  'datacenter',
] as const;

export type DefenseId = (typeof DEFENSE_IDS)[number];

export interface DefenseDef {
  readonly id: DefenseId;
  /** Prix du premier exemplaire, en mini-canards. */
  readonly basePrice: number;
  /** Production d'un exemplaire, en mini-canards par seconde, sans bonus. */
  readonly baseProduction: number;
}

export const DEFENSES: readonly DefenseDef[] = [
  { id: 'stagiaire', basePrice: 10, baseProduction: 0.1 },
  { id: 'antivirus', basePrice: 120, baseProduction: 1 },
  { id: 'pareFeu', basePrice: 1_500, baseProduction: 9 },
  { id: 'analysteSoc', basePrice: 20_000, baseProduction: 80 },
  { id: 'pentester', basePrice: 300_000, baseProduction: 750 },
  { id: 'honeypot', basePrice: 5_000_000, baseProduction: 7_500 },
  { id: 'iaDetection', basePrice: 90_000_000, baseProduction: 80_000 },
  { id: 'datacenter', basePrice: 1_800_000_000, baseProduction: 950_000 },
];

export function getDefense(id: DefenseId): DefenseDef {
  const def = DEFENSES.find((d) => d.id === id);
  if (!def) throw new Error(`Défense inconnue : ${id}`);
  return def;
}
