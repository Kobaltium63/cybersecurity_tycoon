import type { DefenseId } from './defenses.ts';

/** Profil de joueur de la simulation (section 2 de CLAUDE.md, « Rythme visé »). */
export const SIMULATION_PLAYER = {
  /** Clics par seconde pendant la phase active. */
  activeClicksPerSecond: 3,
  /** Durée de la phase active, en secondes. */
  activeDurationSeconds: 30 * 60,
  /** Clics par seconde ensuite (un clic toutes les 2 secondes). */
  idleClicksPerSecond: 0.5,
  /** Pas de temps de la simulation, en secondes. */
  stepSeconds: 0.1,
  /** Durée maximale simulée, en secondes. */
  maxDurationSeconds: 6 * 3600,
  /**
   * Le joueur regarde aussi l'achat groupé jusqu'au prochain bonus de quantité
   * quand il manque au plus ce nombre d'exemplaires.
   */
  thresholdLookahead: 3,
} as const;

/** Tolérance acceptée entre la simulation et le rythme visé. */
export const SIMULATION_TOLERANCE = 0.15;

export type MilestoneId = Exclude<DefenseId, 'stagiaire'> | 'prestige';

/** Rythme visé avec tous les bonus (section 2 de CLAUDE.md), en secondes de jeu. */
export const SIMULATION_TARGETS: Readonly<Partial<Record<MilestoneId, number>>> = {
  antivirus: 60,
  pareFeu: 6 * 60,
  analysteSoc: 14 * 60,
  pentester: 28 * 60,
  honeypot: 52 * 60,
  iaDetection: 75 * 60,
  prestige: 95 * 60,
  datacenter: 127 * 60,
};

/** Objectif avec tous les bonus : premier prestige entre 1 h 30 et 2 h 30 de jeu. */
export const PRESTIGE_WINDOW: readonly [number, number] = [90 * 60, 150 * 60];
