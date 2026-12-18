/** Améliorations : effets, conditions et achat. Logique pure. */
import { CLICK_PRODUCTION_SHARE, VISIBILITY_RATIO } from '../data/balance.ts';
import { CLICK_UPGRADES, GLOBAL_UPGRADES, UPGRADES, getUpgrade, type UpgradeDef, type UpgradeId } from '../data/upgrades.ts';
import type { DefenseId } from '../data/defenses.ts';
import type { GameState } from './state.ts';

export function hasUpgrade(state: GameState, id: UpgradeId): boolean {
  return state.upgrades.includes(id);
}

/** Multiplicateur de production d'une défense dû à ses améliorations (produit de leurs effets). */
export function defenseUpgradeMultiplier(state: GameState, defense: DefenseId): number {
  let multiplier = 1;
  for (const upgrade of UPGRADES) {
    if (upgrade.kind === 'defense' && upgrade.defense === defense && hasUpgrade(state, upgrade.id)) multiplier *= upgrade.multiplier;
  }
  return multiplier;
}

/** Multiplicateur de toute la production dû aux améliorations de fin de partie. */
export function globalUpgradeMultiplier(state: GameState): number {
  let multiplier = 1;
  for (const upgrade of GLOBAL_UPGRADES) if (hasUpgrade(state, upgrade.id)) multiplier *= upgrade.multiplier;
  return multiplier;
}

/** Part de la production ajoutée à chaque clic : 1 %, puis 2 à 5 % selon les améliorations. */
export function clickShare(state: GameState): number {
  let share = CLICK_PRODUCTION_SHARE;
  for (const upgrade of CLICK_UPGRADES) if (hasUpgrade(state, upgrade.id)) share = Math.max(share, upgrade.share);
  return share;
}

/**
 * État d'une amélioration :
 * - owned : déjà achetée ;
 * - available : toutes les conditions sont remplies (reste à pouvoir la payer) ;
 * - locked : visible, mais une condition manque (15 exemplaires, niveau précédent) ;
 * - hidden : pas encore montrée (défense pas encore découverte, niveau trop lointain,
 *   amélioration secrète avant son seuil de visibilité).
 */
export type UpgradeStatus = 'owned' | 'available' | 'locked' | 'hidden';

export function upgradeStatus(state: GameState, upgrade: UpgradeDef, defenseUnlocked: (id: DefenseId) => boolean): UpgradeStatus {
  if (hasUpgrade(state, upgrade.id)) return 'owned';
  if (upgrade.kind === 'defense') {
    if (!defenseUnlocked(upgrade.defense)) return 'hidden';
    if (upgrade.visibleFrom !== undefined && state.owned[upgrade.defense] < upgrade.visibleFrom) return 'hidden';
    return state.owned[upgrade.defense] >= upgrade.required ? 'available' : 'locked';
  }
  // Clic et fin de partie : seul le prochain niveau de la série est montré.
  const series: readonly UpgradeDef[] = upgrade.kind === 'click' ? CLICK_UPGRADES : GLOBAL_UPGRADES;
  const previous = series.find((u) => u.kind === upgrade.kind && u.level === upgrade.level - 1);
  if (previous && !hasUpgrade(state, previous.id)) return 'hidden';
  // Fin de partie : montrée à partir de la moitié de son prix en gains de la partie.
  if (upgrade.kind === 'global' && state.runEarnings < upgrade.price * VISIBILITY_RATIO) return 'hidden';
  return 'available';
}

/** Achète une amélioration si ses conditions sont remplies et qu'elle est payable. */
export function buyUpgrade(state: GameState, id: UpgradeId, defenseUnlocked: (id: DefenseId) => boolean): boolean {
  const upgrade = getUpgrade(id);
  if (upgradeStatus(state, upgrade, defenseUnlocked) !== 'available') return false;
  if (state.money < upgrade.price) return false;
  state.money = Math.max(0, state.money - upgrade.price);
  state.upgrades.push(id);
  state.stats.upgradesBought += 1;
  return true;
}

/** Toutes les améliorations, dans l'ordre d'affichage (par prix). */
export const UPGRADES_BY_PRICE: readonly UpgradeDef[] = [...UPGRADES].sort((a, b) => a.price - b.price);
