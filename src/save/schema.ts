/**
 * Format de la sauvegarde. Chaque changement de format incrémente SAVE_VERSION et
 * ajoute une migration dans migrations.ts, pour ne jamais casser la partie d'un joueur.
 */
import type { BuyMode } from '../core/state.ts';

export const SAVE_VERSION = 2;

/** Sauvegarde au format de la version 1 (étape 1). */
export interface SaveDataV1 {
  version: 1;
  /** Date de la sauvegarde (ms depuis 1970). */
  savedAt: number;
  money: number;
  runEarnings: number;
  totalEarnings: number;
  platinum: number;
  owned: Record<string, number>;
  stats: { clicks: number; clickEarnings: number; createdAt: number };
  settings: { reduceEffects: boolean; buyMode: BuyMode };
}

/** Version 2 (étape 2) : améliorations, succès et statistiques détaillées. */
export interface SaveDataV2 extends Omit<SaveDataV1, 'version' | 'stats'> {
  version: 2;
  upgrades: string[];
  achievements: string[];
  stats: {
    clicks: number;
    clickEarnings: number;
    createdAt: number;
    playSeconds: number;
    offlineEarnings: number;
    offlineReturns: number;
    defensesBought: number;
    upgradesBought: number;
    exports: number;
    bestProduction: number;
  };
}

export type SaveData = SaveDataV2;
