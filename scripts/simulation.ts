/**
 * Simulation d'équilibrage : rejoue une partie avec le vrai code du jeu.
 *
 * Le joueur simulé clique 3 fois par seconde pendant 30 minutes, puis une fois toutes
 * les 2 secondes. Il « achète toujours au mieux » : pour chaque achat possible, il calcule
 * le temps d'attente avant de pouvoir le payer, plus le temps pour qu'il soit remboursé
 * par la production qu'il rapporte, et choisit le plus court. Il regarde aussi l'achat
 * groupé jusqu'au prochain bonus de quantité quand il ne manque que quelques exemplaires.
 *
 * Le rythme visé de CLAUDE.md ne compte ni les améliorations ni les succès : c'est le mode
 * « base ». Le mode « complet » les ajoute, pour suivre l'équilibrage des étapes suivantes.
 */
import { checkAchievements } from '../src/core/achievements.ts';
import { canStartContract, completeContractsIfDone, contractPrice, contractSlots, startContract } from '../src/core/contracts.ts';
import { catchGoldenDuck, dismissUrssaf, finishAttack, startAttack, tickEvents, type Random } from '../src/core/events.ts';
import { baseProductionPerSecond, bulkPrice, clickValue, defenseProduction, isDefenseUnlocked, nextQuantityThreshold, productionMultiplier, productionPerSecond } from '../src/core/economy.ts';
import { advance, buy, click } from '../src/core/game.ts';
import { UPGRADES_BY_PRICE, buyUpgrade, clickShare, defenseUpgradeMultiplier, upgradeStatus } from '../src/core/upgrades.ts';
import { platinumForEarnings, sellCompany } from '../src/core/prestige.ts';
import { createInitialState, type GameState } from '../src/core/state.ts';
import { PRESTIGE_UNLOCK_EARNINGS } from '../src/data/balance.ts';
import { CONTRACTS } from '../src/data/contracts.ts';
import { DEFENSES, getDefense, type DefenseId } from '../src/data/defenses.ts';
import type { UpgradeId } from '../src/data/upgrades.ts';
import { SIMULATION_PLAYER, SIMULATION_TARGETS, SIMULATION_TOLERANCE, type MilestoneId } from '../src/data/simulation.ts';

export interface SimulationResult {
  /** Temps (en secondes) auquel chaque étape a été atteinte. */
  milestones: Partial<Record<MilestoneId, number>>;
  /** Temps du premier achat de chaque défense. */
  firstPurchase: Partial<Record<DefenseId, number>>;
  /** État final. */
  state: GameState;
  duration: number;
}

export interface SimulationOptions {
  /** Le joueur achète aussi les améliorations. */
  upgrades: boolean;
  /** Les succès se débloquent et donnent leur bonus. */
  achievements: boolean;
  /** Canards dorés et cyberattaques (étape 3). */
  events?: boolean;
  /** Contrats clients (étape 3). */
  contracts?: boolean;
}

/** Mode du rythme visé de CLAUDE.md : sans améliorations ni succès. */
export const BASE_SIMULATION: SimulationOptions = { upgrades: false, achievements: false };
/** Avec les améliorations et les succès (étape 2). */
export const STEP2_SIMULATION: SimulationOptions = { upgrades: true, achievements: true };
/** Avec tous les bonus : améliorations, succès, événements et contrats. */
export const FULL_SIMULATION: SimulationOptions = { upgrades: true, achievements: true, events: true, contracts: true };

/** Réactions du joueur simulé face aux événements. */
export const SIMULATED_REACTIONS = {
  /** Secondes avant d'attraper le canard doré. */
  goldenDelay: 2,
  /** Secondes avant de lancer le mini-jeu d'une attaque. */
  attackDelay: 3,
  /** Durée d'un mini-jeu. */
  minigameSeconds: 10,
  /** Secondes avant de fermer l'avis de contrôle de l'URSSOUF (le malus continue). */
  urssafDelay: 3,
} as const;

