/** Chiffres d'équilibrage généraux (section 2 de CLAUDE.md). */

/** Chaque exemplaire coûte 15 % de plus que le précédent. */
export const PRICE_GROWTH = 1.15;

/** Une défense apparaît quand les gains de la partie atteignent 50 % de son prix de départ. */
export const VISIBILITY_RATIO = 0.5;

/** Paliers fixes du bonus de quantité. */
export const QUANTITY_THRESHOLDS: readonly number[] = [10, 25, 50, 100];
/** Après le dernier palier fixe, un palier tous les 50 exemplaires (150, 200…). */
export const QUANTITY_STEP_AFTER = 50;
/** Chaque palier multiplie la production de la défense. */
export const QUANTITY_MULTIPLIER = 2;

/** Valeur de base d'un clic, avant bonus de prestige. */
export const CLICK_BASE = 1;
/** Part de la production par seconde ajoutée à chaque clic. */
export const CLICK_PRODUCTION_SHARE = 0.01;

/** Canards de platine : partie entière de FACTOR × √(gains cumulés / DIVISOR). */
export const PLATINUM_FACTOR = 10;
export const PLATINUM_DIVISOR = 1_000_000_000;
/** Le prestige devient possible à partir de ce montant de gains cumulés. */
export const PRESTIGE_UNLOCK_EARNINGS = 1_000_000_000;
/** Chaque canard de platine donne +5 % de production et de clic (+10 % avant l'étape 7). */
export const PLATINUM_BONUS = 0.05;

/**
 * Garde-fou : durée maximale prise en compte en une fois par la boucle de jeu. Les absences
 * plus longues passent par les règles hors ligne (core/offline.ts).
 */
export const MAX_LIVE_STEP_SECONDS = 5 * 60;

/**
 * Patch « canards » : avec ?canards dans l'adresse du jeu, toutes les productions et les
 * canards de platine reçus à la revente sont multipliés par ce nombre. Le bonus n'est pas
 * sauvegardé : il dure tant que l'adresse le demande (les canards de platine reçus restent).
 */
export const ADDRESS_BOOST_MULTIPLIER = 10;

/** Sauvegarde automatique toutes les 10 secondes. */
export const AUTOSAVE_INTERVAL_MS = 10_000;

/** Nombre maximal d'exemplaires d'une défense accepté dans une sauvegarde. */
export const MAX_OWNED = 100_000;
