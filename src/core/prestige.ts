/**
 * Prestige : revendre l'entreprise contre des canards de platine (section 3 de CLAUDE.md).
 * Logique pure : l'heure n'intervient pas, le hasard non plus.
 */
import { PLATINUM_BONUS, PLATINUM_DIVISOR, PLATINUM_FACTOR, PRESTIGE_UNLOCK_EARNINGS } from '../data/balance.ts';
import { PERKS, PERK_LEGEND_MULTIPLIER, type PerkDef, type PerkId } from '../data/prestige.ts';
import { createEventState, emptyOwned, type GameState } from './state.ts';

/** Total de canards de platine pour des gains cumulés donnés : ⌊10 × √(gains / 1 milliard)⌋. */
export function platinumForEarnings(totalEarnings: number): number {
  if (!(totalEarnings > 0)) return 0;
  // Petite marge pour que 4 milliards donnent bien 20 malgré les arrondis des flottants.
  return Math.floor(PLATINUM_FACTOR * Math.sqrt(totalEarnings / PLATINUM_DIVISOR) + 1e-9);
}

/**
 * Canards de platine gagnés en revendant maintenant : la différence avec ceux déjà possédés.
 * `calibration` : voir GameState.calibration (1 en temps normal).
 */
export function platinumGain(totalEarnings: number, platinumOwned: number, calibration = 1): number {
  return Math.max(0, platinumForEarnings(totalEarnings) * calibration - platinumOwned);
}

/** Gains cumulés nécessaires pour atteindre un total de canards de platine. */
export function earningsForPlatinum(platinum: number): number {
  return PLATINUM_DIVISOR * (platinum / PLATINUM_FACTOR) ** 2;
}

/** Multiplicateur du prestige : +10 % par canard de platine. */
export function prestigeMultiplier(platinum: number): number {
  return 1 + PLATINUM_BONUS * platinum;
}

/** Le bouton de revente apparaît à partir de 1 milliard de gains cumulés. */
export function isPrestigeVisible(state: GameState): boolean {
  return state.totalEarnings >= PRESTIGE_UNLOCK_EARNINGS;
}

export function hasPerk(state: GameState, id: PerkId): boolean {
  const perk = PERKS.find((p) => p.id === id);
  return perk !== undefined && state.platinum >= perk.platinum;
}

/** Avantage à 20 Bn canards de platine : toute la production ×2. */
export function perkProductionMultiplier(state: GameState): number {
  return hasPerk(state, 'platinumLegend') ? PERK_LEGEND_MULTIPLIER : 1;
}

/** Prochain avantage permanent à débloquer, ou null. */
export function nextPerk(platinum: number): PerkDef | null {
  return PERKS.find((perk) => platinum < perk.platinum) ?? null;
}

export interface PrestigePreview {
  /** Canards de platine reçus en revendant maintenant. */
  gain: number;
  /** Total après la revente. */
  total: number;
  /** Bonus actuel et nouveau bonus, en multiplicateur (1,5 = +50 %). */
  currentMultiplier: number;
  newMultiplier: number;
  /** Avantages permanents débloqués par cette revente. */
  newPerks: PerkId[];
  /** Ce qui sera perdu. */
  lost: { money: number; defenses: number; upgrades: number; contracts: number };
  /** Gains cumulés à atteindre pour un canard de platine de plus. */
  nextPlatinumAt: number;
}

/** Ce que rapporterait et coûterait une revente maintenant, pour l'écran de confirmation. */
export function prestigePreview(state: GameState): PrestigePreview {
  const gain = platinumGain(state.totalEarnings, state.platinum, state.calibration);
  const total = state.platinum + gain;
  const defenses = Object.values(state.owned).reduce((sum, n) => sum + n, 0);
  return {
    gain,
    total,
    currentMultiplier: prestigeMultiplier(state.platinum),
    newMultiplier: prestigeMultiplier(total),
    newPerks: PERKS.filter((perk) => state.platinum < perk.platinum && total >= perk.platinum).map((perk) => perk.id),
    lost: { money: state.money, defenses, upgrades: state.upgrades.length, contracts: state.contracts.length },
    nextPlatinumAt: earningsForPlatinum(platinumForEarnings(state.totalEarnings) + 1),
  };
}

/** Vrai si une revente rapporterait au moins un canard de platine. */
export function canPrestige(state: GameState): boolean {
  return isPrestigeVisible(state) && platinumGain(state.totalEarnings, state.platinum, state.calibration) > 0;
}

/**
 * Revend l'entreprise. Remis à zéro : mini-canards, défenses, améliorations, contrats en
 * cours, gains de la partie et événements. Conservé : canards de platine, gains cumulés,
 * succès, statistiques, réglages, et le contrôle de l'URSSOUF (revendre ne l'efface pas). Retourne les canards de platine reçus (0 : rien n'a changé).
 */
export function sellCompany(state: GameState): number {
  if (!canPrestige(state)) return 0;
  const gain = platinumGain(state.totalEarnings, state.platinum, state.calibration);
  // Le nouveau total exact, plutôt qu'une addition qui s'arrondirait au-delà de 9 × 10¹⁵.
  state.platinum = Math.max(state.platinum, platinumForEarnings(state.totalEarnings) * state.calibration);
  state.money = 0;
  state.runEarnings = 0;
  state.owned = emptyOwned();
  state.upgrades = [];
  state.contracts = [];
  state.events = createEventState();
  state.stats.prestiges += 1;
  return gain;
}
