/**
 * Production de base des défenses, lue dans les données du jeu : les tests restent justes
 * si l'équilibrage change.
 */
import { getDefense } from '../../src/data/defenses.ts';

export const STAGIAIRE = getDefense('stagiaire').baseProduction;
export const ANTIVIRUS = getDefense('antivirus').baseProduction;
export const PARE_FEU = getDefense('pareFeu').baseProduction;

/** 10 Antivirus, avec le bonus de quantité ×2. */
export const TEN_ANTIVIRUS = 10 * ANTIVIRUS * 2;
/** 10 Pare-feu, avec le bonus de quantité ×2. */
export const TEN_FIREWALLS = 10 * PARE_FEU * 2;
