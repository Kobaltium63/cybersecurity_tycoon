/**
 * Format de la sauvegarde. Chaque changement de format incrémente SAVE_VERSION et
 * ajoute une migration dans migrations.ts, pour ne jamais casser la partie d'un joueur.
 */
import type { BuyMode, ThemeId } from '../core/state.ts';

export const SAVE_VERSION = 9;
/**
 * Dernière version enregistrée en clair (avant l'étape 5). Une sauvegarde en clair d'une
 * version plus récente a forcément été modifiée à la main.
 */
export const LAST_UNPROTECTED_VERSION = 4;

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

/** Version 3 (étape 3) : contrat en cours, option « plus de temps », statistiques d'événements. */
export interface SaveDataV3 extends Omit<SaveDataV2, 'version' | 'stats' | 'settings'> {
  version: 3;
  contract: { id: string; startedAt: number } | null;
  stats: SaveDataV2['stats'] & {
    goldenDucks: number;
    attacksWon: number;
    attacksLost: number;
    contractsCompleted: number;
  };
  settings: SaveDataV2['settings'] & { moreTime: boolean };
}

/**
 * Version 4 (étape 4) : plusieurs contrats possibles (avantage de prestige), achat
 * automatique par défense, nombre de reventes.
 */
export interface SaveDataV4 extends Omit<SaveDataV3, 'version' | 'contract' | 'stats' | 'settings'> {
  version: 4;
  contracts: { id: string; startedAt: number }[];
  stats: SaveDataV3['stats'] & { prestiges: number };
  settings: SaveDataV3['settings'] & { autoBuy: string[] };
}

/**
 * Version 5 (étape 5) : mêmes données, mais la sauvegarde est brouillée et porte une
 * empreinte de contrôle (voir protection.ts).
 */
export interface SaveDataV5 extends Omit<SaveDataV4, 'version'> {
  version: 5;
}

/** Version 6 (étape 6) : réglage des sons. */
export interface SaveDataV6 extends Omit<SaveDataV5, 'version' | 'settings'> {
  version: 6;
  settings: SaveDataV5['settings'] & { sound: boolean };
}

/** Version 7 : choix du thème (Cybersecurity Tycoon ou la parodie Pipeau Tycoon). */
export interface SaveDataV7 extends Omit<SaveDataV6, 'version' | 'settings'> {
  version: 7;
  settings: SaveDataV6['settings'] & { theme: ThemeId };
}

/**
 * Version 8 : canards de platine « de base » déjà encaissés (sans l'étalonnage), pour qu'une
 * partie revendue avec ?canards puisse encore être revendue sans.
 */
export interface SaveDataV8 extends Omit<SaveDataV7, 'version'> {
  version: 8;
  platinumBase: number;
}

/**
 * Version 9 : contrôle de l'URSSOUF (secondes avant le prochain, secondes de malus
 * restantes), pour qu'un rechargement de la page ne l'efface pas.
 */
export interface SaveDataV9 extends Omit<SaveDataV8, 'version'> {
  version: 9;
  urssaf: { nextIn: number; penaltyLeft: number };
}

export type SaveData = SaveDataV9;
