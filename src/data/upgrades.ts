/**
 * Améliorations à acheter (section 3 de CLAUDE.md). Elles sont perdues au prestige.
 * Les noms et descriptions sont dans src/i18n/fr.ts.
 */
import { DEFENSES, type DefenseId } from './defenses.ts';

/** Prix d'une amélioration de défense : 50 fois le prix de départ de la défense. */
export const DEFENSE_UPGRADE_PRICE_FACTOR = 50;
/** Exemplaires nécessaires pour acheter l'amélioration d'une défense. */
export const DEFENSE_UPGRADE_REQUIRED = 15;
/** Effet d'une amélioration de défense sur sa production. */
export const DEFENSE_UPGRADE_MULTIPLIER = 1.5;

export const CLICK_UPGRADE_IDS = ['clic1', 'clic2', 'clic3', 'clic4'] as const;
export type ClickUpgradeId = (typeof CLICK_UPGRADE_IDS)[number];
export type DefenseUpgradeId = `amelioration-${DefenseId}`;
export const SECRET_UPGRADE_IDS = ['stagiaires-cdi', 'stagiaires-associes'] as const;
export type SecretUpgradeId = (typeof SECRET_UPGRADE_IDS)[number];
export const GLOBAL_UPGRADE_IDS = ['global1', 'global2', 'global3', 'global4', 'global5', 'global6', 'global7', 'global8'] as const;
export type GlobalUpgradeId = (typeof GLOBAL_UPGRADE_IDS)[number];
export type UpgradeId = DefenseUpgradeId | SecretUpgradeId | ClickUpgradeId | GlobalUpgradeId;

export interface DefenseUpgradeDef {
  readonly kind: 'defense';
  readonly id: DefenseUpgradeId | SecretUpgradeId;
  readonly defense: DefenseId;
  readonly price: number;
  /** Exemplaires de la défense nécessaires pour l'acheter. */
  readonly required: number;
  /**
   * Exemplaires à partir desquels l'amélioration est montrée (cadenas et condition). Sans ce
   * champ, elle est montrée dès que la défense est découverte.
   */
  readonly visibleFrom?: number;
  readonly multiplier: number;
}

export interface ClickUpgradeDef {
  readonly kind: 'click';
  readonly id: ClickUpgradeId;
  /** Rang dans la série (1 à 4) : chaque niveau demande le précédent. */
  readonly level: number;
  readonly price: number;
  /** Part de la production par seconde ajoutée à chaque clic une fois achetée. */
  readonly share: number;
}

/**
 * Amélioration de fin de partie : multiplie toute la production. Chaque niveau demande le
 * précédent et n'est montré qu'à partir de la moitié de son prix en gains de la partie.
 */
export interface GlobalUpgradeDef {
  readonly kind: 'global';
  readonly id: GlobalUpgradeId;
  /** Rang dans la série (1 à 8) : chaque niveau demande le précédent. */
  readonly level: number;
  readonly price: number;
  /** Effet sur toute la production. */
  readonly multiplier: number;
}

export type UpgradeDef = DefenseUpgradeDef | ClickUpgradeDef | GlobalUpgradeDef;

export const DEFENSE_UPGRADES: readonly DefenseUpgradeDef[] = DEFENSES.map((def) => ({
  kind: 'defense',
  id: `amelioration-${def.id}`,
  defense: def.id,
  price: def.basePrice * DEFENSE_UPGRADE_PRICE_FACTOR,
  required: DEFENSE_UPGRADE_REQUIRED,
  multiplier: DEFENSE_UPGRADE_MULTIPLIER,
}));

/**
 * Améliorations secrètes : invisibles tant que le joueur n'a pas assez d'exemplaires.
 * « Stagiaires en CDI » : montrée à 450 Stagiaires, achetable à 500, production des
 * Stagiaires × 1 000.
 * « Stagiaires associés » : montrée à 950 Stagiaires, achetable à 1 000, encore × 1 000
 * (× 1 000 000 avec la précédente).
 */
export const SECRET_UPGRADES: readonly DefenseUpgradeDef[] = [
  { kind: 'defense', id: 'stagiaires-cdi', defense: 'stagiaire', price: 1e30, required: 500, visibleFrom: 450, multiplier: 1_000 },
  { kind: 'defense', id: 'stagiaires-associes', defense: 'stagiaire', price: 1e60, required: 1_000, visibleFrom: 950, multiplier: 1_000 },
];

export const CLICK_UPGRADES: readonly ClickUpgradeDef[] = [
  { kind: 'click', id: 'clic1', level: 1, price: 10_000, share: 0.02 },
  { kind: 'click', id: 'clic2', level: 2, price: 1_000_000, share: 0.03 },
  { kind: 'click', id: 'clic3', level: 3, price: 100_000_000, share: 0.04 },
  { kind: 'click', id: 'clic4', level: 4, price: 10_000_000_000, share: 0.05 },
];

/** Effet de chaque amélioration de fin de partie sur toute la production. */
export const GLOBAL_UPGRADE_MULTIPLIER = 1.25;

/**
 * Huit améliorations de fin de partie, de 2 × 10¹⁷ à 2 × 10²⁴ mini-canards (×10 à chaque
 * niveau). Toutes ensemble : production × 1,25⁸, soit environ × 6.
 */
export const GLOBAL_UPGRADES: readonly GlobalUpgradeDef[] = GLOBAL_UPGRADE_IDS.map((id, i) => ({
  kind: 'global',
  id,
  level: i + 1,
  price: 2 * 10 ** (17 + i),
  multiplier: GLOBAL_UPGRADE_MULTIPLIER,
}));

export const UPGRADES: readonly UpgradeDef[] = [...DEFENSE_UPGRADES, ...SECRET_UPGRADES, ...CLICK_UPGRADES, ...GLOBAL_UPGRADES];
export const UPGRADE_IDS: readonly UpgradeId[] = UPGRADES.map((u) => u.id);

export function getUpgrade(id: UpgradeId): UpgradeDef {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade) throw new Error(`Amélioration inconnue : ${id}`);
  return upgrade;
}

export function isSecretUpgradeId(value: unknown): value is SecretUpgradeId {
  return typeof value === 'string' && (SECRET_UPGRADE_IDS as readonly string[]).includes(value);
}

export function isUpgradeId(value: unknown): value is UpgradeId {
  return typeof value === 'string' && (UPGRADE_IDS as readonly string[]).includes(value);
}
