/**
 * Passage de l'état du jeu à la sauvegarde, et vérification complète des données lues.
 * Les données d'une sauvegarde ne sont jamais insérées comme HTML : elles ne contiennent
 * que des nombres, des booléens et des valeurs d'une liste fermée.
 */
import { BUY_MODES, THEMES, createInitialState, type BuyMode, type GameState, type ThemeId } from '../core/state.ts';
import { MAX_OWNED } from '../data/balance.ts';
import { isAchievementId } from '../data/achievements.ts';
import { isContractId } from '../data/contracts.ts';
import { DEFENSE_IDS, type DefenseId } from '../data/defenses.ts';
import { URSSAF } from '../data/events.ts';
import { PERK_CONTRACT_SLOTS } from '../data/prestige.ts';
import { isUpgradeId, type UpgradeId } from '../data/upgrades.ts';
import { findImpossibleValues } from '../core/integrity.ts';
import { migrate } from './migrations.ts';
import { PROTECTED_PREFIX, protect, unprotect } from './protection.ts';
import { LAST_UNPROTECTED_VERSION, SAVE_VERSION, type SaveData } from './schema.ts';

/** Plus grand montant accepté : au-delà, la sauvegarde est considérée comme invalide. */
const MAX_AMOUNT = 1e300;

/**
 * Raisons d'un refus : texte illisible, version inconnue ou future, données mal formées,
 * sauvegarde modifiée à la main (empreinte fausse) ou valeurs impossibles.
 */
export type LoadError = 'format' | 'version_inconnue' | 'version_future' | 'donnees' | 'modifiee' | 'incoherente';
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
    platinumBase: state.platinumBase,
    owned,
    upgrades: [...state.upgrades],
    achievements: [...state.achievements],
    stats: { ...state.stats },
    settings: { ...state.settings, autoBuy: [...state.settings.autoBuy] },
    contracts: state.contracts.map((c) => ({ ...c })),
    urssaf: { ...state.urssaf },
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

/**
 * Nombre entier de canards de platine. Il dépasse Number.MAX_SAFE_INTEGER (9 × 10¹⁵) vers
 * 10 à 12 heures de jeu : au-delà, un nombre JavaScript reste entier, simplement arrondi.
 * Le plafond est donc celui des montants, pas celui des entiers « sûrs ».
 */
function isPlatinum(value: unknown): value is number {
  return isAmount(value) && Number.isInteger(value);
}

/** Nombre maximal d'identifiants acceptés dans une liste (améliorations, succès). */
const MAX_LIST_LENGTH = 200;

function isIdList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= MAX_LIST_LENGTH && value.every((item) => typeof item === 'string' && item.length <= 64);
}

