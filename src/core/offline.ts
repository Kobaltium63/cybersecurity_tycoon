/**
 * Gains pendant une absence (section 3 de CLAUDE.md, « Gains hors ligne »).
 *
 * - Jeu fermé : 50 % de la production, au plus 8 heures (12 avec l'avantage de prestige),
 *   à partir d'une minute d'absence.
 * - Onglet caché : 100 % pendant au plus 5 minutes, puis la règle hors ligne pour le reste.
 * - Horloge qui a reculé : aucun gain, le jeu continue normalement.
 *
 * La production prise en compte est celle du moment du départ, sans bonus temporaires.
 */
import { HIDDEN_FULL_RATE_SECONDS, OFFLINE_MAX_SECONDS, OFFLINE_MIN_SECONDS, OFFLINE_RATE } from '../data/offline.ts';
import { PERK_OFFLINE_MAX_SECONDS, PERK_OFFLINE_RATE } from '../data/prestige.ts';
import { baseProductionPerSecond } from './economy.ts';
import { earn } from './game.ts';
import { hasPerk } from './prestige.ts';
import type { GameState } from './state.ts';

/** Durée maximale comptée hors ligne : 8 heures, 12 avec l'avantage de prestige. */
/** Part de la production gagnée hors ligne : 50 %, ou 100 % avec l'avantage à 100 000. */
export function offlineRate(state: GameState): number {
  return hasPerk(state, 'offlineFull') ? PERK_OFFLINE_RATE : OFFLINE_RATE;
}

export function offlineMaxSeconds(state: GameState): number {
  return hasPerk(state, 'offline12h') ? PERK_OFFLINE_MAX_SECONDS : OFFLINE_MAX_SECONDS;
}

export type AbsenceKind = 'closed' | 'hidden';

export interface AbsenceReport {
  /** Durée de l'absence en secondes (négative si l'horloge a reculé). */
  elapsedSeconds: number;
  /** Vrai si l'horloge de l'appareil a reculé : aucun gain. */
  clockWentBack: boolean;
  /** Secondes comptées à 100 % (onglet caché). */
  fullRateSeconds: number;
  /** Secondes comptées à 50 % (règle hors ligne), après le plafond de 8 heures. */
  offlineSeconds: number;
  /** Secondes ignorées au-delà du plafond. */
  ignoredSeconds: number;
  fullRateGain: number;
  offlineGain: number;
}

/** Calcule les gains d'une absence sans modifier l'état. */
export function computeAbsence(state: GameState, leftAt: number, now: number, kind: AbsenceKind): AbsenceReport {
  const elapsedSeconds = (now - leftAt) / 1000;
  const report: AbsenceReport = {
    elapsedSeconds,
    clockWentBack: false,
    fullRateSeconds: 0,
    offlineSeconds: 0,
    ignoredSeconds: 0,
    fullRateGain: 0,
    offlineGain: 0,
  };
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) {
    report.clockWentBack = true;
    return report;
  }
  const production = baseProductionPerSecond(state);
  let remaining = elapsedSeconds;

  if (kind === 'hidden') {
    report.fullRateSeconds = Math.min(remaining, HIDDEN_FULL_RATE_SECONDS);
    remaining -= report.fullRateSeconds;
  } else if (remaining < OFFLINE_MIN_SECONDS) {
    // Absence trop courte : rien à compter.
    return report;
  }

  report.offlineSeconds = Math.min(remaining, offlineMaxSeconds(state));
  report.ignoredSeconds = remaining - report.offlineSeconds;
  report.fullRateGain = production * report.fullRateSeconds;
  report.offlineGain = production * offlineRate(state) * report.offlineSeconds;
  return report;
}

/** Applique les gains d'une absence et met à jour les statistiques. */
export function applyAbsence(state: GameState, leftAt: number, now: number, kind: AbsenceKind): AbsenceReport {
  const report = computeAbsence(state, leftAt, now, kind);
  earn(state, report.fullRateGain);
  earn(state, report.offlineGain);
  if (report.offlineGain > 0) {
    state.stats.offlineEarnings += report.offlineGain;
    state.stats.offlineReturns += 1;
  }
  return report;
}
