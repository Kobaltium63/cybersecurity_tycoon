/**
 * Formules de l'économie (section 2 de CLAUDE.md). Logique pure : aucun accès à la page.
 */
import {
  CLICK_BASE,
  PRICE_GROWTH,
  QUANTITY_MULTIPLIER,
  QUANTITY_STEP_AFTER,
  QUANTITY_THRESHOLDS,
  VISIBILITY_RATIO,
} from '../data/balance.ts';
import { ACHIEVEMENT_BONUS } from '../data/achievements.ts';
import { DEFENSES, type DefenseDef } from '../data/defenses.ts';
import { URSSAF } from '../data/events.ts';
import { perkProductionMultiplier, prestigeMultiplier } from './prestige.ts';
import type { GameState } from './state.ts';
import { clickShare, defenseUpgradeMultiplier, globalUpgradeMultiplier } from './upgrades.ts';

/** Prix du prochain exemplaire : prixDepart × 1,15^possédés. */
export function unitPrice(def: DefenseDef, owned: number): number {
  return def.basePrice * PRICE_GROWTH ** owned;
}

/** Prix de k exemplaires : prixDepart × 1,15^possédés × (1,15^k − 1) / 0,15. */
export function bulkPrice(def: DefenseDef, owned: number, count: number): number {
  if (count <= 0) return 0;
  return (def.basePrice * PRICE_GROWTH ** owned * (PRICE_GROWTH ** count - 1)) / (PRICE_GROWTH - 1);
}

/** Nombre maximal d'exemplaires achetables avec la somme donnée. */
export function maxAffordable(def: DefenseDef, owned: number, money: number): number {
  if (!(money > 0)) return 0;
  const first = unitPrice(def, owned);
  if (money < first) return 0;
  // Formule inverse de bulkPrice, puis ajustement pour les erreurs d'arrondi.
  let count = Math.floor(Math.log((money * (PRICE_GROWTH - 1)) / first + 1) / Math.log(PRICE_GROWTH));
  count = Math.max(0, count);
  while (bulkPrice(def, owned, count + 1) <= money) count++;
  while (count > 0 && bulkPrice(def, owned, count) > money) count--;
  return count;
}

/** Multiplicateur du bonus de quantité : ×2 à 10, 25, 50, 100, puis tous les 50. */
export function quantityMultiplier(owned: number): number {
  let steps = 0;
  for (const threshold of QUANTITY_THRESHOLDS) if (owned >= threshold) steps++;
  const lastFixed = QUANTITY_THRESHOLDS[QUANTITY_THRESHOLDS.length - 1] ?? 0;
  if (owned > lastFixed) steps += Math.floor((owned - lastFixed) / QUANTITY_STEP_AFTER);
  return QUANTITY_MULTIPLIER ** steps;
}

/** Prochain palier du bonus de quantité, strictement au-dessus du nombre possédé. */
export function nextQuantityThreshold(owned: number): number {
  for (const threshold of QUANTITY_THRESHOLDS) if (owned < threshold) return threshold;
  const lastFixed = QUANTITY_THRESHOLDS[QUANTITY_THRESHOLDS.length - 1] ?? 0;
  return lastFixed + QUANTITY_STEP_AFTER * (Math.floor((owned - lastFixed) / QUANTITY_STEP_AFTER) + 1);
}

/** Dernier palier atteint (0 si aucun), pour afficher la progression vers le suivant. */
export function previousQuantityThreshold(owned: number): number {
  let previous = 0;
  for (const threshold of QUANTITY_THRESHOLDS) if (owned >= threshold) previous = threshold;
  const lastFixed = QUANTITY_THRESHOLDS[QUANTITY_THRESHOLDS.length - 1] ?? 0;
  if (owned > lastFixed) previous = lastFixed + QUANTITY_STEP_AFTER * Math.floor((owned - lastFixed) / QUANTITY_STEP_AFTER);
  return previous;
}

/** Paliers franchis en passant de `before` à `after` exemplaires. */
export function thresholdsCrossed(before: number, after: number): number[] {
  const crossed: number[] = [];
  let next = nextQuantityThreshold(before);
  while (next <= after) {
    crossed.push(next);
    next = nextQuantityThreshold(next);
  }
  return crossed;
}

/** Production d'une défense, bonus de quantité compris, sans bonus globaux. */
export function defenseProduction(def: DefenseDef, owned: number): number {
  return def.baseProduction * owned * quantityMultiplier(owned);
}

/** Production d'une défense dans la partie : bonus de quantité et amélioration compris. */
export function defenseOutput(state: GameState, def: DefenseDef): number {
  return defenseProduction(def, state.owned[def.id]) * defenseUpgradeMultiplier(state, def.id);
}

/** Somme de la production des défenses, sans bonus globaux. */
export function rawProduction(state: GameState): number {
  let total = 0;
  for (const def of DEFENSES) total += defenseOutput(state, def);
  return total;
}

/** Bonus des succès : +1 % de production par succès débloqué. */
export function achievementMultiplier(state: GameState): number {
  return 1 + ACHIEVEMENT_BONUS * state.achievements.length;
}

/**
 * Bonus qui ne dépendent pas du temps : prestige (et avantage à 20 Bn) × succès ×
 * améliorations de fin de partie × étalonnage. (Les améliorations de fin de partie sont
 * perdues au prestige, comme les autres.)
 */
export function permanentMultiplier(state: GameState): number {
  return (
    prestigeMultiplier(state.platinum) *
    perkProductionMultiplier(state) *
    achievementMultiplier(state) *
    globalUpgradeMultiplier(state) *
    state.calibration
  );
}

/**
 * Bonus temporaires sur la production : canard doré (×5), attaque perdue (×0,5),
 * contrôle de l'URSSOUF (×0,5).
 */
export function temporaryProductionMultiplier(state: GameState): number {
  let multiplier = 1;
  for (const effect of state.events.effects) multiplier *= effect.productionMultiplier;
  if (state.urssaf.penaltyLeft > 0) multiplier *= URSSAF.productionMultiplier;
  return multiplier;
}

/** Bonus temporaires sur la partie fixe du clic (canard doré : tous les gains ×5). */
export function temporaryClickMultiplier(state: GameState): number {
  let multiplier = 1;
  for (const effect of state.events.effects) multiplier *= effect.clickMultiplier;
  return multiplier;
}

/** Multiplicateur global de production : bonus de prestige × bonus de succès × bonus temporaires. */
export function productionMultiplier(state: GameState): number {
  return permanentMultiplier(state) * temporaryProductionMultiplier(state);
}

/** Production totale, en mini-canards par seconde. */
export function productionPerSecond(state: GameState): number {
  return rawProduction(state) * productionMultiplier(state);
}

/**
 * Production sans bonus temporaires : sert aux gains hors ligne, aux contrats et à la
 * récompense des attaques repoussées.
 */
export function baseProductionPerSecond(state: GameState): number {
  return rawProduction(state) * permanentMultiplier(state);
}

/** Valeur d'un clic : 1 × bonus de prestige + 1 % (jusqu'à 5 %) de la production par seconde. */
export function clickValue(state: GameState): number {
  return (
    CLICK_BASE * prestigeMultiplier(state.platinum) * temporaryClickMultiplier(state) +
    clickShare(state) * productionPerSecond(state)
  );
}

/** Une défense est visible dès que les gains de la partie atteignent 50 % de son prix de départ. */
export function isDefenseUnlocked(state: GameState, def: DefenseDef): boolean {
  return state.owned[def.id] > 0 || state.runEarnings >= def.basePrice * VISIBILITY_RATIO;
}
