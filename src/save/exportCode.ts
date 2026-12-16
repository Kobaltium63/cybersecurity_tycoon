/**
 * Code d'export : un texte à copier-coller pour transférer sa partie.
 * Format : « CTY1- » suivi du JSON de la sauvegarde encodé en base64 (UTF-8).
 */
import type { GameState } from '../core/state.ts';
import { parseSave, stringifySave, type LoadResult } from './serialize.ts';

export const EXPORT_PREFIX = 'CTY1-';
/** Un code plus long que ça n'est pas une sauvegarde du jeu. */
export const MAX_EXPORT_LENGTH = 20_000;

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(code: string): string | null {
  try {
    const binary = atob(code);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function exportGame(state: GameState, now: number): string {
  return EXPORT_PREFIX + toBase64(stringifySave(state, now));
}

export type ImportResult = LoadResult | { ok: false; error: 'vide' | 'trop_long' };

/** Lit un code d'export. Ne modifie rien : c'est à l'appelant de remplacer la partie si tout va bien. */
export function importGame(code: string, now: number): ImportResult {
  const cleaned = code.replace(/\s+/g, '');
  if (cleaned.length === 0) return { ok: false, error: 'vide' };
  if (cleaned.length > MAX_EXPORT_LENGTH) return { ok: false, error: 'trop_long' };
  if (!cleaned.startsWith(EXPORT_PREFIX)) return { ok: false, error: 'format' };
  const json = fromBase64(cleaned.slice(EXPORT_PREFIX.length));
  if (json === null) return { ok: false, error: 'format' };
  return parseSave(json, now);
}
