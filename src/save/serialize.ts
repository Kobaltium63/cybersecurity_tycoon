/**
 * Passage de l'état du jeu à la sauvegarde, et vérification complète des données lues.
 * Les données d'une sauvegarde ne sont jamais insérées comme HTML : elles ne contiennent
 * que des nombres, des booléens et des valeurs d'une liste fermée.
 */
import { BUY_MODES, createInitialState, type BuyMode, type GameState } from '../core/state.ts';
import { MAX_OWNED } from '../data/balance.ts';
import { DEFENSE_IDS } from '../data/defenses.ts';
import { migrate } from './migrations.ts';
import { SAVE_VERSION, type SaveData } from './schema.ts';

/** Plus grand montant accepté : au-delà, la sauvegarde est considérée comme invalide. */
const MAX_AMOUNT = 1e300;

export type LoadError = 'format' | 'version_inconnue' | 'version_future' | 'donnees';
export type LoadResult = { ok: true; state: GameState; savedAt: number } | { ok: false; error: LoadError };

export function toSaveData(state: GameState, now: number): SaveData {
  const owned: Record<string, number> = {};
  for (const id of DEFENSE_IDS) owned[id] = state.owned[id];
  return {
    version: SAVE_VERSION,
    savedAt: now,
    money: state.money,
    runEarnings: state.runEarnings,
    totalEarnings: state.totalEarnings,
    platinum: state.platinum,
    owned,
    stats: { ...state.stats },
    settings: { ...state.settings },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= MAX_AMOUNT;
}

function isCount(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;
}

/** Vérifie une sauvegarde (déjà migrée au format actuel) et construit l'état du jeu. */
export function fromSaveData(raw: unknown, now: number): LoadResult {
  if (!isRecord(raw)) return { ok: false, error: 'format' };
  const migrated = migrate(raw);
  if (!migrated.ok) return { ok: false, error: migrated.error };
  const data = migrated.data;

  const { money, runEarnings, totalEarnings, platinum, savedAt, owned, stats, settings } = data;
  if (!isAmount(money) || !isAmount(runEarnings) || !isAmount(totalEarnings)) return { ok: false, error: 'donnees' };
  if (!isCount(platinum, Number.MAX_SAFE_INTEGER)) return { ok: false, error: 'donnees' };
  if (!isAmount(savedAt)) return { ok: false, error: 'donnees' };
  if (!isRecord(owned) || !isRecord(stats) || !isRecord(settings)) return { ok: false, error: 'donnees' };

  const state = createInitialState(now);
  state.money = money;
  state.runEarnings = runEarnings;
  state.totalEarnings = Math.max(totalEarnings, runEarnings);
  state.platinum = platinum;

  for (const id of DEFENSE_IDS) {
    const count = owned[id] ?? 0;
    if (!isCount(count, MAX_OWNED)) return { ok: false, error: 'donnees' };
    state.owned[id] = count;
  }

  const { clicks, clickEarnings, createdAt } = stats;
  if (!isCount(clicks, Number.MAX_SAFE_INTEGER) || !isAmount(clickEarnings) || !isAmount(createdAt)) {
    return { ok: false, error: 'donnees' };
  }
  state.stats = { clicks, clickEarnings, createdAt };

  const { reduceEffects, buyMode } = settings;
  if (typeof reduceEffects !== 'boolean') return { ok: false, error: 'donnees' };
  if (typeof buyMode !== 'string' || !BUY_MODES.includes(buyMode as BuyMode)) return { ok: false, error: 'donnees' };
  state.settings = { reduceEffects, buyMode: buyMode as BuyMode };

  return { ok: true, state, savedAt };
}

/** Lit une sauvegarde au format JSON. */
export function parseSave(json: string, now: number): LoadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: 'format' };
  }
  return fromSaveData(raw, now);
}

export function stringifySave(state: GameState, now: number): string {
  return JSON.stringify(toSaveData(state, now));
}
