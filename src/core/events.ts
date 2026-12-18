/**
 * Canard doré, cyberattaques et contrôle de l'URSSOUF. Logique pure : le temps (dt) et le hasard (random) sont
 * passés en paramètres.
 *
 * Règle centrale : un seul événement à la fois. Si un événement est dû pendant qu'un autre
 * est à l'écran, il attend que le premier soit terminé, plus une courte pause.
 */
import { ATTACKS, ATTACK_KINDS, EVENT_GAP_SECONDS, GOLDEN_DUCK, URSSAF, type AttackKind } from '../data/events.ts';
import { PERK_GOLDEN_EFFECT_SECONDS, PERK_GOLDEN_FREQUENCY } from '../data/prestige.ts';
import { baseProductionPerSecond } from './economy.ts';
import { earn } from './game.ts';
import { hasPerk } from './prestige.ts';
import type { GameState } from './state.ts';

export type Random = () => number;

export type EventNotice =
  | { type: 'goldenSpawned' }
  | { type: 'goldenMissed' }
  | { type: 'attackSpawned'; attack: AttackKind }
  | { type: 'attackIgnored'; attack: AttackKind }
  | { type: 'effectEnded'; kind: 'golden' | 'attackPenalty' }
  | { type: 'urssafSpawned' }
  | { type: 'urssafEnded' };

function between(random: Random, min: number, max: number): number {
  return min + random() * (max - min);
}

/** Délai avant le prochain canard doré : 3 à 6 minutes, deux fois moins avec l'avantage de prestige. */
function goldenDelay(state: GameState, random: Random): number {
  const frequency = hasPerk(state, 'goldenFrequency') ? PERK_GOLDEN_FREQUENCY : 1;
  return between(random, GOLDEN_DUCK.minInterval, GOLDEN_DUCK.maxInterval) / frequency;
}

/** Les attaques commencent après l'achat du premier Pare-feu. */
export function attacksEnabled(state: GameState): boolean {
  return state.owned.pareFeu > 0;
}

function urssafDelay(random: Random): number {
  return between(random, URSSAF.minInterval, URSSAF.maxInterval);
}

function endActive(state: GameState): void {
  state.events.active = null;
  state.events.lastEventEndedAt = state.events.clock;
}

/** Fait avancer l'horloge des événements. À appeler seulement quand le jeu est visible. */
export function tickEvents(state: GameState, seconds: number, random: Random): EventNotice[] {
  const events = state.events;
  const notices: EventNotice[] = [];
  if (!(seconds > 0)) return notices;
  events.clock += seconds;
  const now = events.clock;

  // Effets terminés.
  const still = events.effects.filter((effect) => effect.endsAt > now);
  for (const effect of events.effects) if (effect.endsAt <= now) notices.push({ type: 'effectEnded', kind: effect.kind });
  events.effects = still;

  // Malus de l'URSSOUF : il ne s'use que pendant le temps de jeu ouvert.
  const urssaf = state.urssaf;
  if (urssaf.penaltyLeft > 0) {
    urssaf.penaltyLeft = Math.max(0, urssaf.penaltyLeft - seconds);
    if (urssaf.penaltyLeft === 0) notices.push({ type: 'urssafEnded' });
  }

  // Événement à l'écran qui expire sans réaction du joueur.
  const active = events.active;
  if (active?.kind === 'golden' && now >= active.endsAt) {
    endActive(state);
    notices.push({ type: 'goldenMissed' });
  } else if (active?.kind === 'attack' && active.phase === 'warning' && now >= active.endsAt) {
    endActive(state);
    notices.push({ type: 'attackIgnored', attack: active.attack });
  }

  // Programmation des prochains événements.
  if (events.nextGoldenAt < 0) events.nextGoldenAt = now + goldenDelay(state, random);
  if (events.nextAttackAt < 0 && attacksEnabled(state)) {
    events.nextAttackAt = now + between(random, ATTACKS.minInterval, ATTACKS.maxInterval);
  }
  // Le prochain contrôle se rapproche dès le premier Pare-feu, même pendant un autre événement.
  if (attacksEnabled(state)) {
    if (urssaf.nextIn < 0) urssaf.nextIn = urssafDelay(random);
    else urssaf.nextIn = Math.max(0, urssaf.nextIn - seconds);
  }

  // Un nouvel événement seulement si aucun n'est en cours, après une courte pause.
  if (events.active === null && now >= events.lastEventEndedAt + EVENT_GAP_SECONDS) {
    if (now >= events.nextGoldenAt) {
      events.active = { kind: 'golden', endsAt: now + GOLDEN_DUCK.visibleSeconds };
      events.nextGoldenAt = now + goldenDelay(state, random);
      notices.push({ type: 'goldenSpawned' });
    } else if ((urssaf.nextIn === 0 && attacksEnabled(state)) || (events.urssafAt >= 0 && now >= events.urssafAt)) {
      // Le malus commence tout de suite, avant même que le joueur ferme l'avis.
      events.active = { kind: 'urssaf' };
      events.urssafAt = -1;
      urssaf.penaltyLeft = URSSAF.penaltySeconds;
      urssaf.nextIn = urssafDelay(random);
      notices.push({ type: 'urssafSpawned' });
    } else if (events.nextAttackAt >= 0 && now >= events.nextAttackAt && attacksEnabled(state)) {
      const attack = ATTACK_KINDS[Math.min(ATTACK_KINDS.length - 1, Math.floor(random() * ATTACK_KINDS.length))] ?? 'phishing';
      events.active = { kind: 'attack', attack, phase: 'warning', endsAt: now + ATTACKS.warningSeconds };
      events.nextAttackAt = now + between(random, ATTACKS.minInterval, ATTACKS.maxInterval);
      notices.push({ type: 'attackSpawned', attack });
    }
  }
  return notices;
}

