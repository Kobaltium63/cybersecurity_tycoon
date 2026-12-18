/**
 * Contrôle de l'URSSOUF (parodie de l'Urssaf) : un malus imprévisible qui divise la
 * production par deux pendant 10 minutes de jeu, et qu'un rechargement n'efface pas.
 */
import { describe, expect, it } from 'vitest';
import { productionPerSecond } from '../../src/core/economy.ts';
import { dismissUrssaf, tickEvents, urssafRemaining, type EventNotice, type Random } from '../../src/core/events.ts';
import { applyAbsence } from '../../src/core/offline.ts';
import { sellCompany } from '../../src/core/prestige.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { URSSAF } from '../../src/data/events.ts';
import { protect } from '../../src/save/protection.ts';
import { decodeSave, encodeSave, fromSaveData, toSaveData } from '../../src/save/serialize.ts';
import { PARE_FEU, TEN_ANTIVIRUS } from './production.ts';

const T0 = 1_800_000_000_000;
const RATE = TEN_ANTIVIRUS + PARE_FEU;

/** 10 Antivirus et 1 Pare-feu : les cyberattaques, et donc les contrôles, sont actifs. */
function defendedState(): GameState {
  const state = createInitialState(T0);
  state.owned.antivirus = 10;
  state.owned.pareFeu = 1;
  // Des gains qui couvrent ces achats, pour que la sauvegarde soit jugée plausible.
  state.runEarnings = 10_000;
  state.totalEarnings = 10_000;
  return state;
}

/** Avance l'horloge des événements et ne garde que les avis de l'URSSOUF. */
function run(state: GameState, seconds: number, random: Random, step = 0.5): EventNotice['type'][] {
  const seen: EventNotice['type'][] = [];
  for (let t = 0; t < seconds; t += step) {
    for (const notice of tickEvents(state, step, random)) {
      if (notice.type === 'urssafSpawned' || notice.type === 'urssafEnded') seen.push(notice.type);
    }
    // Le joueur ignore le canard doré et les attaques : seul l'URSSOUF compte ici.
    if (state.events.active?.kind !== 'urssaf') state.events.active = null;
  }
  return seen;
}

/** Fait arriver un contrôle : programmé à 30 minutes (hasard 0), puis 30 minutes de jeu. */
function controlled(): GameState {
  const state = defendedState();
  run(state, URSSAF.minInterval + 1, () => 0);
  expect(state.events.active?.kind).toBe('urssaf');
  return state;
}

describe('arrivée du contrôle', () => {
  it('aucun contrôle avant le premier Pare-feu', () => {
    const state = createInitialState(T0);
    state.owned.antivirus = 10;
    expect(run(state, 3 * 3600, () => 0)).toEqual([]);
    expect(state.urssaf.nextIn).toBe(-1);
  });

  it('arrive entre 30 et 60 minutes de jeu après le premier Pare-feu', () => {
    const early = defendedState();
    expect(run(early, URSSAF.minInterval - 5, () => 0)).toEqual([]);
    expect(run(early, 10, () => 0)).toEqual(['urssafSpawned']);

    const late = defendedState();
    const almostOne = () => 0.999_999;
    expect(run(late, URSSAF.maxInterval - 5, almostOne)).toEqual([]);
    expect(run(late, 10, almostOne)).toEqual(['urssafSpawned']);
  });

  it('attend la fin d’un autre événement à l’écran', () => {
    const state = defendedState();
    state.urssaf.nextIn = 1;
    state.events.active = { kind: 'attack', attack: 'phishing', phase: 'playing' };
    for (let i = 0; i < 20; i++) tickEvents(state, 0.5, () => 0.5);
    expect(state.events.active?.kind).toBe('attack');
    expect(state.urssaf.penaltyLeft).toBe(0);
    expect(state.urssaf.nextIn).toBe(0);
  });

  it('bloque le canard doré et les attaques tant que l’avis est ouvert', () => {
    const state = controlled();
    const notices = [];
    for (let i = 0; i < 2 * 3600; i++) notices.push(...tickEvents(state, 1, () => 0));
    expect(notices.some((n) => n.type === 'goldenSpawned' || n.type === 'attackSpawned')).toBe(false);
    expect(state.events.active?.kind).toBe('urssaf');
  });
});

