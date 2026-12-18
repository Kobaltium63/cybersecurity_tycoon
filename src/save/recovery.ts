/**
 * Reprise d'une partie refusée par une version précédente du jeu.
 *
 * Quand une sauvegarde est refusée au chargement, le jeu en garde une copie (voir
 * BROKEN_SAVE_KEY) puis démarre une nouvelle partie. Si une mise à jour corrige la cause du
 * refus, cette copie se charge à nouveau : on la reprend alors, à condition qu'elle soit plus
 * avancée que la partie actuelle. Une copie modifiée à la main reste refusée.
 */
import type { GameState } from '../core/state.ts';
import { decodeSave, type LoadResult } from './serialize.ts';

export type RecoveredSave = Extract<LoadResult, { ok: true }>;

/**
 * Copie de secours à reprendre, ou null. `current` est la partie chargée normalement (null si
 * aucune partie n'a pu être chargée). Ne modifie rien : c'est à l'appelant de remplacer la partie.
 */
export function findRecoverableSave(kept: string | null, current: GameState | null, now: number): RecoveredSave | null {
  if (kept === null) return null;
  const loaded = decodeSave(kept, now);
  if (!loaded.ok) return null;
  if (current !== null && loaded.state.totalEarnings <= current.totalEarnings) return null;
  return loaded;
}
