import { describe, expect, it } from 'vitest';
import { clickValue, productionPerSecond } from '../../src/core/economy.ts';
import {
  activeRemaining,
  catchGoldenDuck,
  dismissUrssaf,
  effectRemaining,
  finishAttack,
  startAttack,
  tickEvents,
  type Random,
} from '../../src/core/events.ts';
import { advance } from '../../src/core/game.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { ATTACKS, EVENT_GAP_SECONDS, GOLDEN_DUCK } from '../../src/data/events.ts';
import { PARE_FEU, TEN_ANTIVIRUS } from './production.ts';

const T0 = 1_800_000_000_000;

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** 10 Antivirus et 1 Pare-feu. Les attaques sont actives. */
const RATE = TEN_ANTIVIRUS + PARE_FEU;
function defendedState(): GameState {
  const state = createInitialState(T0);
  state.owned.antivirus = 10;
  state.owned.pareFeu = 1;
  return state;
}

/** Avance l'horloge des événements par petits pas, comme la boucle de jeu. */
function run(state: GameState, seconds: number, random: Random, step = 0.25) {
  const notices = [];
  for (let t = 0; t < seconds; t += step) notices.push(...tickEvents(state, step, random));
  return notices;
}

describe('canard doré', () => {
  it('apparaît entre 3 et 6 minutes et reste visible 12 secondes', () => {
    const state = createInitialState(T0);
    const notices = run(state, 6 * 60 + 1, () => 0.5);
    const spawned = notices.findIndex((n) => n.type === 'goldenSpawned');
    expect(spawned).toBeGreaterThanOrEqual(0);
    // Avec un hasard de 0,5, il est programmé à 4 min 30.
    const state2 = createInitialState(T0);
    run(state2, 4 * 60 + 29, () => 0.5);
    expect(state2.events.active).toBeNull();
    run(state2, 2, () => 0.5);
    expect(state2.events.active?.kind).toBe('golden');
    expect(activeRemaining(state2)).toBeGreaterThan(GOLDEN_DUCK.visibleSeconds - 2);
    run(state2, GOLDEN_DUCK.visibleSeconds, () => 0.5);
    expect(state2.events.active).toBeNull();
  });

  it('attrapé, il multiplie production et clic par 5 pendant 30 secondes', () => {
    const state = defendedState();
    const before = productionPerSecond(state);
    const clickBefore = clickValue(state);
    state.events.active = { kind: 'golden', endsAt: state.events.clock + 12 };
    expect(catchGoldenDuck(state)).toBe(true);
    expect(state.events.active).toBeNull();
    expect(state.stats.goldenDucks).toBe(1);
    expect(productionPerSecond(state)).toBeCloseTo(before * 5);
    expect(clickValue(state)).toBeCloseTo(clickBefore * 5);
    expect(effectRemaining(state, 'golden')).toBe(30);

    // Pendant 10 secondes : production × 5.
    advance(state, 10);
    expect(state.money).toBeCloseTo(RATE * 5 * 10);

    run(state, 30, () => 0.99);
    expect(effectRemaining(state, 'golden')).toBe(0);
    expect(productionPerSecond(state)).toBeCloseTo(before);
  });

  it('ne peut pas être attrapé quand il n’est pas à l’écran', () => {
    const state = defendedState();
    expect(catchGoldenDuck(state)).toBe(false);
    expect(state.stats.goldenDucks).toBe(0);
  });
});

