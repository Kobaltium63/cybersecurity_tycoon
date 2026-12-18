import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createInitialState, emptyOwned, type GameState } from '../../src/core/state.ts';
import { EXPORT_PREFIX, LEGACY_EXPORT_PREFIX, exportGame, importGame } from '../../src/save/exportCode.ts';
import { migrate } from '../../src/save/migrations.ts';
import { protect } from '../../src/save/protection.ts';
import { LAST_UNPROTECTED_VERSION, SAVE_VERSION, type SaveData } from '../../src/save/schema.ts';
import { decodeSave, encodeSave, parseLegacySave, stringifySave, toSaveData } from '../../src/save/serialize.ts';

/** Graine fixe pour des tests reproductibles. */
const fixedRandom = () => 0.4242;

/** Des données (éventuellement fausses) enregistrées comme le ferait le jeu, empreinte comprise. */
function protectedJson(data: unknown): string {
  return protect(JSON.stringify(data), fixedRandom);
}

/**
 * Une sauvegarde enregistrée en clair avant l'étape 5 (sans le réglage des sons, ajouté à
 * l'étape 6, ni le thème, ajouté ensuite).
 */
function legacyJson(data: SaveData): string {
  const { sound: _sound, theme: _theme, ...settings } = data.settings;
  return JSON.stringify({ ...data, settings, version: LAST_UNPROTECTED_VERSION });
}

/** Une sauvegarde de l'étape 5 : protégée, mais sans le réglage des sons ni le thème. */
function stage5Save(data: SaveData): string {
  const { sound: _sound, theme: _theme, ...settings } = data.settings;
  return protectedJson({ ...data, settings, version: 5 });
}

/** Une sauvegarde de l'étape 6 : protégée, avec les sons, mais sans le thème. */
function stage6Save(data: SaveData): string {
  const { theme: _theme, ...settings } = data.settings;
  return protectedJson({ ...data, settings, version: 6 });
}

/** Ce que devient une partie d'avant l'étape 6 : sons activés et thème d'origine. */
function withSoundOn(state: GameState): GameState {
  return { ...state, settings: { ...state.settings, sound: true, theme: 'cyber' } };
}

function sampleState(): GameState {
  const state = createInitialState(1_700_000_000_000);
  state.money = 1234.5678;
  state.runEarnings = 9876.5;
  // Trois canards de platine demandent au moins 90 millions de gains cumulés.
  state.totalEarnings = 100_000_000;
  state.platinum = 3;
  // Reçus sans étalonnage : ils sont tous « de base ».
  state.platinumBase = 3;
  state.owned.stagiaire = 27;
  state.owned.antivirus = 12;
  state.owned.pareFeu = 1;
  state.stats.clicks = 420;
  state.stats.clickEarnings = 512.25;
  state.stats.playSeconds = 3600.5;
  state.stats.offlineEarnings = 100;
  state.stats.offlineReturns = 2;
  state.stats.defensesBought = 40;
  state.stats.upgradesBought = 1;
  state.stats.exports = 3;
  state.stats.bestProduction = 42.5;
  state.upgrades = ['amelioration-stagiaire'];
  state.achievements = ['premierCoinCoin', 'premierStagiaire'];
  state.settings = { reduceEffects: true, buyMode: 'x10', moreTime: true, autoBuy: ['stagiaire', 'pareFeu'], sound: false, theme: 'nounours' };
  state.stats.goldenDucks = 4;
  state.stats.attacksWon = 2;
  state.stats.attacksLost = 1;
  state.stats.contractsCompleted = 5;
  state.stats.prestiges = 2;
  state.contracts = [{ id: 'boulangerie', startedAt: 1_700_000_050_000 }];
  return state;
}