/** Hasard reproductible (mulberry32), pour que la simulation donne toujours le même résultat. */
export function seededRandom(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

type Plan = { kind: 'defense'; id: DefenseId; remaining: number } | { kind: 'upgrade'; id: UpgradeId; remaining: number };

function clicksPerSecond(time: number): number {
  const p = SIMULATION_PLAYER;
  return time < p.activeDurationSeconds ? p.activeClicksPerSecond : p.idleClicksPerSecond;
}

function choosePlan(state: GameState, time: number, options: SimulationOptions): Plan | null {
  const cps = clicksPerSecond(time);
  const production = productionPerSecond(state);
  const share = clickShare(state);
  const income = production + cps * clickValue(state);
  const multiplier = productionMultiplier(state);
  let best: Plan | null = null;
  let bestScore = Infinity;
  const consider = (plan: Plan, price: number, extraIncome: number) => {
    if (!(extraIncome > 0)) return;
    const score = Math.max(0, price - state.money) / income + price / extraIncome;
    if (score < bestScore) {
      bestScore = score;
      best = plan;
    }
  };
  for (const def of DEFENSES) {
    if (!isDefenseUnlocked(state, def)) continue;
    const owned = state.owned[def.id];
    const counts = [1];
    const toThreshold = nextQuantityThreshold(owned) - owned;
    if (toThreshold > 1 && toThreshold <= SIMULATION_PLAYER.thresholdLookahead) counts.push(toThreshold);
    const upgradeMultiplier = defenseUpgradeMultiplier(state, def.id);
    for (const count of counts) {
      const price = bulkPrice(def, owned, count);
      const extra = (defenseProduction(def, owned + count) - defenseProduction(def, owned)) * upgradeMultiplier * multiplier;
      // Chaque mini-canard produit en plus augmente aussi la valeur des clics.
      consider({ kind: 'defense', id: def.id, remaining: count }, price, extra * (1 + cps * share));
    }
  }
  if (options.upgrades) {
    const unlocked = (id: DefenseId) => isDefenseUnlocked(state, getDefense(id));
    for (const upgrade of UPGRADES_BY_PRICE) {
      if (upgradeStatus(state, upgrade, unlocked) !== 'available') continue;
      let extra: number;
      if (upgrade.kind === 'defense') {
        const def = getDefense(upgrade.defense);
        const current = defenseProduction(def, state.owned[def.id]) * defenseUpgradeMultiplier(state, def.id) * multiplier;
        extra = current * (upgrade.multiplier - 1) * (1 + cps * share);
      } else if (upgrade.kind === 'global') {
        extra = production * (upgrade.multiplier - 1) * (1 + cps * share);
      } else {
        extra = cps * (upgrade.share - share) * production;
      }
      consider({ kind: 'upgrade', id: upgrade.id, remaining: 1 }, upgrade.price, extra);
    }
  }
  return best;
}

/** Point de départ d'une partie suivante : ce que le joueur garde après une revente. */
export interface SimulationStart {
  platinum: number;
  totalEarnings: number;
  achievements: GameState['achievements'];
}

/**
 * Un joueur simulé et sa partie. `step` fait avancer le jeu d'un pas de temps : clics,
 * production, événements, contrats, achats. Partagé par la simulation du rythme visé et
 * par la longue session (plusieurs heures avec reventes).
 */
class SimulatedPlayer {
  readonly state: GameState;
  private readonly options: SimulationOptions;
  private readonly random: Random;
  private pendingClicks = 0;
  private plan: Plan | null = null;
  /** Moment où l'événement à l'écran (ou le mini-jeu en cours) a commencé. */
  private eventSince = 0;
  private lastActive: GameState['events']['active'] = null;
  /** Appelé au premier achat de chaque défense pendant la partie en cours. */
  onFirstPurchase: (id: DefenseId) => void = () => undefined;

  constructor(state: GameState, options: SimulationOptions, random: Random) {
    this.state = state;
    this.options = options;
    this.random = random;
  }

  /** Repart d'une partie neuve (après une revente). */
  resetRun(): void {
    this.plan = null;
    this.lastActive = null;
  }

  /** `time` : secondes écoulées depuis le début de la session (règle le rythme des clics). */
  step(time: number, step: number): void {
    const { state, options } = this;
    // Les clics de cet intervalle, puis la production.
    this.pendingClicks += clicksPerSecond(time) * step;
    while (this.pendingClicks >= 1) {
      click(state);
      this.pendingClicks -= 1;
    }
    advance(state, step);
    const now = time + step;

    if (options.events) {
      tickEvents(state, step, this.random);
      const active = state.events.active;
      if (active !== this.lastActive) {
        this.eventSince = now;
        this.lastActive = active;
      }
      const waited = now - this.eventSince;
      if (active?.kind === 'golden' && waited >= SIMULATED_REACTIONS.goldenDelay) catchGoldenDuck(state);
      else if (active?.kind === 'attack' && active.phase === 'warning' && waited >= SIMULATED_REACTIONS.attackDelay) startAttack(state);
      else if (active?.kind === 'attack' && active.phase === 'playing' && waited >= SIMULATED_REACTIONS.minigameSeconds) {
        finishAttack(state, 'success');
      } else if (active?.kind === 'urssaf' && waited >= SIMULATED_REACTIONS.urssafDelay) dismissUrssaf(state);
      if (state.events.active !== active) this.eventSince = now;
      this.lastActive = state.events.active;
    }

    if (options.contracts) {
      const ms = now * 1000;
      completeContractsIfDone(state, ms);
      // Le joueur reprend aussitôt le contrat qui rapporte le plus par minute.
      while (state.contracts.length < contractSlots(state)) {
        const best = CONTRACTS.filter((c) => canStartContract(state, c) && !state.contracts.some((a) => a.id === c.id)).sort(
          (x, y) => contractValue(state, y) - contractValue(state, x),
        )[0];
        if (!best || contractValue(state, best) <= 0 || !startContract(state, best.id, ms)) break;
      }
    }

    // Achats : le joueur suit son plan, exemplaire par exemplaire.
    for (;;) {
      this.plan ??= choosePlan(state, now, options);
      const plan = this.plan;
      if (!plan) break;
      if (plan.kind === 'upgrade') {
        const unlocked = (id: DefenseId) => isDefenseUnlocked(state, getDefense(id));
        if (!buyUpgrade(state, plan.id, unlocked)) break;
        this.plan = null;
        continue;
      }
      const first = state.owned[plan.id] === 0;
      const result = buy(state, plan.id, 'x1');
      if (result.bought === 0) break;
      if (first) this.onFirstPurchase(plan.id);
      plan.remaining -= 1;
      if (plan.remaining <= 0) this.plan = null;
    }
    if (options.achievements) checkAchievements(state);
  }
}

/**
 * Intérêt d'un contrat pour le joueur simulé : mini-canards gagnés par seconde de contrat,
 * prix déduit. Un contrat qui coûte plus qu'il ne rapporte vaut moins que zéro.
 */
function contractValue(state: GameState, contract: (typeof CONTRACTS)[number]): number {
  const reward = baseProductionPerSecond(state) * contract.rewardSeconds;
  return (reward - contractPrice(state, contract)) / contract.durationSeconds;
}

export function runSimulation(
  options: SimulationOptions = BASE_SIMULATION,
  maxDuration: number = SIMULATION_PLAYER.maxDurationSeconds,
  start?: SimulationStart,
): SimulationResult {
  const state = createInitialState(0);
  if (start) {
    state.platinum = start.platinum;
    state.totalEarnings = start.totalEarnings;
    state.achievements = [...start.achievements];
    state.stats.prestiges = 1;
  }
  const milestones: Partial<Record<MilestoneId, number>> = {};
  const firstPurchase: Partial<Record<DefenseId, number>> = {};
  const step = SIMULATION_PLAYER.stepSeconds;
  const targets = Object.keys(SIMULATION_TARGETS) as MilestoneId[];
  const player = new SimulatedPlayer(state, options, seededRandom(2026));
  let time = 0;
  player.onFirstPurchase = (id) => {
    if (firstPurchase[id] !== undefined) return;
    firstPurchase[id] = time + step;
    if (id !== 'stagiaire') milestones[id] = time + step;
  };

  while (time < maxDuration) {
    player.step(time, step);
    time += step;
    if (milestones.prestige === undefined && state.totalEarnings >= PRESTIGE_UNLOCK_EARNINGS) milestones.prestige = time;
    if (targets.every((id) => milestones[id] !== undefined)) break;
  }

  return { milestones, firstPurchase, state, duration: time };
}

/** Production relevée pendant une longue session. */
export interface LongPlayCheckpoint {
  /** Secondes de jeu depuis le tout début. */
  time: number;
  /** Production à cet instant, sans bonus temporaires. */
  production: number;
  /** Meilleure production atteinte jusque-là, sans bonus temporaires. */
  best: number;
  platinum: number;
  prestiges: number;
}

export interface LongPlayResult {
  checkpoints: LongPlayCheckpoint[];
  /** Moments des reventes, en secondes de jeu. */
  prestigeTimes: number[];
  /** Premier achat de chaque défense pendant toute la session, en secondes de jeu. */
  firstPurchase: Partial<Record<DefenseId, number>>;
  state: GameState;
}

/**
 * Longue session : le même joueur joue sans s'arrêter et revend son entreprise dès qu'une
 * revente lui rapporterait au moins autant de canards de platine qu'il en a déjà (au moins
 * PRESTIGE_RULE.minGain). On relève la production aux moments demandés.
 */
export function runLongPlay(checkpointTimes: readonly number[], options: SimulationOptions = FULL_SIMULATION): LongPlayResult {
  const state = createInitialState(0);
  const player = new SimulatedPlayer(state, options, seededRandom(2026));
  const step = SIMULATION_PLAYER.longPlayStepSeconds;
  const end = Math.max(...checkpointTimes);
  const pending = [...checkpointTimes].sort((a, b) => a - b);
  const checkpoints: LongPlayCheckpoint[] = [];
  const prestigeTimes: number[] = [];
  const firstPurchase: Partial<Record<DefenseId, number>> = {};
  let time = 0;
  let best = 0;
  player.onFirstPurchase = (id) => {
    firstPurchase[id] ??= time + step;
  };
  while (time < end) {
    player.step(time, step);
    time += step;
    best = Math.max(best, baseProductionPerSecond(state));
    const gain = platinumForEarnings(state.totalEarnings) - state.platinum;
    if (gain >= Math.max(SIMULATION_PLAYER.prestigeMinGain, state.platinum) && sellCompany(state) > 0) {
      player.resetRun();
      prestigeTimes.push(time);
    }
    while (pending.length > 0 && time >= (pending[0] ?? Infinity)) {
      pending.shift();
      checkpoints.push({ time, production: baseProductionPerSecond(state), best, platinum: state.platinum, prestiges: state.stats.prestiges });
    }
  }
  return { checkpoints, prestigeTimes, firstPurchase, state };
}

export interface CampaignResult {
  first: SimulationResult;
  /** Canards de platine reçus en revendant à la fin de la première partie. */
  platinum: number;
  second: SimulationResult;
}

/**
 * Deux parties de suite : le joueur revend son entreprise une fois le Datacenter acheté,
 * puis rejoue avec ses canards de platine et ses succès.
 */
export function runCampaign(options: SimulationOptions = FULL_SIMULATION): CampaignResult {
  const first = runSimulation(options);
  const platinum = platinumForEarnings(first.state.totalEarnings);
  const second = runSimulation(options, SIMULATION_PLAYER.maxDurationSeconds, {
    platinum,
    totalEarnings: first.state.totalEarnings,
    achievements: first.state.achievements,
  });
  return { first, platinum, second };
}

export interface MilestoneComparison {
  id: MilestoneId;
  target: number;
  actual: number | undefined;
  /** Écart relatif : +0,10 = 10 % plus lent que visé. */
  gap: number | undefined;
  withinTolerance: boolean;
}

export function compareWithTargets(result: SimulationResult): MilestoneComparison[] {
  return (Object.entries(SIMULATION_TARGETS) as [MilestoneId, number][]).map(([id, target]) => {
    const actual = result.milestones[id];
    const gap = actual === undefined ? undefined : actual / target - 1;
    return { id, target, actual, gap, withinTolerance: gap !== undefined && Math.abs(gap) <= SIMULATION_TOLERANCE };
  });
}