/** Le joueur attrape le canard doré : tous les gains ×5 pendant 30 secondes. */
export function catchGoldenDuck(state: GameState): boolean {
  const events = state.events;
  if (events.active?.kind !== 'golden') return false;
  endActive(state);
  // Un nouveau canard doré remplace le bonus en cours au lieu de s'y ajouter.
  events.effects = events.effects.filter((effect) => effect.kind !== 'golden');
  events.effects.push({
    kind: 'golden',
    // Avantage à 100 millions de canards de platine : le bonus dure deux fois plus longtemps.
    endsAt: events.clock + (hasPerk(state, 'goldenLonger') ? PERK_GOLDEN_EFFECT_SECONDS : GOLDEN_DUCK.effectSeconds),
    productionMultiplier: GOLDEN_DUCK.multiplier,
    clickMultiplier: GOLDEN_DUCK.multiplier,
  });
  state.stats.goldenDucks += 1;
  return true;
}

/**
 * Versement exceptionnel : un contrôle de l'URSSOUF arrive dans quelques secondes, même avant
 * le premier Pare-feu. Comme les autres, il attend la fin d'un événement en cours.
 */
export function exceptionalPayment(state: GameState): void {
  state.events.urssafAt = state.events.clock + URSSAF.requestDelaySeconds;
}

/** Le joueur ferme l'avis de contrôle de l'URSSOUF. Le malus, lui, continue. */
export function dismissUrssaf(state: GameState): boolean {
  if (state.events.active?.kind !== 'urssaf') return false;
  endActive(state);
  return true;
}

/** Secondes de jeu restantes du malus de l'URSSOUF, ou 0. */
export function urssafRemaining(state: GameState): number {
  return state.urssaf.penaltyLeft;
}

/** Le joueur lance le mini-jeu de l'attaque affichée. */
export function startAttack(state: GameState): AttackKind | null {
  const active = state.events.active;
  if (active?.kind !== 'attack' || active.phase !== 'warning') return null;
  state.events.active = { kind: 'attack', attack: active.attack, phase: 'playing' };
  return active.attack;
}

export type AttackOutcome = 'success' | 'failure' | 'abandon';

/**
 * Fin du mini-jeu. Réussite : 45 secondes de production. Échec : production −50 %
 * pendant 2 minutes. Abandon : l'attaque disparaît sans effet. Retourne le gain.
 */
export function finishAttack(state: GameState, outcome: AttackOutcome): number {
  const active = state.events.active;
  if (active?.kind !== 'attack' || active.phase !== 'playing') return 0;
  endActive(state);
  if (outcome === 'success') {
    const gain = baseProductionPerSecond(state) * ATTACKS.successRewardSeconds;
    earn(state, gain);
    state.stats.attacksWon += 1;
    return gain;
  }
  if (outcome === 'failure') {
    state.stats.attacksLost += 1;
    // Avantage à 100 milliards de canards de platine : une attaque ratée ne coûte plus rien.
    if (hasPerk(state, 'attackShield')) return 0;
    const events = state.events;
    events.effects = events.effects.filter((effect) => effect.kind !== 'attackPenalty');
    events.effects.push({
      kind: 'attackPenalty',
      endsAt: events.clock + ATTACKS.failureSeconds,
      productionMultiplier: ATTACKS.failureProductionMultiplier,
      clickMultiplier: 1,
    });
  }
  return 0;
}

/** Secondes restantes d'un effet, ou 0. */
export function effectRemaining(state: GameState, kind: 'golden' | 'attackPenalty'): number {
  const effect = state.events.effects.find((e) => e.kind === kind);
  return effect ? Math.max(0, effect.endsAt - state.events.clock) : 0;
}

/** Secondes restantes avant qu'un événement à l'écran disparaisse, ou 0. */
export function activeRemaining(state: GameState): number {
  const active = state.events.active;
  if (!active || !('endsAt' in active)) return 0;
  return Math.max(0, active.endsAt - state.events.clock);
}
