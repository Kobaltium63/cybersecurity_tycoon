import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { EXPORT_PREFIX, exportGame, importGame } from '../../src/save/exportCode.ts';
import { migrate } from '../../src/save/migrations.ts';
import { SAVE_VERSION } from '../../src/save/schema.ts';
import { parseSave, stringifySave, toSaveData } from '../../src/save/serialize.ts';

function sampleState(): GameState {
  const state = createInitialState(1_700_000_000_000);
  state.money = 1234.5678;
  state.runEarnings = 9876.5;
  state.totalEarnings = 19_876.5;
  state.platinum = 3;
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
  state.settings = { reduceEffects: true, buyMode: 'x10', moreTime: true, autoBuy: ['stagiaire', 'pareFeu'] };
  state.stats.goldenDucks = 4;
  state.stats.attacksWon = 2;
  state.stats.attacksLost = 1;
  state.stats.contractsCompleted = 5;
  state.stats.prestiges = 2;
  state.contracts = [{ id: 'dentiste', startedAt: 1_700_000_050_000 }];
  return state;
}

describe('sauvegarde JSON', () => {
  it('retrouve exactement la partie', () => {
    const state = sampleState();
    const result = parseSave(stringifySave(state, 1_700_000_100_000), 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state).toEqual(state);
    expect(result.savedAt).toBe(1_700_000_100_000);
  });

  it('contient un numéro de version', () => {
    expect(toSaveData(sampleState(), 0).version).toBe(SAVE_VERSION);
  });

  it('refuse un JSON cassé', () => {
    expect(parseSave('{pas du json', 0)).toEqual({ ok: false, error: 'format' });
    expect(parseSave('[]', 0)).toEqual({ ok: false, error: 'format' });
    expect(parseSave('null', 0)).toEqual({ ok: false, error: 'format' });
  });

  it('refuse une version venue du futur ou inconnue', () => {
    const data = toSaveData(sampleState(), 0);
    expect(parseSave(JSON.stringify({ ...data, version: SAVE_VERSION + 1 }), 0)).toEqual({ ok: false, error: 'version_future' });
    expect(parseSave(JSON.stringify({ ...data, version: 0 }), 0)).toEqual({ ok: false, error: 'version_inconnue' });
    expect(parseSave(JSON.stringify({ ...data, version: '1' }), 0)).toEqual({ ok: false, error: 'version_inconnue' });
  });

  it.each([
    ['un montant négatif', { money: -5 }],
    ['un montant infini', { money: 'Infinity' }],
    ['un texte à la place d’un nombre', { runEarnings: '<img src=x onerror=alert(1)>' }],
    ['un nombre d’exemplaires à virgule', { owned: { stagiaire: 1.5 } }],
    ['un nombre d’exemplaires énorme', { owned: { stagiaire: 1e9 } }],
    ['un mode d’achat inconnu', { settings: { reduceEffects: false, buyMode: 'x1000', moreTime: false, autoBuy: [] } }],
    ['un réglage qui n’est pas un booléen', { settings: { reduceEffects: 'oui', buyMode: 'x1', moreTime: false, autoBuy: [] } }],
    ['un achat automatique qui n’est pas une liste', { settings: { reduceEffects: false, buyMode: 'x1', moreTime: false, autoBuy: 'tout' } }],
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
    expect(parseSave(JSON.stringify(data), 0)).toEqual({ ok: false, error: 'donnees' });
  });

  it('ignore les défenses inconnues et complète les absentes', () => {
    const data = toSaveData(sampleState(), 0);
    data.owned = { stagiaire: 4, defenseInventee: 99 };
    const result = parseSave(JSON.stringify(data), 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.owned.stagiaire).toBe(4);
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
    const result = parseSave(json, 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { state, savedAt } = result;
    expect(savedAt).toBe(v1.savedAt);
    expect(state.money).toBe(v1.money);
    expect(state.runEarnings).toBe(v1.runEarnings);
    expect(state.totalEarnings).toBe(v1.totalEarnings);
    expect(state.platinum).toBe(v1.platinum);
    expect(state.owned).toEqual(v1.owned);
    expect(state.settings).toEqual({ ...v1.settings, moreTime: false, autoBuy: [] });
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
    const result = parseSave(json, 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { state } = result;
    expect(state.money).toBe(v3.money);
    expect(state.runEarnings).toBe(v3.runEarnings);
    expect(state.totalEarnings).toBe(v3.totalEarnings);
    expect(state.owned).toEqual(v3.owned);
    expect(state.upgrades).toEqual(v3.upgrades);
    expect(state.achievements).toEqual(v3.achievements);
    expect(state.stats).toEqual({ ...v3.stats, prestiges: 0 });
    expect(state.settings).toEqual({ ...v3.settings, autoBuy: [] });
    expect(state.contracts).toEqual([v3.contract]);
  });

  it('un code exporté à l’étape 1 s’importe toujours', () => {
    const json = readFileSync(new URL('../fixtures/save-v1-etape1.json', import.meta.url), 'utf-8');
    const code = EXPORT_PREFIX + btoa(json);
    const result = importGame(code, 0);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.owned.stagiaire).toBe(12);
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
    expect(importGame(`${EXPORT_PREFIX}${btoa('{"version":1}')}`, 0)).toEqual({ ok: false, error: 'donnees' });
    expect(importGame(EXPORT_PREFIX + 'A'.repeat(30_000), 0)).toEqual({ ok: false, error: 'trop_long' });
  });

  it('gère les caractères non ASCII sans erreur', () => {
    const json = JSON.stringify({ ...toSaveData(sampleState(), 0), note: 'canard élégant' });
    const bytes = new TextEncoder().encode(json);
    const code = EXPORT_PREFIX + btoa(String.fromCharCode(...bytes));
    expect(importGame(code, 0).ok).toBe(true);
  });
});