describe('le malus', () => {
  it('divise la production par deux dès l’arrivée du contrôle, avant même la fermeture de l’avis', () => {
    const state = controlled();
    expect(urssafRemaining(state)).toBeGreaterThan(URSSAF.penaltySeconds - 1);
    expect(productionPerSecond(state)).toBeCloseTo(RATE * 0.5, 9);
  });

  it('fermer l’avis ne l’annule pas', () => {
    const state = controlled();
    expect(dismissUrssaf(state)).toBe(true);
    expect(state.events.active).toBeNull();
    expect(productionPerSecond(state)).toBeCloseTo(RATE * 0.5, 9);
    expect(dismissUrssaf(state)).toBe(false);
  });

  it('dure 10 minutes de jeu, puis la production revient à la normale', () => {
    const state = controlled();
    dismissUrssaf(state);
    expect(run(state, URSSAF.penaltySeconds - 10, () => 0.5)).toEqual([]);
    expect(productionPerSecond(state)).toBeCloseTo(RATE * 0.5, 9);
    expect(run(state, 15, () => 0.5)).toEqual(['urssafEnded']);
    expect(urssafRemaining(state)).toBe(0);
    expect(productionPerSecond(state)).toBeCloseTo(RATE, 9);
  });
});

describe('impossible de s’en débarrasser', () => {
  it('un rechargement de la page garde le malus et le prochain contrôle', () => {
    const state = controlled();
    run(state, 60, () => 0.5);
    const left = state.urssaf.penaltyLeft;
    const next = state.urssaf.nextIn;
    const loaded = decodeSave(encodeSave(state, T0), T0);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.urssaf).toEqual({ nextIn: next, penaltyLeft: left });
    expect(productionPerSecond(loaded.state)).toBeCloseTo(RATE * 0.5, 9);
  });

  it('fermer le jeu ne le fait pas passer plus vite : il ne s’use qu’en jouant', () => {
    const state = controlled();
    const left = state.urssaf.penaltyLeft;
    const loaded = decodeSave(encodeSave(state, T0), T0 + 3 * 3600_000);
    if (!loaded.ok) throw new Error('sauvegarde refusée');
    applyAbsence(loaded.state, T0, T0 + 3 * 3600_000, 'closed');
    expect(loaded.state.urssaf.penaltyLeft).toBe(left);
  });

  it('revendre l’entreprise ne l’efface pas', () => {
    const state = controlled();
    state.totalEarnings = 5e9;
    expect(sellCompany(state)).toBeGreaterThan(0);
    expect(state.urssaf.penaltyLeft).toBeGreaterThan(URSSAF.penaltySeconds - 1);
  });
});

describe('sauvegarde', () => {
  it('une sauvegarde d’avant le contrôle (version 8) se charge sans malus', () => {
    const state = defendedState();
    const { urssaf: _urssaf, ...data } = toSaveData(state, T0);
    const result = decodeSave(protect(JSON.stringify({ ...data, version: 8 }), () => 0.5), T0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.urssaf).toEqual({ nextIn: -1, penaltyLeft: 0 });
    expect(result.state.owned).toEqual(state.owned);
  });

  it.each([
    ['un malus plus long que 10 minutes', { nextIn: 100, penaltyLeft: URSSAF.penaltySeconds + 1 }],
    ['un malus négatif', { nextIn: 100, penaltyLeft: -1 }],
    ['un prochain contrôle trop lointain', { nextIn: URSSAF.maxInterval + 1, penaltyLeft: 0 }],
    ['un texte au lieu d’un nombre', { nextIn: '10', penaltyLeft: 0 }],
    ['un contrôle absent', undefined],
  ])('refuse %s', (_label, urssaf) => {
    const data = { ...toSaveData(defendedState(), T0), urssaf };
    expect(fromSaveData(data, T0)).toEqual({ ok: false, error: 'donnees' });
  });
});
