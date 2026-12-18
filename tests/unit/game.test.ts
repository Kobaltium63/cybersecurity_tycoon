import { describe, expect, it } from 'vitest';
import { bulkPrice } from '../../src/core/economy.ts';
import { advance, buy, click, nextLockedDefense, purchaseQuote } from '../../src/core/game.ts';
import { createInitialState } from '../../src/core/state.ts';
import { MAX_LIVE_STEP_SECONDS } from '../../src/data/balance.ts';
import { getDefense } from '../../src/data/defenses.ts';
import { ANTIVIRUS } from './production.ts';

describe('clic', () => {
  it('ajoute des mini-canards et compte les gains', () => {
    const state = createInitialState(0);
    click(state);
    click(state);
    expect(state.money).toBe(2);
    expect(state.runEarnings).toBe(2);
    expect(state.totalEarnings).toBe(2);
    expect(state.stats.clicks).toBe(2);
  });
});

describe('temps qui passe', () => {
  it('produit selon le temps réellement écoulé', () => {
    const state = createInitialState(0);
    state.owned.antivirus = 2;
    advance(state, 1.5);
    expect(state.money).toBeCloseTo(2 * ANTIVIRUS * 1.5);
    advance(state, 0.25);
    expect(state.money).toBeCloseTo(2 * ANTIVIRUS * 1.75);
  });

  it('une durée négative (horloge qui recule) ne rapporte rien', () => {
    const state = createInitialState(0);
    state.owned.antivirus = 2;
    expect(advance(state, -100)).toBe(0);
    expect(advance(state, Number.NaN)).toBe(0);
    expect(state.money).toBe(0);
  });

  it('ne compte pas plus de 5 minutes d’un coup', () => {
    const state = createInitialState(0);
    state.owned.antivirus = 1;
    advance(state, 3600);
    expect(state.money).toBeCloseTo(ANTIVIRUS * MAX_LIVE_STEP_SECONDS);
  });
});

describe('achats', () => {
  it('×1 achète un exemplaire au prix de départ', () => {
    const state = createInitialState(0);
    state.money = 15;
    state.runEarnings = 15;
    const result = buy(state, 'stagiaire', 'x1');
    expect(result.bought).toBe(1);
    expect(state.owned.stagiaire).toBe(1);
    expect(state.money).toBeCloseTo(5);
  });

  it('refuse un achat trop cher sans rien modifier', () => {
    const state = createInitialState(0);
    state.money = 9;
    state.runEarnings = 9;
    expect(buy(state, 'stagiaire', 'x1').bought).toBe(0);
    expect(state.money).toBe(9);
    expect(state.owned.stagiaire).toBe(0);
  });

  it('refuse une défense pas encore apparue', () => {
    const state = createInitialState(0);
    state.money = 1e6;
    expect(buy(state, 'pareFeu', 'x1').bought).toBe(0);
  });

  it('×10 achète dix exemplaires et signale le palier franchi', () => {
    const state = createInitialState(0);
    state.money = 250;
    state.runEarnings = 250;
    const result = buy(state, 'stagiaire', 'x10');
    expect(result.bought).toBe(10);
    expect(result.thresholds).toEqual([10]);
    expect(state.money).toBeCloseTo(250 - 203.04, 1);
  });

  it('×10 est refusé si on ne peut pas payer les dix', () => {
    const state = createInitialState(0);
    state.money = 200;
    state.runEarnings = 200;
    expect(purchaseQuote(state, getDefense('stagiaire'), 'x10').affordable).toBe(false);
    expect(buy(state, 'stagiaire', 'x10').bought).toBe(0);
  });

  it('Max achète le plus possible', () => {
    const state = createInitialState(0);
    state.money = 1000;
    state.runEarnings = 1000;
    const quote = purchaseQuote(state, getDefense('stagiaire'), 'max');
    expect(quote.affordable).toBe(true);
    expect(bulkPrice(getDefense('stagiaire'), 0, quote.count)).toBeLessThanOrEqual(1000);
    expect(bulkPrice(getDefense('stagiaire'), 0, quote.count + 1)).toBeGreaterThan(1000);
    buy(state, 'stagiaire', 'max');
    expect(state.owned.stagiaire).toBe(quote.count);
  });

  it('Max sans assez d’argent montre le prix d’un exemplaire', () => {
    const state = createInitialState(0);
    state.runEarnings = 100;
    const quote = purchaseQuote(state, getDefense('antivirus'), 'max');
    expect(quote).toEqual({ count: 1, price: 120, affordable: false });
  });
});

describe('silhouette', () => {
  it('montre la première défense encore cachée', () => {
    const state = createInitialState(0);
    expect(nextLockedDefense(state)?.id).toBe('stagiaire');
    state.runEarnings = 5;
    expect(nextLockedDefense(state)?.id).toBe('antivirus');
    state.runEarnings = 1e10;
    expect(nextLockedDefense(state)?.id).toBe('satellite');
    state.runEarnings = 1e15;
    expect(nextLockedDefense(state)?.id).toBe('stationMartienne');
    state.runEarnings = 1e20;
    expect(nextLockedDefense(state)).toBeNull();
  });
});