/** Durée en secondes comprise entre 0 et `max`. */
function isSeconds(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

/** Vérifie une sauvegarde (déjà migrée au format actuel) et construit l'état du jeu. */
export function fromSaveData(raw: unknown, now: number): LoadResult {
  if (!isRecord(raw)) return { ok: false, error: 'format' };
  const migrated = migrate(raw);
  if (!migrated.ok) return { ok: false, error: migrated.error };
  const data = migrated.data;

  const { money, runEarnings, totalEarnings, platinum, platinumBase, savedAt, owned, stats, settings, upgrades, achievements, contracts, urssaf } = data;
  if (!isAmount(money) || !isAmount(runEarnings) || !isAmount(totalEarnings)) return { ok: false, error: 'donnees' };
  if (!isPlatinum(platinum) || !isPlatinum(platinumBase)) return { ok: false, error: 'donnees' };
  if (!isAmount(savedAt)) return { ok: false, error: 'donnees' };
  if (!isRecord(owned) || !isRecord(stats) || !isRecord(settings)) return { ok: false, error: 'donnees' };

  const state = createInitialState(now);
  state.money = money;
  state.runEarnings = runEarnings;
  state.totalEarnings = totalEarnings;
  state.platinum = platinum;
  state.platinumBase = platinumBase;

  for (const id of DEFENSE_IDS) {
    const count = owned[id] ?? 0;
    if (!isCount(count, MAX_OWNED)) return { ok: false, error: 'donnees' };
    state.owned[id] = count;
  }

  // Listes d'identifiants : uniquement des textes connus, sans doublon. Les inconnus sont ignorés.
  if (!isIdList(upgrades) || !isIdList(achievements)) return { ok: false, error: 'donnees' };
  state.upgrades = unique(upgrades.filter(isUpgradeId)) as UpgradeId[];
  state.achievements = unique(achievements.filter(isAchievementId));

  const counts = ['clicks', 'offlineReturns', 'defensesBought', 'upgradesBought', 'exports', 'goldenDucks', 'attacksWon', 'attacksLost', 'contractsCompleted', 'prestiges'] as const;
  const amounts = ['clickEarnings', 'createdAt', 'playSeconds', 'offlineEarnings', 'bestProduction'] as const;
  const max = Number.MAX_SAFE_INTEGER;
  for (const key of counts) if (!isCount(stats[key], max)) return { ok: false, error: 'donnees' };
  for (const key of amounts) if (!isAmount(stats[key])) return { ok: false, error: 'donnees' };
  for (const key of counts) state.stats[key] = stats[key] as number;
  for (const key of amounts) state.stats[key] = stats[key] as number;

  // Contrats en cours : identifiants connus, sans doublon, dates valides, au plus deux.
  if (!Array.isArray(contracts) || contracts.length > PERK_CONTRACT_SLOTS) return { ok: false, error: 'donnees' };
  for (const contract of contracts as unknown[]) {
    if (!isRecord(contract) || !isContractId(contract['id']) || !isAmount(contract['startedAt'])) return { ok: false, error: 'donnees' };
    if (state.contracts.some((c) => c.id === contract['id'])) return { ok: false, error: 'donnees' };
    state.contracts.push({ id: contract['id'], startedAt: contract['startedAt'] });
  }

  // Contrôle de l'URSSOUF : −1 (pas encore programmé) ou une durée plausible.
  if (!isRecord(urssaf)) return { ok: false, error: 'donnees' };
  const { nextIn, penaltyLeft } = urssaf;
  if (!(nextIn === -1 || isSeconds(nextIn, URSSAF.maxInterval)) || !isSeconds(penaltyLeft, URSSAF.penaltySeconds)) {
    return { ok: false, error: 'donnees' };
  }
  state.urssaf = { nextIn, penaltyLeft };

  const { reduceEffects, buyMode, moreTime, autoBuy, sound, theme } = settings;
  if (typeof reduceEffects !== 'boolean' || typeof moreTime !== 'boolean' || typeof sound !== 'boolean') return { ok: false, error: 'donnees' };
  if (typeof buyMode !== 'string' || !BUY_MODES.includes(buyMode as BuyMode)) return { ok: false, error: 'donnees' };
  if (typeof theme !== 'string' || !THEMES.includes(theme as ThemeId)) return { ok: false, error: 'donnees' };
  // Achat automatique : uniquement des défenses connues (les inconnues sont ignorées).
  if (!isIdList(autoBuy)) return { ok: false, error: 'donnees' };
  const autoBuyIds = unique(autoBuy.filter((id): id is DefenseId => (DEFENSE_IDS as readonly string[]).includes(id)));
  state.settings = { reduceEffects, buyMode: buyMode as BuyMode, moreTime, autoBuy: autoBuyIds, sound, theme: theme as ThemeId };

  // Dernier filet : des chiffres qu'aucune vraie partie ne peut atteindre.
  if (findImpossibleValues(state, savedAt).length > 0) return { ok: false, error: 'incoherente' };

  return { ok: true, state, savedAt };
}

/**
 * Lit une sauvegarde en clair, enregistrée avant l'étape 5. Seules les versions d'avant la
 * protection sont acceptées en clair : une version plus récente a été modifiée à la main.
 */
export function parseLegacySave(json: string, now: number): LoadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: 'format' };
  }
  if (isRecord(raw)) {
    const version = raw['version'];
    if (typeof version === 'number' && version > LAST_UNPROTECTED_VERSION) return { ok: false, error: 'modifiee' };
  }
  return fromSaveData(raw, now);
}

/** JSON de la sauvegarde, en clair (avant brouillage). */
export function stringifySave(state: GameState, now: number): string {
  return JSON.stringify(toSaveData(state, now));
}

/** Sauvegarde protégée : brouillée et munie d'une empreinte de contrôle. */
export function encodeSave(state: GameState, now: number, random: () => number = Math.random): string {
  return protect(stringifySave(state, now), random);
}

/**
 * Lit une sauvegarde du navigateur : protégée (étape 5 et suivantes) ou en clair (avant).
 * Ne modifie rien : l'appelant ne remplace la partie que si tout va bien.
 */
export function decodeSave(text: string, now: number): LoadResult {
  if (!text.startsWith(PROTECTED_PREFIX)) return parseLegacySave(text, now);
  const opened = unprotect(text);
  if (!opened.ok) return { ok: false, error: opened.error };
  let raw: unknown;
  try {
    raw = JSON.parse(opened.json);
  } catch {
    return { ok: false, error: 'modifiee' };
  }
  return fromSaveData(raw, now);
}
