/**
 * Codes bonus de l'adresse du jeu : ajouter « ?code=CANARDS-GRATUITS » à l'adresse.
 * Un code reconnu déclenche son versement exceptionnel au chargement de la partie ;
 * un code inconnu ne change rien.
 */
import { exceptionalPayment } from '../core/events.ts';
import type { GameState } from '../core/state.ts';

/** Nom du paramètre d'adresse : ?code=… */
export const BONUS_CODE_PARAM = 'code';

/** Codes reconnus (majuscules ou minuscules) et leur versement. */
export const BONUS_CODES: ReadonlyMap<string, (state: GameState) => void> = new Map([['CANARDS-GRATUITS', exceptionalPayment]]);

/** Code bonus reconnu dans l'adresse, ou null. */
export function bonusCodeFromAddress(search: string): string | null {
  const code = new URLSearchParams(search).get(BONUS_CODE_PARAM)?.trim().toUpperCase();
  return code !== undefined && BONUS_CODES.has(code) ? code : null;
}

/** Applique le code bonus de l'adresse, s'il y en a un. Renvoie vrai si un code a été appliqué. */
export function applyBonusCode(state: GameState, search: string): boolean {
  const code = bonusCodeFromAddress(search);
  const payment = code === null ? undefined : BONUS_CODES.get(code);
  if (!payment) return false;
  payment(state);
  return true;
}
