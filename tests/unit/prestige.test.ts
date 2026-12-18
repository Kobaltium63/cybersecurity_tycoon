import { describe, expect, it } from 'vitest';
import { autoBuy, setAutoBuy } from '../../src/core/autoBuy.ts';
import { startContract } from '../../src/core/contracts.ts';
import { decorFor } from '../../src/core/decor.ts';
import { clickValue, productionPerSecond } from '../../src/core/economy.ts';
import { tickEvents } from '../../src/core/events.ts';
import { computeAbsence } from '../../src/core/offline.ts';
import {
  canPrestige,
  earningsForPlatinum,
  hasPerk,
  isPrestigeVisible,
  nextPerk,
  prestigePreview,
  sellCompany,
} from '../../src/core/prestige.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { GOLDEN_DUCK } from '../../src/data/events.ts';
import { decodeSave, encodeSave } from '../../src/save/serialize.ts';
import { TEN_ANTIVIRUS } from './production.ts';

const T0 = 1_800_000_000_000;
const HOUR = 3600 * 1000;

/** Une partie bien avancée : 4 milliards gagnés depuis toujours, de quoi recevoir 20 canards de platine. */
function richState(): GameState {
  const state = createInitialState(T0);
  state.money = 2.5e9;
  state.runEarnings = 4e9;
  state.totalEarnings = 4e9;
  state.owned.stagiaire = 40;
  state.owned.antivirus = 35;
  state.owned.honeypot = 3;
  state.upgrades = ['amelioration-stagiaire', 'clic1'];
  state.achievements = ['premierCoinCoin', 'premierStagiaire'];
  state.stats.clicks = 5000;
  state.stats.goldenDucks = 7;
  // Deux heures de jeu, avec une production qui a atteint 1 million par seconde.
  state.stats.playSeconds = 2 * 3600;
  state.stats.bestProduction = 1e6;
  state.settings = { reduceEffects: true, buyMode: 'max', moreTime: true, autoBuy: ['antivirus'], sound: false, theme: 'nounours' };
  state.runEarnings = 4e9;
  startContract(state, 'lycee', T0);
  state.events.effects.push({ kind: 'golden', endsAt: 1e9, productionMultiplier: 5, clickMultiplier: 5 });
  return state;
}

describe('revendre l’entreprise', () => {
  it('le bouton apparaît à partir de 1 milliard de gains cumulés', () => {
    const state = createInitialState(T0);
    state.totalEarnings = 999_999_999;
    expect(isPrestigeVisible(state)).toBe(false);
    expect(canPrestige(state)).toBe(false);
    state.totalEarnings = 1e9;
    expect(isPrestigeVisible(state)).toBe(true);
    expect(canPrestige(state)).toBe(true);
    expect(prestigePreview(state).gain).toBe(10);
  });

  it('l’écran de confirmation montre le gain, le nouveau bonus et ce qui sera perdu', () => {
    const state = richState();
    const preview = prestigePreview(state);
    expect(preview.gain).toBe(20);
    expect(preview.total).toBe(20);
    expect(preview.currentMultiplier).toBe(1);
    expect(preview.newMultiplier).toBeCloseTo(2);
    expect(preview.newPerks).toEqual(['offline12h']);
    // Le contrat du Lycée a été payé en le signant : il reste un peu moins de 2,5 milliards.
    expect(state.money).toBeLessThan(2.5e9);
    expect(preview.lost).toEqual({ money: state.money, defenses: 78, upgrades: 2, contracts: 1 });
    // 21 canards de platine demandent 4,41 milliards.
    expect(preview.nextPlatinumAt).toBeCloseTo(4.41e9);
  });

  it('remet à zéro les mini-canards, défenses, améliorations, contrats et événements', () => {
    const state = richState();
    expect(sellCompany(state)).toBe(20);
    expect(state.money).toBe(0);
    expect(state.runEarnings).toBe(0);
    expect(Object.values(state.owned).every((n) => n === 0)).toBe(true);
    expect(state.upgrades).toEqual([]);
    expect(state.contracts).toEqual([]);
    expect(state.events.effects).toEqual([]);
    expect(state.events.active).toBeNull();
  });

  it('conserve les canards de platine, les succès, les statistiques et les réglages', () => {
    const state = richState();
    sellCompany(state);
    expect(state.platinum).toBe(20);
    expect(state.totalEarnings).toBe(4e9);
    expect(state.achievements).toEqual(['premierCoinCoin', 'premierStagiaire']);
    expect(state.stats.clicks).toBe(5000);
    expect(state.stats.goldenDucks).toBe(7);
    expect(state.stats.prestiges).toBe(1);
    expect(state.settings).toEqual({ reduceEffects: true, buyMode: 'max', moreTime: true, autoBuy: ['antivirus'], sound: false, theme: 'nounours' });
  });

  it('chaque canard de platine donne +5 % de production et de clic (étape 7)', () => {
    const state = richState();
    sellCompany(state);
    // 20 canards de platine : 1 × bonus de prestige (×2) au clic, sans production.
    expect(clickValue(state)).toBeCloseTo(2);
    state.owned.antivirus = 10;
    // × 2 (prestige) × 1,02 (2 succès).
    expect(productionPerSecond(state)).toBeCloseTo(TEN_ANTIVIRUS * 2 * 1.02);
  });

  it('on ne reçoit que la différence avec ce qu’on possède déjà', () => {
    const state = richState();
    sellCompany(state);
    expect(canPrestige(state)).toBe(false);
    expect(sellCompany(state)).toBe(0);
    expect(state.stats.prestiges).toBe(1);
    // 9 milliards au total : 30 canards de platine, donc 10 de plus.
    state.totalEarnings = 9e9;
    state.runEarnings = 5e9;
    expect(prestigePreview(state).gain).toBe(10);
    expect(sellCompany(state)).toBe(10);
    expect(state.platinum).toBe(30);
  });

  it('les gains cumulés pour un total de platine', () => {
    expect(earningsForPlatinum(10)).toBe(1e9);
    expect(earningsForPlatinum(20)).toBe(4e9);
    expect(earningsForPlatinum(100)).toBe(100e9);
  });

  it('la revente est enregistrée par la sauvegarde', () => {
    const state = richState();
    sellCompany(state);
    const loaded = decodeSave(encodeSave(state, T0), T0);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.platinum).toBe(20);
    expect(loaded.state.stats.prestiges).toBe(1);
    expect(loaded.state.money).toBe(0);
  });
});

