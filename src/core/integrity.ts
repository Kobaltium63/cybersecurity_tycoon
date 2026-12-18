/**
 * Valeurs impossibles : une sauvegarde dont les chiffres ne peuvent pas venir d'une vraie
 * partie est refusée. Ce n'est pas une protection inviolable (le code du jeu est public),
 * seulement un filet contre la triche facile. Les marges évitent de refuser une vraie partie.
 */
import { CALIBRATION_FACTOR, CLICK_BASE } from '../data/balance.ts';
import { CONTRACTS } from '../data/contracts.ts';
import { DEFENSES } from '../data/defenses.ts';
import { GOLDEN_DUCK } from '../data/events.ts';
import {
  INTEGRITY_ABSOLUTE_TOLERANCE,
  INTEGRITY_LOWEST_BASE_PRICES,
  INTEGRITY_MAX_CLICKS_PER_SECOND,
  INTEGRITY_RATE_SAFETY,
  INTEGRITY_RELATIVE_TOLERANCE,
  INTEGRITY_TIME_MARGIN_SECONDS,
} from '../data/integrity.ts';
import { PERK_CONTRACT_SLOTS, PERKS } from '../data/prestige.ts';
import { CLICK_UPGRADES, GLOBAL_UPGRADES, getUpgrade, type UpgradeDef } from '../data/upgrades.ts';
import { baseProductionPerSecond, bulkPrice } from './economy.ts';
import { platinumForEarnings, prestigeMultiplier } from './prestige.ts';
import type { GameState } from './state.ts';

export type IntegrityProblem =
  | 'gains_partie'
  | 'depenses'
  | 'platine'
  | 'reventes'
  | 'amelioration'
  | 'contrat'
  | 'statistiques'
  | 'rythme';

/** a ≤ b, aux arrondis près. */
function atMost(a: number, b: number): boolean {
  return a <= b * (1 + INTEGRITY_RELATIVE_TOLERANCE) + INTEGRITY_ABSOLUTE_TOLERANCE;
}

/**
 * Mini-canards dépensés au minimum pendant la partie : défenses possédées (au prix le plus bas
 * qu'elles ont eu, voir INTEGRITY_LOWEST_BASE_PRICES) et améliorations achetées. Les contrats
 * payés ne sont pas comptés : cela ne rend la vérification que plus indulgente.
 */
export function spentThisRun(state: GameState): number {
  let spent = 0;
  for (const def of DEFENSES) {
    const lowest = Math.min(def.basePrice, INTEGRITY_LOWEST_BASE_PRICES[def.id] ?? def.basePrice);
    spent += bulkPrice({ ...def, basePrice: lowest }, 0, state.owned[def.id]);
  }
  for (const id of state.upgrades) spent += getUpgrade(id).price;
  return spent;
}

/**
 * Gains maximaux par seconde qu'une partie pourrait tenir, même en attrapant le canard
 * doré en continu et en cliquant très vite. Sert de plafond très large.
 */
export function maxPlausibleRate(state: GameState): number {
  const production = Math.max(baseProductionPerSecond(state), state.stats.bestProduction);
  const bestClickShare = Math.max(...CLICK_UPGRADES.map((u) => u.share));
  const clickValue = CLICK_BASE * prestigeMultiplier(state.platinum) + bestClickShare * production;
  return INTEGRITY_RATE_SAFETY * GOLDEN_DUCK.multiplier * (production + INTEGRITY_MAX_CLICKS_PER_SECOND * clickValue);
}

/** Liste les incohérences d'une partie, à vérifier au moment de la charger. */
export function findImpossibleValues(state: GameState, savedAt: number): IntegrityProblem[] {
  const problems: IntegrityProblem[] = [];

  // Les gains de la partie font partie des gains depuis toujours.
  if (!atMost(state.runEarnings, state.totalEarnings)) problems.push('gains_partie');

  // On ne peut pas avoir plus que ce qu'on a gagné, moins ce qu'on a dépensé.
  if (!atMost(state.money + spentThisRun(state), state.runEarnings)) problems.push('depenses');

  // Les canards de platine viennent uniquement des reventes (étalonnage compris).
  // Au-delà de 9 × 10¹⁵, les nombres sont arrondis : marge relative seulement, car en dessous
  // un seul canard de platine de trop reste une triche.
  const maxPlatinum = platinumForEarnings(state.totalEarnings) * CALIBRATION_FACTOR;
  if (state.platinum > maxPlatinum * (1 + INTEGRITY_RELATIVE_TOLERANCE)) problems.push('platine');
  // Les canards de platine de base ne dépassent jamais ceux que donnent les gains cumulés.
  if (state.platinumBase > platinumForEarnings(state.totalEarnings)) problems.push('platine');
  if (state.platinum > 0 && state.stats.prestiges === 0) problems.push('reventes');

  // Une amélioration de défense demande 15 exemplaires ; un niveau de clic demande le précédent.
  for (const id of state.upgrades) {
    const upgrade = getUpgrade(id);
    if (upgrade.kind === 'defense' && state.owned[upgrade.defense] < upgrade.required) problems.push('amelioration');
    if (upgrade.kind !== 'defense' && upgrade.level > 1) {
      const series: readonly UpgradeDef[] = upgrade.kind === 'click' ? CLICK_UPGRADES : GLOBAL_UPGRADES;
      const previous = series.find((u) => u.kind === upgrade.kind && u.level === upgrade.level - 1);
      if (previous && !state.upgrades.includes(previous.id)) problems.push('amelioration');
    }
  }

  // Un contrat demande les gains de la partie requis ; deux contrats demandent l'avantage.
  for (const active of state.contracts) {
    const def = CONTRACTS.find((c) => c.id === active.id);
    if (def && !atMost(def.requiredRunEarnings, state.runEarnings)) problems.push('contrat');
  }
  const secondContract = PERKS.find((p) => p.id === 'secondContract');
  if (state.contracts.length >= PERK_CONTRACT_SLOTS && secondContract && state.platinum < secondContract.platinum) {
    problems.push('contrat');
  }

  // Les gains au clic et hors ligne sont une partie des gains totaux.
  if (!atMost(state.stats.clickEarnings, state.totalEarnings) || !atMost(state.stats.offlineEarnings, state.totalEarnings)) {
    problems.push('statistiques');
  }

  // Des gains plus élevés que ce que la production permet sur toute la durée de jeu.
  const elapsed = Math.max((savedAt - state.stats.createdAt) / 1000, state.stats.playSeconds, 0) + INTEGRITY_TIME_MARGIN_SECONDS;
  if (!atMost(state.totalEarnings, maxPlausibleRate(state) * elapsed)) problems.push('rythme');

  return [...new Set(problems)];
}
