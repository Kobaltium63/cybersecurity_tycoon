/**
 * Code d'export : un texte à copier-coller pour transférer sa partie.
 * Depuis l'étape 5, c'est la sauvegarde protégée (« CTY2- », voir protection.ts).
 * Les anciens codes « CTY1- » (JSON en base64, en clair) se chargent toujours.
 */
import type { GameState } from '../core/state.ts';
import { PROTECTED_PREFIX } from './protection.ts';
import { decodeSave, encodeSave, parseLegacySave, type LoadResult } from './serialize.ts';

export const EXPORT_PREFIX = PROTECTED_PREFIX;
/** Codes d'export des étapes 1 à 4. */
export const LEGACY_EXPORT_PREFIX = 'CTY1-';
/** Un code plus long que ça n'est pas une sauvegarde du jeu. */
export const MAX_EXPORT_LENGTH = 20_000;

function fromBase64(code: string): string | null {
  try {
    const binary = atob(code);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function exportGame(state: GameState, now: number, random: () => number = Math.random): string {
  return encodeSave(state, now, random);
}

export type ImportResult = LoadResult | { ok: false; error: 'vide' | 'trop_long' };

/** Lit un code d'export. Ne modifie rien : c'est à l'appelant de remplacer la partie si tout va bien. */
export function importGame(code: string, now: number): ImportResult {
  const cleaned = code.replace(/\s+/g, '');
  if (cleaned.length === 0) return { ok: false, error: 'vide' };
  if (cleaned.length > MAX_EXPORT_LENGTH) return { ok: false, error: 'trop_long' };
  if (cleaned.startsWith(EXPORT_PREFIX)) return decodeSave(cleaned, now);
  if (!cleaned.startsWith(LEGACY_EXPORT_PREFIX)) return { ok: false, error: 'format' };
  const json = fromBase64(cleaned.slice(LEGACY_EXPORT_PREFIX.length));
  if (json === null) return { ok: false, error: 'format' };
  return parseLegacySave(json, now);
}
