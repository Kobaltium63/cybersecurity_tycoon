/**
 * Migrations de sauvegarde. Pour passer du format N au format N + 1, ajouter une
 * fonction dans MIGRATIONS à la clé N. Les données sont vérifiées après migration.
 */
import { SAVE_VERSION } from './schema.ts';

type RawSave = Record<string, unknown>;

const MIGRATIONS: Readonly<Record<number, (data: RawSave) => RawSave>> = {
  // Exemple pour l'étape 2 :
  // 1: (data) => ({ ...data, version: 2, upgrades: [] }),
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