describe('sauvegarde', () => {
  it('retrouve exactement la partie', () => {
    const state = sampleState();
    const result = decodeSave(encodeSave(state, 1_700_000_100_000), 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state).toEqual(state);
    expect(result.savedAt).toBe(1_700_000_100_000);
  });

  it('contient un numéro de version', () => {
    expect(toSaveData(sampleState(), 0).version).toBe(SAVE_VERSION);
  });

  it('refuse un JSON cassé', () => {
    expect(decodeSave('{pas du json', 0)).toEqual({ ok: false, error: 'format' });
    expect(decodeSave('[]', 0)).toEqual({ ok: false, error: 'format' });
    expect(decodeSave('null', 0)).toEqual({ ok: false, error: 'format' });
  });

  it('refuse une version venue du futur ou inconnue', () => {
    const data = toSaveData(sampleState(), 0);
    expect(decodeSave(protectedJson({ ...data, version: SAVE_VERSION + 1 }), 0)).toEqual({ ok: false, error: 'version_future' });
    expect(decodeSave(protectedJson({ ...data, version: 0 }), 0)).toEqual({ ok: false, error: 'version_inconnue' });
    expect(decodeSave(protectedJson({ ...data, version: '1' }), 0)).toEqual({ ok: false, error: 'version_inconnue' });
  });

  it.each([
    ['un montant négatif', { money: -5 }],
    ['un montant infini', { money: 'Infinity' }],
    ['un texte à la place d’un nombre', { runEarnings: '<img src=x onerror=alert(1)>' }],
    ['un nombre d’exemplaires à virgule', { owned: { stagiaire: 1.5 } }],
    ['un nombre d’exemplaires énorme', { owned: { stagiaire: 1e9 } }],
    ['un mode d’achat inconnu', { settings: { reduceEffects: false, buyMode: 'x1000', moreTime: false, autoBuy: [], sound: true, theme: 'cyber' } }],
    ['un réglage qui n’est pas un booléen', { settings: { reduceEffects: 'oui', buyMode: 'x1', moreTime: false, autoBuy: [], sound: true, theme: 'cyber' } }],
    ['un achat automatique qui n’est pas une liste', { settings: { reduceEffects: false, buyMode: 'x1', moreTime: false, autoBuy: 'tout', sound: true, theme: 'cyber' } }],
    ['un thème inconnu', { settings: { reduceEffects: false, buyMode: 'x1', moreTime: false, autoBuy: [], sound: true, theme: 'pirate' } }],
    ['un thème manquant', { settings: { reduceEffects: false, buyMode: 'x1', moreTime: false, autoBuy: [], sound: true } }],
    ['un réglage des sons qui n’est pas un booléen', { settings: { reduceEffects: false, buyMode: 'x1', moreTime: false, autoBuy: [], sound: 'fort', theme: 'cyber' } }],
    ['un contrat inconnu', { contracts: [{ id: 'casino', startedAt: 0 }] }],
    ['un contrat sans date', { contracts: [{ id: 'banque' }] }],
    ['des contrats qui ne sont pas une liste', { contracts: { id: 'banque', startedAt: 0 } }],
    ['trois contrats en même temps', { contracts: ['boulangerie', 'dentiste', 'lycee'].map((id) => ({ id, startedAt: 0 })) }],
    ['deux fois le même contrat', { contracts: [{ id: 'banque', startedAt: 0 }, { id: 'banque', startedAt: 5 }] }],
    ['un nombre de reventes à virgule', { stats: { ...toSaveData(sampleState(), 0).stats, prestiges: 1.5 } }],
    ['des statistiques absentes', { stats: null }],
    ['des améliorations qui ne sont pas une liste', { upgrades: 'clic1' }],
    ['des succès qui ne sont pas des textes', { achievements: [1, 2] }],
    ['une liste d’améliorations démesurée', { upgrades: Array.from({ length: 500 }, () => 'clic1') }],
  ])('refuse %s', (_label, patch) => {
    const data = { ...toSaveData(sampleState(), 0), ...patch };
    expect(decodeSave(protectedJson(data), 0)).toEqual({ ok: false, error: 'donnees' });
  });

  it('ignore les défenses inconnues et complète les absentes', () => {
    const data = toSaveData(sampleState(), 0);
    data.owned = { stagiaire: 15, defenseInventee: 99 };
    const result = decodeSave(protectedJson(data), 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.owned.stagiaire).toBe(15);
    expect(result.state.owned.antivirus).toBe(0);
    expect('defenseInventee' in result.state.owned).toBe(false);
  });
});

