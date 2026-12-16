/**
 * Format de la sauvegarde. Chaque changement de format incrémente SAVE_VERSION et
 * ajoute une migration dans migrations.ts, pour ne jamais casser la partie d'un joueur.
 */
import type { BuyMode } from '../core/state.ts';

export const SAVE_VERSION = 1;

/** Sauvegarde au format de la version 1. */
export interface SaveDataV1 {
  version: 1;
  /** Date de la sauvegarde (ms depuis 1970). Servira aux gains hors ligne. */
  savedAt: number;
  money: number;
  runEarnings: number;
  totalEarnings: number;
  platinum: number;
  owned: Record<string, number>;
  stats: { clicks: number; clickEarnings: number; createdAt: number };
  settings: { reduceEffects: boolean; buyMode: BuyMode };
}

export type SaveData = SaveDataV1;
