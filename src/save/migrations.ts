/**
 * Migrations de sauvegarde. Pour passer du format N au format N + 1, ajouter une
 * fonction dans MIGRATIONS à la clé N. Les données sont vérifiées après migration.
 */
import { platinumForEarnings } from '../core/prestige.ts';
import { SAVE_VERSION } from './schema.ts';

type RawSave = Record<string, unknown>;

function asRecord(value: unknown): RawSave {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as RawSave) : {};
}

const MIGRATIONS: Readonly<Record<number, (data: RawSave) => RawSave>> = {
  // Étape 2 : ajout des améliorations, des succès et des nouvelles statistiques.
  1: (data) => {
    const stats = asRecord(data['stats']);
    const owned = asRecord(data['owned']);
    // Exemplaires déjà achetés : on les compte comme achats pour les statistiques.
    const defensesBought = Object.values(owned).reduce<number>(
      (sum, n) => sum + (typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : 0),
      0,
    );
    return {
      ...data,
      version: 2,
      upgrades: [],
      achievements: [],
      stats: {
        ...stats,
        playSeconds: 0,
        offlineEarnings: 0,
        offlineReturns: 0,
        defensesBought,
        upgradesBought: 0,
        exports: 0,
        bestProduction: 0,
      },
    };
  },
  // Étape 3 : contrats, option « plus de temps » et statistiques d'événements.
  2: (data) => ({
    ...data,
    version: 3,
    contract: null,
    stats: { ...asRecord(data['stats']), goldenDucks: 0, attacksWon: 0, attacksLost: 0, contractsCompleted: 0 },
    settings: { ...asRecord(data['settings']), moreTime: false },
  }),
  // Étape 4 : le contrat unique devient une liste, achat automatique et nombre de reventes.
  3: (data) => {
    const { contract, ...rest } = data;
    return {
      ...rest,
      version: 4,
      contracts: contract === null || contract === undefined ? [] : [contract],
      stats: { ...asRecord(data['stats']), prestiges: 0 },
      settings: { ...asRecord(data['settings']), autoBuy: [] },
    };
  },
  // Étape 5 : les données ne changent pas, seul l'enregistrement est protégé.
  4: (data) => ({ ...data, version: 5 }),
  // Étape 6 : réglage des sons, activés par défaut (ils attendent toujours une première action).
  5: (data) => ({ ...data, version: 6, settings: { ...asRecord(data['settings']), sound: true } }),
  // Choix du thème : les parties existantes gardent le thème d'origine.
  6: (data) => ({ ...data, version: 7, settings: { ...asRecord(data['settings']), theme: 'cyber' } }),
  // Canards de platine « de base » : ceux d'une revente sans étalonnage, c'est-à-dire tous ceux
  // possédés. Avec ?canards (×10), on en possède plus que les gains n'en donnent : la base est
  // alors celle des gains actuels, et la prochaine revente rapporte ce qui est gagné ensuite.
  7: (data) => {
    const platinum = data['platinum'];
    const totalEarnings = data['totalEarnings'];
    const earned = typeof totalEarnings === 'number' ? platinumForEarnings(totalEarnings) : 0;
    return { ...data, version: 8, platinumBase: typeof platinum === 'number' ? Math.min(platinum, earned) : platinum };
  },
  // Contrôle de l'URSSOUF : aucun malus en cours, le premier contrôle sera programmé en jeu.
  8: (data) => ({ ...data, version: 9, urssaf: { nextIn: -1, penaltyLeft: 0 } }),
};

export type MigrationResult =
  | { ok: true; data: RawSave }
  | { ok: false; error: 'version_inconnue' | 'version_future' };

export function migrate(data: RawSave): MigrationResult {
  let current = data;
  let version = current['version'];
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { ok: false, error: 'version_inconnue' };
  }
  if (version > SAVE_VERSION) return { ok: false, error: 'version_future' };
  while (version < SAVE_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) return { ok: false, error: 'version_inconnue' };
    current = step(current);
    version = current['version'];
    if (typeof version !== 'number') return { ok: false, error: 'version_inconnue' };
  }
  return { ok: true, data: current };
}