describe('migrations', () => {
  it('laisse passer une sauvegarde au format actuel', () => {
    const data = { version: SAVE_VERSION, money: 1 };
    expect(migrate(data)).toEqual({ ok: true, data });
  });

  it('une sauvegarde de l’étape 1 se charge sans perte', () => {
    const json = readFileSync(new URL('../fixtures/save-v1-etape1.json', import.meta.url), 'utf-8');
    const v1 = JSON.parse(json);
    const result = decodeSave(json, 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { state, savedAt } = result;
    expect(savedAt).toBe(v1.savedAt);
    expect(state.money).toBe(v1.money);
    expect(state.runEarnings).toBe(v1.runEarnings);
    expect(state.totalEarnings).toBe(v1.totalEarnings);
    expect(state.platinum).toBe(v1.platinum);
    // Les défenses ajoutées depuis (grosse mise à jour) démarrent à zéro.
    expect(state.owned).toEqual({ ...emptyOwned(), ...v1.owned });
    expect(state.settings).toEqual({ ...v1.settings, moreTime: false, autoBuy: [], sound: true, theme: 'cyber' });
    expect(state.contracts).toEqual([]);
    expect(state.stats.prestiges).toBe(0);
    expect(state.stats.clicks).toBe(v1.stats.clicks);
    expect(state.stats.clickEarnings).toBe(v1.stats.clickEarnings);
    expect(state.stats.createdAt).toBe(v1.stats.createdAt);
    // Nouveautés de l'étape 2, avec des valeurs de départ.
    expect(state.upgrades).toEqual([]);
    expect(state.achievements).toEqual([]);
    expect(state.stats.defensesBought).toBe(24);
    expect(state.stats.playSeconds).toBe(0);
  });

  it('une sauvegarde de l’étape 3 se charge sans perte, avec son contrat en cours', () => {
    const json = readFileSync(new URL('../fixtures/save-v3-etape3.json', import.meta.url), 'utf-8');
    const v3 = JSON.parse(json);
    const result = decodeSave(json, 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { state } = result;
    expect(state.money).toBe(v3.money);
    expect(state.runEarnings).toBe(v3.runEarnings);
    expect(state.totalEarnings).toBe(v3.totalEarnings);
    expect(state.owned).toEqual({ ...emptyOwned(), ...v3.owned });
    expect(state.upgrades).toEqual(v3.upgrades);
    expect(state.achievements).toEqual(v3.achievements);
    expect(state.stats).toEqual({ ...v3.stats, prestiges: 0 });
    expect(state.settings).toEqual({ ...v3.settings, autoBuy: [], sound: true, theme: 'cyber' });
    expect(state.contracts).toEqual([v3.contract]);
  });

  it('un code exporté à l’étape 1 s’importe toujours', () => {
    const json = readFileSync(new URL('../fixtures/save-v1-etape1.json', import.meta.url), 'utf-8');
    const code = LEGACY_EXPORT_PREFIX + btoa(json);
    const result = importGame(code, 0);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.owned.stagiaire).toBe(12);
  });

  it('une sauvegarde de l’étape 4, en clair, se charge sans perte puis est protégée', () => {
    const state = sampleState();
    const result = decodeSave(legacyJson(toSaveData(state, 1_700_000_100_000)), 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state).toEqual(withSoundOn(state));
    expect(encodeSave(result.state, 0).startsWith(EXPORT_PREFIX)).toBe(true);
  });

  it('un code exporté à l’étape 4 s’importe toujours', () => {
    const state = sampleState();
    const code = LEGACY_EXPORT_PREFIX + btoa(legacyJson(toSaveData(state, 0)));
    const result = importGame(code, 0);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state).toEqual(withSoundOn(state));
  });

  it('une sauvegarde de l’étape 5, protégée, se charge sans perte avec les sons activés', () => {
    const state = sampleState();
    const result = decodeSave(stage5Save(toSaveData(state, 1_700_000_100_000)), 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state).toEqual(withSoundOn(state));
    expect(result.savedAt).toBe(1_700_000_100_000);
  });

  it('un code exporté à l’étape 5 s’importe toujours', () => {
    const state = sampleState();
    const result = importGame(stage5Save(toSaveData(state, 0)), 0);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state).toEqual(withSoundOn(state));
  });

  it('une sauvegarde de l’étape 6 se charge sans perte, avec le thème d’origine', () => {
    const state = sampleState();
    const result = decodeSave(stage6Save(toSaveData(state, 1_700_000_100_000)), 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state).toEqual({ ...state, settings: { ...state.settings, theme: 'cyber' } });
  });

  it('garde le thème choisi, dans la sauvegarde comme dans le code d’export', () => {
    const state = sampleState();
    expect(state.settings.theme).toBe('nounours');
    const saved = decodeSave(encodeSave(state, 0), 0);
    expect(saved.ok && saved.state.settings.theme).toBe('nounours');
    const imported = importGame(exportGame(state, 0), 0);
    expect(imported.ok && imported.state.settings.theme).toBe('nounours');
  });

  it('garde le choix « sons coupés » d’une partie de l’étape 6', () => {
    const state = sampleState();
    state.settings.sound = false;
    const result = decodeSave(encodeSave(state, 0), 0);
    expect(result.ok && result.state.settings.sound).toBe(false);
  });
});

