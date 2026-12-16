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
export type UpgradeId = DefenseUpgradeId | ClickUpgradeId;

export interface DefenseUpgradeDef {
  readonly kind: 'defense';
  readonly id: DefenseUpgradeId;
  readonly defense: DefenseId;
  readonly price: number;
  readonly required: number;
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

export type UpgradeDef = DefenseUpgradeDef | ClickUpgradeDef;

export const DEFENSE_UPGRADES: readonly DefenseUpgradeDef[] = DEFENSES.map((def) => ({
  kind: 'defense',
  id: `amelioration-${def.id}`,
  defense: def.id,
  price: def.basePrice * DEFENSE_UPGRADE_PRICE_FACTOR,
  required: DEFENSE_UPGRADE_REQUIRED,
  multiplier: DEFENSE_UPGRADE_MULTIPLIER,
}));

export const CLICK_UPGRADES: readonly ClickUpgradeDef[] = [
  { kind: 'click', id: 'clic1', level: 1, price: 10_000, share: 0.02 },
  { kind: 'click', id: 'clic2', level: 2, price: 1_000_000, share: 0.03 },
  { kind: 'click', id: 'clic3', level: 3, price: 100_000_000, share: 0.04 },
  { kind: 'click', id: 'clic4', level: 4, price: 10_000_000_000, share: 0.05 },
];

export const UPGRADES: readonly UpgradeDef[] = [...DEFENSE_UPGRADES, ...CLICK_UPGRADES];
export const UPGRADE_IDS: readonly UpgradeId[] = UPGRADES.map((u) => u.id);

export function getUpgrade(id: UpgradeId): UpgradeDef {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade) throw new Error(`Amélioration inconnue : ${id}`);
  return upgrade;
}

export function isUpgradeId(value: unknown): value is UpgradeId {
  return typeof value === 'string' && (UPGRADE_IDS as readonly string[]).includes(value);
}
