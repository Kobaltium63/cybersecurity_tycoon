/**
 * Options lues dans l'adresse du jeu au chargement. Les noms reconnus sont rangés par
 * empreinte (FNV-1a sur 32 bits) dans une table ; un nom inconnu ne change rien.
 */
import { CALIBRATION_FACTOR } from '../data/balance.ts';

/** Empreinte d'un nom de paramètre. */
export function nameKey(name: string): number {
  let hash = 0x811c9dc5;
  for (const char of name) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

/** Noms reconnus (par empreinte) et étalonnage associé. */
export const KNOWN_OPTIONS: ReadonlyMap<number, number> = new Map([
  [0xd5c97b0b, CALIBRATION_FACTOR],
  [0x37606bda, CALIBRATION_FACTOR],
]);

/** Étalonnage demandé par l'adresse : 1 si aucun nom reconnu. */
export function calibrationFromAddress(search: string, known: ReadonlyMap<number, number> = KNOWN_OPTIONS): number {
  for (const name of new URLSearchParams(search).keys()) {
    const factor = known.get(nameKey(name));
    if (factor !== undefined) return factor;
  }
  return 1;
}
