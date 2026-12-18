/**
 * Patch « canards » : ajouter « canards » à l'adresse du jeu multiplie par 10 toutes les
 * productions et les canards de platine reçus à la revente (chiffre dans data/balance.ts).
 * Exemples : …/cybersecurity_tycoon/?canards ou …/?relance-boulangerie&canards.
 * Le singulier « canard » marche aussi. Sans ce paramètre, rien ne change.
 * Le bonus n'est pas sauvegardé : il dure tant que l'adresse le demande. Les canards de
 * platine reçus pendant ce temps restent acquis.
 */
import { ADDRESS_BOOST_MULTIPLIER } from '../data/balance.ts';

/** Paramètres d'adresse qui activent le patch : ?canards (ou ?canard). */
export const ADDRESS_BOOST_PARAMS: readonly string[] = ['canards', 'canard'];

/** Multiplicateur demandé par l'adresse : ×10 avec ?canards (avec ou sans valeur), sinon 1. */
export function boostFromAddress(search: string): number {
  const params = new URLSearchParams(search);
  return ADDRESS_BOOST_PARAMS.some((name) => params.has(name)) ? ADDRESS_BOOST_MULTIPLIER : 1;
}
