/**
 * Les 16 défenses du jeu. Les chiffres d'équilibrage vivent ici et nulle part ailleurs.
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
  'satellite',
  'quantique',
  'alliance',
  'baseLunaire',
  'stationMartienne',
  'bouclierSolaire',
  'sphereDyson',
  'trouNoir',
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
  { id: 'stagiaire', basePrice: 10, baseProduction: 0.05 },
  { id: 'antivirus', basePrice: 120, baseProduction: 0.5 },
  { id: 'pareFeu', basePrice: 3_000, baseProduction: 4.5 },
  { id: 'analysteSoc', basePrice: 20_000, baseProduction: 34 },
  { id: 'pentester', basePrice: 300_000, baseProduction: 320 },
  { id: 'honeypot', basePrice: 5_000_000, baseProduction: 3_200 },
  { id: 'iaDetection', basePrice: 90_000_000, baseProduction: 34_000 },
  { id: 'datacenter', basePrice: 1_800_000_000, baseProduction: 400_000 },
  // Grosse mise à jour : quatre défenses de fin de partie. Prix ×20 à ×22 et production ×12 à ×13
  // par rapport à la précédente, comme entre le Pentester et le Datacenter.
  { id: 'satellite', basePrice: 36_000_000_000, baseProduction: 4_700_000 },
  { id: 'quantique', basePrice: 750_000_000_000, baseProduction: 55_000_000 },
  { id: 'alliance', basePrice: 16_000_000_000_000, baseProduction: 700_000_000 },
  { id: 'baseLunaire', basePrice: 350_000_000_000_000, baseProduction: 9_000_000_000 },
  // Deuxième série : quatre défenses après la Base lunaire, avec les mêmes écarts (prix ×22 à ×24,
  // production ×13 à ×14 d'une défense à la suivante).
  { id: 'stationMartienne', basePrice: 8_000_000_000_000_000, baseProduction: 120_000_000_000 },
  { id: 'bouclierSolaire', basePrice: 190_000_000_000_000_000, baseProduction: 1_600_000_000_000 },
  { id: 'sphereDyson', basePrice: 4_500_000_000_000_000_000, baseProduction: 21_000_000_000_000 },
  { id: 'trouNoir', basePrice: 110_000_000_000_000_000_000, baseProduction: 280_000_000_000_000 },
];

export function getDefense(id: DefenseId): DefenseDef {
  const def = DEFENSES.find((d) => d.id === id);
  if (!def) throw new Error(`Défense inconnue : ${id}`);
  return def;
}