describe('cyberattaques', () => {
  it('ne commencent qu’après l’achat du premier Pare-feu', () => {
    const state = createInitialState(T0);
    state.owned.antivirus = 10;
    const notices = run(state, 30 * 60, seeded(1));
    expect(notices.some((n) => n.type === 'attackSpawned')).toBe(false);
    expect(notices.some((n) => n.type === 'goldenSpawned')).toBe(true);
    state.owned.pareFeu = 1;
    const later = run(state, 30 * 60, seeded(2));
    expect(later.some((n) => n.type === 'attackSpawned')).toBe(true);
  });

  it('surviennent toutes les 1 min 30 à 3 minutes', () => {
    expect(ATTACKS.minInterval).toBe(90);
    expect(ATTACKS.maxInterval).toBe(3 * 60);
    // Avec un hasard de 0,5, la première attaque est programmée à 2 min 15
    // (aucun canard doré avant 4 min 30 avec ce même hasard).
    const state = defendedState();
    run(state, 135 - 1, () => 0.5);
    expect(state.events.active).toBeNull();
    run(state, 2, () => 0.5);
    expect(state.events.active?.kind).toBe('attack');
  });

  it('ignorée pendant 30 secondes, l’attaque disparaît sans effet', () => {
    const state = defendedState();
    state.events.active = { kind: 'attack', attack: 'ddos', phase: 'warning', endsAt: state.events.clock + ATTACKS.warningSeconds };
    const money = state.money;
    const notices = run(state, ATTACKS.warningSeconds + 0.5, () => 0.99);
    expect(notices).toContainEqual({ type: 'attackIgnored', attack: 'ddos' });
    expect(state.events.active).toBeNull();
    expect(state.money).toBe(money);
    expect(state.events.effects).toHaveLength(0);
  });

  it('réussite : gain de 45 secondes de production (sans bonus temporaire)', () => {
    const state = defendedState();
    state.events.effects.push({ kind: 'golden', endsAt: 1e9, productionMultiplier: 5, clickMultiplier: 5 });
    state.events.active = { kind: 'attack', attack: 'phishing', phase: 'warning', endsAt: 30 };
    expect(startAttack(state)).toBe('phishing');
    expect(state.events.active).toEqual({ kind: 'attack', attack: 'phishing', phase: 'playing' });
    const gain = finishAttack(state, 'success');
    expect(gain).toBeCloseTo(RATE * 45);
    expect(state.money).toBeCloseTo(RATE * 45);
    expect(state.stats.attacksWon).toBe(1);
    expect(state.events.active).toBeNull();
  });

  it('échec : production −50 % pendant 2 minutes, sans rien perdre', () => {
    const state = defendedState();
    state.money = 1000;
    state.events.active = { kind: 'attack', attack: 'ransomware', phase: 'warning', endsAt: 30 };
    startAttack(state);
    expect(finishAttack(state, 'failure')).toBe(0);
    expect(state.money).toBe(1000);
    expect(state.owned.antivirus).toBe(10);
    expect(state.stats.attacksLost).toBe(1);
    expect(productionPerSecond(state)).toBeCloseTo(RATE * 0.5);
    expect(effectRemaining(state, 'attackPenalty')).toBe(ATTACKS.failureSeconds);
    run(state, ATTACKS.failureSeconds + 0.5, () => 0.99);
    expect(productionPerSecond(state)).toBeCloseTo(RATE);
  });

  it('abandon : l’attaque disparaît sans effet', () => {
    const state = defendedState();
    state.events.active = { kind: 'attack', attack: 'ddos', phase: 'warning', endsAt: 30 };
    startAttack(state);
    expect(finishAttack(state, 'abandon')).toBe(0);
    expect(state.events.active).toBeNull();
    expect(state.events.effects).toHaveLength(0);
    expect(state.stats.attacksWon + state.stats.attacksLost).toBe(0);
  });

  it('une attaque en cours de mini-jeu n’expire pas', () => {
    const state = defendedState();
    state.events.active = { kind: 'attack', attack: 'ddos', phase: 'warning', endsAt: 1 };
    startAttack(state);
    run(state, 120, () => 0.01);
    expect(state.events.active).toEqual({ kind: 'attack', attack: 'ddos', phase: 'playing' });
  });

  it('on ne peut pas lancer un mini-jeu sans attaque', () => {
    const state = defendedState();
    expect(startAttack(state)).toBeNull();
    expect(finishAttack(state, 'success')).toBe(0);
    expect(state.money).toBe(0);
  });
});

describe('deux événements ne se chevauchent jamais', () => {
  for (const seed of [1, 7, 42, 2024]) {
    it(`8 heures de jeu simulées (graine ${seed})`, () => {
      const state = defendedState();
      const random = seeded(seed);
      let shown: 'golden' | 'attack' | 'urssaf' | null = null;
      let endedAt = -Infinity;
      let spawns = 0;
      let controls = 0;
      const step = 0.5;
      for (let t = 0; t < 8 * 3600; t += step) {
        for (const notice of tickEvents(state, step, random)) {
          if (notice.type === 'goldenSpawned' || notice.type === 'attackSpawned' || notice.type === 'urssafSpawned') {
            // Aucun autre événement à l'écran, et une pause depuis le précédent.
            expect(shown).toBeNull();
            expect(state.events.clock - endedAt).toBeGreaterThanOrEqual(EVENT_GAP_SECONDS);
            shown = notice.type === 'goldenSpawned' ? 'golden' : notice.type === 'attackSpawned' ? 'attack' : 'urssaf';
            spawns += 1;
            if (notice.type === 'urssafSpawned') controls += 1;
          } else if (notice.type === 'goldenMissed' || notice.type === 'attackIgnored') {
            shown = null;
            endedAt = state.events.clock;
          }
        }
        const active = state.events.active;
        // Le joueur attrape parfois le canard et joue parfois l'attaque (qui dure alors 20 s).
        if (active?.kind === 'golden' && random() < 0.01) {
          catchGoldenDuck(state);
          shown = null;
          endedAt = state.events.clock;
        }
        if (active?.kind === 'attack' && active.phase === 'warning' && random() < 0.02) startAttack(state);
        if (active?.kind === 'attack' && active.phase === 'playing' && random() < 0.025) {
          finishAttack(state, random() < 0.5 ? 'success' : 'failure');
          shown = null;
          endedAt = state.events.clock;
        }
        // L'avis de l'URSSOUF reste ouvert jusqu'à ce que le joueur le ferme (ici, ~10 s).
        if (active?.kind === 'urssaf' && random() < 0.05) {
          dismissUrssaf(state);
          shown = null;
          endedAt = state.events.clock;
        }
      }
      // Sur 8 heures : au moins une soixantaine d'événements, canards et attaques confondus,
      // dont 8 à 16 contrôles de l'URSSOUF (un toutes les 30 à 60 minutes).
      expect(spawns).toBeGreaterThan(60);
      expect(controls).toBeGreaterThanOrEqual(7);
      expect(controls).toBeLessThanOrEqual(16);
    });
  }

  it('un canard doré dû pendant une attaque attend la fin de celle-ci', () => {
    const state = defendedState();
    run(state, 1, () => 0); // programme canard à 3 min et attaque à 4 min
    state.events.active = { kind: 'attack', attack: 'phishing', phase: 'warning', endsAt: 0 };
    startAttack(state);
    run(state, 10 * 60, () => 0);
    expect(state.events.active?.kind).toBe('attack');
    finishAttack(state, 'success');
    run(state, EVENT_GAP_SECONDS - 1, () => 0);
    expect(state.events.active).toBeNull();
    run(state, 1.5, () => 0);
    expect(state.events.active?.kind).toBe('golden');
  });
});
