/** Gains hors ligne (section 3 de CLAUDE.md). */

/** Part de la production normale gagnée hors ligne. */
export const OFFLINE_RATE = 0.5;
/** Absence minimale pour gagner quelque chose, en secondes. */
export const OFFLINE_MIN_SECONDS = 60;
/** Durée maximale prise en compte hors ligne, en secondes (8 heures). */
export const OFFLINE_MAX_SECONDS = 8 * 3600;
/** Un onglet caché produit à 100 % pendant au plus cette durée, en secondes. */
export const HIDDEN_FULL_RATE_SECONDS = 5 * 60;
