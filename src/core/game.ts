/**
 * Actions du jeu : avancer le temps, cliquer, acheter. Ces fonctions modifient l'état
 * reçu ; le temps est toujours passé en paramètre.
 */
import { MAX_LIVE_STEP_SECONDS } from '../data/balance.ts';
import { DEFENSES, getDefense, type DefenseDef, type DefenseId } from '../data/defenses.ts';
import {
  bulkPrice,
  clickValue,
  isDefenseUnlocked,
  maxAffordable,
  productionPerSecond,
  thresholdsCrossed,
} from './economy.ts';
import type { BuyMode, GameState } from './state.ts';

/** Ajoute des mini-canards gagnés (production ou clic). */
export function earn(state: GameState, amount: number): void {
  if (!(amount > 0) || !Number.isFinite(amount)) return;
  state.money += amount;
  state.runEarnings += amount;
  state.totalEarnings += amount;
}

/**
 * Fait avancer le jeu de `seconds` secondes réellement écoulées.
 * Une durée négative (horloge qui recule) ne rapporte rien.
 * Retourne les mini-canards produits.
 */
export function advance(state: GameState, seconds: number): number {
  if (!(seconds > 0)) return 0;
  const elapsed = Math.min(seconds, MAX_LIVE_STEP_SECONDS);
  const production = productionPerSecond(state);
  const gained = production * elapsed;
  earn(state, gained);
  state.stats.playSeconds += elapsed;
  if (production > state.stats.bestProduction) state.stats.bestProduction = production;
  return gained;
}

/** Un clic sur le canard. Retourne les mini-canards gagnés. */
export function click(state: GameState): number {
  const value = clickValue(state);
  earn(state, value);
  state.stats.clicks += 1;
  state.stats.clickEarnings += value;
  return value;
}

export interface PurchaseQuote {
  /** Nombre d'exemplaires concernés. */
  count: number;
  /** Prix exact (non arrondi). */
  price: number;
  /** Vrai si le joueur peut payer ce prix maintenant. */
  affordable: boolean;
}

/** Ce que coûterait un achat dans le mode choisi. */
export function purchaseQuote(state: GameState, def: DefenseDef, mode: BuyMode): PurchaseQuote {
  const owned = state.owned[def.id];
  let count: number;
  if (mode === 'x10') count = 10;
  else if (mode === 'max') count = Math.max(1, maxAffordable(def, owned, state.money));
  else count = 1;
  const price = bulkPrice(def, owned, count);
  return { count, price, affordable: state.money >= price };
}

export interface PurchaseResult {
  bought: number;
  spent: number;
  /** Paliers du bonus de quantité franchis par cet achat. */
  thresholds: number[];
}

/** Achète une défense dans le mode choisi. Ne fait rien si elle est trop chère ou cachée. */
export function buy(state: GameState, id: DefenseId, mode: BuyMode): PurchaseResult {
  const def = getDefense(id);
  const none: PurchaseResult = { bought: 0, spent: 0, thresholds: [] };
  if (!isDefenseUnlocked(state, def)) return none;
  const quote = purchaseQuote(state, def, mode);
  if (!quote.affordable) return none;
  const before = state.owned[id];
  state.money = Math.max(0, state.money - quote.price);
  state.owned[id] = before + quote.count;
  state.stats.defensesBought += quote.count;
  return { bought: quote.count, spent: quote.price, thresholds: thresholdsCrossed(before, before + quote.count) };
}

/** Première défense encore cachée (affichée en silhouette), ou null. */
export function nextLockedDefense(state: GameState): DefenseDef | null {
  return DEFENSES.find((def) => !isDefenseUnlocked(state, def)) ?? null;
}
