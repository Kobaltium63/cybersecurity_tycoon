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
  /** Pas de temps de la longue session (plusieurs heures avec reventes). */
  longPlayStepSeconds: 0.25,
  /**
   * Longue session : le joueur revend dès qu'il gagnerait au moins autant de canards de
   * platine qu'il en a déjà, et au moins ce nombre.
   */
  prestigeMinGain: 10,
} as const;

/** Tolérance acceptée entre la simulation et le rythme visé. */
export const SIMULATION_TOLERANCE = 0.15;

export type MilestoneId = Exclude<DefenseId, 'stagiaire'> | 'prestige';

/** Rythme visé avec tous les bonus (section 2 de CLAUDE.md), en secondes de jeu. Étape 7. */
export const SIMULATION_TARGETS: Readonly<Partial<Record<MilestoneId, number>>> = {
  antivirus: 60,
  pareFeu: 9 * 60,
  analysteSoc: 17 * 60,
  pentester: 34 * 60,
  honeypot: 58 * 60,
  iaDetection: 97 * 60,
  prestige: 120 * 60,
  datacenter: 165 * 60,
};

/**
 * Plafonds de production (étape 7) : pendant une longue session avec reventes, la meilleure
 * production atteinte (sans bonus temporaires) ne doit pas dépasser ces valeurs.
 * Clé : secondes de jeu depuis le tout début ; valeur : mini-canards par seconde.
 * Le plafond à 6 h est passé de 10 à 15 M/s quand les attaques sont devenues plus fréquentes
 * (une toutes les 1 min 30 à 3 min) en gardant 45 s de gain par attaque repoussée.
 */
export const PRODUCTION_CEILINGS: readonly (readonly [number, number])[] = [
  [3600, 20_000],
  [3 * 3600, 500_000],
  [6 * 3600, 15_000_000],
];

/** Objectif avec tous les bonus : premier prestige entre 1 h 30 et 2 h 30 de jeu. */
export const PRESTIGE_WINDOW: readonly [number, number] = [90 * 60, 150 * 60];
