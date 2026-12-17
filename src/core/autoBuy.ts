/**
 * Achat automatique (avantage à 100 canards de platine), activable défense par défense.
 * Tant qu'il le peut, il achète l'exemplaire le moins cher parmi les défenses choisies.
 */
import { getDefense, type DefenseId } from '../data/defenses.ts';
import { isDefenseUnlocked, unitPrice } from './economy.ts';
import { buy } from './game.ts';
import { hasPerk } from './prestige.ts';
import type { GameState } from './state.ts';

/** Garde-fou : nombre maximal d'achats en un seul appel. */
const MAX_PURCHASES = 500;

export interface AutoBuyResult {
  bought: Partial<Record<DefenseId, number>>;
  /** Paliers du bonus de quantité franchis, par défense. */
  thresholds: { id: DefenseId; threshold: number }[];
}

/**
 * `extra` : défenses achetées automatiquement même sans l'avantage de prestige
 * (bouton caché de la page, voir index.html). Elles ne sont pas sauvegardées.
 */
export function autoBuy(state: GameState, extra: readonly DefenseId[] = []): AutoBuyResult {
  const result: AutoBuyResult = { bought: {}, thresholds: [] };
  const chosen = new Set<DefenseId>(extra);
  if (hasPerk(state, 'autoBuy')) for (const id of state.settings.autoBuy) chosen.add(id);
  if (chosen.size === 0) return result;
  for (let i = 0; i < MAX_PURCHASES; i++) {
    let cheapest: DefenseId | null = null;
    let cheapestPrice = Infinity;
    for (const id of chosen) {
      const def = getDefense(id);
      if (!isDefenseUnlocked(state, def)) continue;
      const price = unitPrice(def, state.owned[id]);
      if (price < cheapestPrice) {
        cheapest = id;
        cheapestPrice = price;
      }
    }
    if (cheapest === null || cheapestPrice > state.money) break;
    const purchase = buy(state, cheapest, 'x1');
    if (purchase.bought === 0) break;
    result.bought[cheapest] = (result.bought[cheapest] ?? 0) + 1;
    for (const threshold of purchase.thresholds) result.thresholds.push({ id: cheapest, threshold });
  }
  return result;
}

/** Active ou coupe l'achat automatique d'une défense. */
export function setAutoBuy(state: GameState, id: DefenseId, on: boolean): void {
  const list = state.settings.autoBuy.filter((d) => d !== id);
  if (on) list.push(id);
  state.settings.autoBuy = list;
}