describe('protection de la sauvegarde', () => {
  it('n’est pas lisible en clair', () => {
    const saved = encodeSave(sampleState(), 0, fixedRandom);
    const decoded = atob(saved.slice(EXPORT_PREFIX.length));
    for (const word of ['money', 'stagiaire', 'platinum', '1234', '{"version"']) {
      expect(saved).not.toContain(word);
      expect(decoded).not.toContain(word);
    }
  });

  it('change d’aspect à chaque enregistrement, mais se relit toujours', () => {
    const state = sampleState();
    const a = encodeSave(state, 0, () => 0.1);
    const b = encodeSave(state, 0, () => 0.9);
    expect(a).not.toBe(b);
    expect(decodeSave(a, 0)).toEqual(decodeSave(b, 0));
  });

  it('refuse une sauvegarde dont un seul caractère a été changé', () => {
    const saved = encodeSave(sampleState(), 0, fixedRandom);
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const start = EXPORT_PREFIX.length + 8;
    for (let i = start; i < saved.length - 4; i += 7) {
      const char = saved[i] ?? 'A';
      const other = alphabet[(alphabet.indexOf(char) + 1) % alphabet.length] ?? 'A';
      const edited = saved.slice(0, i) + other + saved.slice(i + 1);
      expect(decodeSave(edited, 0)).toEqual({ ok: false, error: 'modifiee' });
    }
  });

  it('refuse un chiffre modifié sans refaire l’empreinte', () => {
    // On change un chiffre du solde directement dans le texte brouillé : le brouillage
    // garde la position des caractères, mais l'empreinte ne correspond plus.
    const state = sampleState();
    const json = stringifySave(state, 0);
    const saved = encodeSave(state, 0, fixedRandom);
    const bytes = Uint8Array.from(atob(saved.slice(EXPORT_PREFIX.length)), (c) => c.charCodeAt(0));
    const position = 4 + 14 + json.indexOf('"money":1234') + '"money":'.length;
    bytes[position] = (bytes[position] ?? 0) ^ ('1'.charCodeAt(0) ^ '9'.charCodeAt(0));
    const edited = EXPORT_PREFIX + btoa(String.fromCharCode(...bytes));
    expect(decodeSave(edited, 0)).toEqual({ ok: false, error: 'modifiee' });
  });

  it('refuse une sauvegarde récente réécrite en clair', () => {
    const data = toSaveData(sampleState(), 0);
    expect(decodeSave(JSON.stringify(data), 0)).toEqual({ ok: false, error: 'modifiee' });
    expect(parseLegacySave(JSON.stringify({ ...data, version: SAVE_VERSION }), 0)).toEqual({ ok: false, error: 'modifiee' });
    const code = LEGACY_EXPORT_PREFIX + btoa(JSON.stringify(data));
    expect(importGame(code, 0)).toEqual({ ok: false, error: 'modifiee' });
  });

  it('refuse une sauvegarde aux chiffres impossibles, même bien protégée', () => {
    const data = { ...toSaveData(sampleState(), 0), money: 1e15, runEarnings: 1e15, totalEarnings: 1e15 };
    expect(decodeSave(protectedJson(data), 0)).toEqual({ ok: false, error: 'incoherente' });
    expect(decodeSave(legacyJson(data), 0)).toEqual({ ok: false, error: 'incoherente' });
  });
});

describe('export et import', () => {
  it('un code exporté se réimporte à l’identique', () => {
    const state = sampleState();
    const code = exportGame(state, 42);
    expect(code.startsWith(EXPORT_PREFIX)).toBe(true);
    const result = importGame(code, 0);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state).toEqual(state);
  });

  it('accepte les espaces et retours à la ligne autour du code', () => {
    const code = exportGame(sampleState(), 42);
    const spaced = `  ${code.slice(0, 20)}\n${code.slice(20)}  `;
    expect(importGame(spaced, 0).ok).toBe(true);
  });

  it('refuse clairement un code invalide', () => {
    expect(importGame('', 0)).toEqual({ ok: false, error: 'vide' });
    expect(importGame('bonjour', 0)).toEqual({ ok: false, error: 'format' });
    expect(importGame(`${EXPORT_PREFIX}%%%`, 0)).toEqual({ ok: false, error: 'format' });
    expect(importGame(`${EXPORT_PREFIX}${btoa('{"version":1}')}`, 0)).toEqual({ ok: false, error: 'format' });
    expect(importGame(protectedJson({ version: 1 }), 0)).toEqual({ ok: false, error: 'donnees' });
    expect(importGame(`${LEGACY_EXPORT_PREFIX}${btoa('{"version":1}')}`, 0)).toEqual({ ok: false, error: 'donnees' });
    expect(importGame(EXPORT_PREFIX + 'A'.repeat(30_000), 0)).toEqual({ ok: false, error: 'trop_long' });
  });

  it('gère les caractères non ASCII sans erreur', () => {
    const data = { ...toSaveData(sampleState(), 0), note: 'canard élégant' };
    expect(importGame(protectedJson(data), 0).ok).toBe(true);
    const bytes = new TextEncoder().encode(legacyJson(data));
    expect(importGame(LEGACY_EXPORT_PREFIX + btoa(String.fromCharCode(...bytes)), 0).ok).toBe(true);
  });
});
