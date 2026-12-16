import { describe, expect, it } from 'vitest';
import { applyAbsence, computeAbsence } from '../../src/core/offline.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { HIDDEN_FULL_RATE_SECONDS, OFFLINE_MAX_SECONDS } from '../../src/data/offline.ts';
import { TEN_ANTIVIRUS } from './production.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const T0 = 1_800_000_000_000;

/** 10 Antivirus, avec le bonus de quantité ×2. */
const RATE = TEN_ANTIVIRUS;
function producingState(): GameState {
  const state = createInitialState(T0);
  state.owned.antivirus = 10;
  return state;
}

describe('jeu fermé', () => {
  it('absence courte (moins d’une minute) : aucun gain', () => {
    const state = producingState();
    const report = applyAbsence(state, T0, T0 + 59_000, 'closed');
    expect(report.offlineGain).toBe(0);
    expect(state.money).toBe(0);
    expect(state.stats.offlineReturns).toBe(0);
  });

  it('absence d’une minute : 50 % de la production', () => {
    const state = producingState();
    const report = applyAbsence(state, T0, T0 + MINUTE, 'closed');
    expect(report.offlineGain).toBeCloseTo(RATE * 60 * 0.5);
    expect(state.money).toBeCloseTo(RATE * 30);
    expect(state.runEarnings).toBeCloseTo(RATE * 30);
    expect(state.totalEarnings).toBeCloseTo(RATE * 30);
    expect(state.stats.offlineEarnings).toBeCloseTo(RATE * 30);
    expect(state.stats.offlineReturns).toBe(1);
  });

  it('absence de 2 heures : 50 % sur toute la durée', () => {
    const state = producingState();
    const report = applyAbsence(state, T0, T0 + 2 * HOUR, 'closed');
    expect(report.offlineSeconds).toBe(7200);
    expect(report.offlineGain).toBeCloseTo(RATE * 7200 * 0.5);
  });

  it('absence longue (3 jours) : plafonnée à 8 heures', () => {
    const state = producingState();
    const report = applyAbsence(state, T0, T0 + 72 * HOUR, 'closed');
    expect(report.offlineSeconds).toBe(OFFLINE_MAX_SECONDS);
    expect(report.ignoredSeconds).toBe(64 * 3600);
    expect(state.money).toBeCloseTo(RATE * 8 * 3600 * 0.5);
  });

  it('horloge qui recule : gain nul, le jeu continue normalement', () => {
    const state = producingState();
    state.money = 123;
    const report = applyAbsence(state, T0, T0 - 5 * HOUR, 'closed');
    expect(report.clockWentBack).toBe(true);
    expect(report.offlineGain).toBe(0);
    expect(state.money).toBe(123);
    expect(state.stats.offlineReturns).toBe(0);
  });

  it('date invalide : traitée comme une horloge qui recule', () => {
    const state = producingState();
    expect(applyAbsence(state, Number.NaN, T0, 'closed').clockWentBack).toBe(true);
    expect(state.money).toBe(0);
  });

  it('sans production, aucun gain', () => {
    const state = createInitialState(T0);
    expect(applyAbsence(state, T0, T0 + HOUR, 'closed').offlineGain).toBe(0);
    expect(state.stats.offlineReturns).toBe(0);
  });

  it('compte les bonus permanents (succès) dans la production', () => {
    const state = producingState();
    state.achievements = ['premierCoinCoin', 'doigtAgile'];
    const report = computeAbsence(state, T0, T0 + HOUR, 'closed');
    expect(report.offlineGain).toBeCloseTo(RATE * 1.02 * 3600 * 0.5);
  });
});

describe('onglet en arrière-plan', () => {
  it('jusqu’à 5 minutes : 100 % de la production', () => {
    const state = producingState();
    const report = applyAbsence(state, T0, T0 + 3 * MINUTE, 'hidden');
    expect(report.fullRateSeconds).toBe(180);
    expect(report.offlineSeconds).toBe(0);
    expect(state.money).toBeCloseTo(RATE * 180);
    // Ce n'est pas un gain hors ligne.
    expect(state.stats.offlineReturns).toBe(0);
  });

  it('même très court : 100 % (pas de minimum d’une minute)', () => {
    const state = producingState();
    applyAbsence(state, T0, T0 + 10_000, 'hidden');
    expect(state.money).toBeCloseTo(RATE * 10);
  });

  it('au-delà de 5 minutes : la règle hors ligne pour le reste', () => {
    const state = producingState();
    const report = applyAbsence(state, T0, T0 + HOUR, 'hidden');
    expect(report.fullRateSeconds).toBe(HIDDEN_FULL_RATE_SECONDS);
    expect(report.offlineSeconds).toBe(3600 - 300);
    expect(state.money).toBeCloseTo(RATE * 300 + RATE * 3300 * 0.5);
    expect(state.stats.offlineReturns).toBe(1);
  });

  it('très longtemps caché : 5 minutes à 100 %, puis 8 heures au plus à 50 %', () => {
    const state = producingState();
    const report = applyAbsence(state, T0, T0 + 30 * HOUR, 'hidden');
    expect(report.offlineSeconds).toBe(OFFLINE_MAX_SECONDS);
    expect(state.money).toBeCloseTo(RATE * 300 + RATE * OFFLINE_MAX_SECONDS * 0.5);
  });

  it('horloge qui recule : gain nul', () => {
    const state = producingState();
    expect(applyAbsence(state, T0, T0 - 1000, 'hidden').clockWentBack).toBe(true);
    expect(state.money).toBe(0);
  });
});
