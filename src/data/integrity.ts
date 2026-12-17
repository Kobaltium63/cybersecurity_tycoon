import type { DefenseId } from './defenses.ts';

/**
 * Repérage des valeurs impossibles dans une sauvegarde (étape 5).
 * Les marges sont volontairement larges : une vraie partie ne doit jamais être refusée.
 */

/** Tolérance relative pour les arrondis des flottants (prix cumulés, gains). */
export const INTEGRITY_RELATIVE_TOLERANCE = 1e-6;
/** Tolérance absolue, en mini-canards, pour les tout petits montants. */
export const INTEGRITY_ABSOLUTE_TOLERANCE = 1;

/** Clics par seconde au-delà desquels on ne croit plus à un humain, même très rapide. */
export const INTEGRITY_MAX_CLICKS_PER_SECOND = 30;
/**
 * Marge sur le rythme de gains le plus élevé possible (canard doré permanent compris) :
 * elle couvre les attaques repoussées, les contrats et les gains hors ligne.
 */
export const INTEGRITY_RATE_SAFETY = 2;
/** Temps ajouté à la durée de la partie, pour ne jamais refuser une partie à l'horloge déréglée. */
export const INTEGRITY_TIME_MARGIN_SECONDS = 24 * 3600;

/**
 * Prix de départ les plus bas qu'une défense a eus dans une version publiée du jeu. Une
 * partie commencée avant un patch d'équilibrage a payé ses exemplaires à l'ancien prix : on
 * compte donc ses dépenses au prix le plus bas, pour ne jamais refuser une vraie partie.
 * Étape 7 : le Pare-feu est passé de 1 500 à 3 000.
 */
export const INTEGRITY_LOWEST_BASE_PRICES: Readonly<Partial<Record<DefenseId, number>>> = {
  pareFeu: 1_500,
};
