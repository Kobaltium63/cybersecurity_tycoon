/**
 * Fin du jeu : quand les gains cumulés atteignent 10¹⁰⁰ (section 3 de CLAUDE.md), tous les
 * mini-canards de l'univers ont été créés. Logique pure : l'heure est passée en paramètre.
 */
import { UNIVERSE_EARNINGS } from '../data/balance.ts';
import { createInitialState, type GameState } from './state.ts';

/** Vrai quand le joueur a créé tous les mini-canards possibles de l'univers. */
export function isUniverseComplete(state: GameState): boolean {
  return state.totalEarnings >= UNIVERSE_EARNINGS;
}

/** Ce que la page de fin raconte, relevé avant la remise à zéro. */
export interface EndingSummary {
  totalEarnings: number;
  playSeconds: number;
  clicks: number;
  prestiges: number;
  platinum: number;
}

export function endingSummary(state: GameState): EndingSummary {
  return {
    totalEarnings: state.totalEarnings,
    playSeconds: state.stats.playSeconds,
    clicks: state.stats.clicks,
    prestiges: state.stats.prestiges,
    platinum: state.platinum,
  };
}

/**
 * Nouvelle partie, entièrement remise à zéro : mini-canards, défenses, améliorations,
 * contrats, canards de platine, succès et statistiques. Seuls les réglages (thème, sons,
 * effets, « plus de temps »…) sont gardés. Sert à la fin du jeu et à « Tout recommencer ».
 */
export function restartGame(state: GameState, now: number): GameState {
  const fresh = createInitialState(now);
  fresh.settings = { ...state.settings, autoBuy: [...state.settings.autoBuy] };
  fresh.calibration = state.calibration;
  return fresh;
}