describe('avantages permanents', () => {
  it('se débloquent à 10, 50, 100 et 500 canards de platine', () => {
    const state = createInitialState(T0);
    const perks = () => (['offline12h', 'secondContract', 'autoBuy', 'goldenFrequency'] as const).filter((id) => hasPerk(state, id));
    expect(perks()).toEqual([]);
    expect(nextPerk(0)?.id).toBe('offline12h');
    state.platinum = 10;
    expect(perks()).toEqual(['offline12h']);
    state.platinum = 50;
    expect(perks()).toEqual(['offline12h', 'secondContract']);
    state.platinum = 100;
    expect(perks()).toEqual(['offline12h', 'secondContract', 'autoBuy']);
    state.platinum = 500;
    expect(perks()).toHaveLength(4);
    // Ensuite viennent les avantages de très longue durée (voir avantagesLongs.test.ts).
    expect(nextPerk(500)?.id).toBe('offlineFull');
  });

  it('10 : gains hors ligne jusqu’à 12 heures au lieu de 8', () => {
    const state = createInitialState(T0);
    state.owned.antivirus = 10;
    expect(computeAbsence(state, T0, T0 + 20 * HOUR, 'closed').offlineSeconds).toBe(8 * 3600);
    state.platinum = 10;
    const report = computeAbsence(state, T0, T0 + 20 * HOUR, 'closed');
    expect(report.offlineSeconds).toBe(12 * 3600);
    expect(report.ignoredSeconds).toBe(8 * 3600);
  });

  it('100 : achat automatique, défense par défense, en commençant par le moins cher', () => {
    const state = createInitialState(T0);
    state.money = 1000;
    state.runEarnings = 1000;
    setAutoBuy(state, 'stagiaire', true);
    setAutoBuy(state, 'antivirus', true);
    // Sans l'avantage, rien n'est acheté.
    expect(autoBuy(state).bought).toEqual({});
    state.platinum = 100;
    const result = autoBuy(state);
    expect(result.bought.stagiaire).toBeGreaterThan(0);
    expect(result.bought.antivirus).toBeGreaterThan(0);
    expect(state.owned.pareFeu).toBe(0);
    // Il ne reste pas de quoi acheter le moins cher des deux.
    expect(state.money).toBeLessThan(Math.min(10 * 1.15 ** state.owned.stagiaire, 120 * 1.15 ** state.owned.antivirus));
    expect(result.thresholds).toContainEqual({ id: 'stagiaire', threshold: 10 });
    setAutoBuy(state, 'stagiaire', false);
    expect(state.settings.autoBuy).toEqual(['antivirus']);
  });

  it('bouton caché : achat automatique d’une défense précise, sans avantage ni sauvegarde', () => {
    const state = createInitialState(T0);
    state.money = 1000;
    state.runEarnings = 1000;
    const result = autoBuy(state, ['stagiaire']);
    expect(result.bought.stagiaire).toBeGreaterThan(0);
    expect(result.bought.antivirus).toBeUndefined();
    expect(state.money).toBeLessThan(10 * 1.15 ** state.owned.stagiaire);
    // Le choix vient de la page : il n'entre pas dans les réglages sauvegardés.
    expect(state.settings.autoBuy).toEqual([]);
    // Une défense encore verrouillée n'est pas achetée.
    state.money = 1e9;
    expect(autoBuy(state, ['datacenter']).bought).toEqual({});
  });

  it('500 : le canard doré passe deux fois plus souvent', () => {
    const delay = (platinum: number) => {
      const state = createInitialState(T0);
      state.platinum = platinum;
      tickEvents(state, 0.1, () => 0.5);
      return state.events.nextGoldenAt - state.events.clock;
    };
    const normal = (GOLDEN_DUCK.minInterval + GOLDEN_DUCK.maxInterval) / 2;
    expect(delay(499)).toBeCloseTo(normal);
    expect(delay(500)).toBeCloseTo(normal / 2);
  });
});

describe('décor', () => {
  it('garage, puis bureau, tour et centre mondial au fil des défenses', () => {
    const state = createInitialState(T0);
    expect(decorFor(state)).toBe('garage');
    state.owned.analysteSoc = 1;
    expect(decorFor(state)).toBe('bureau');
    state.owned.honeypot = 1;
    expect(decorFor(state)).toBe('tour');
    state.owned.datacenter = 1;
    expect(decorFor(state)).toBe('centreMondial');
    state.totalEarnings = 5e9;
    sellCompany(state);
    expect(decorFor(state)).toBe('garage');
  });
});
