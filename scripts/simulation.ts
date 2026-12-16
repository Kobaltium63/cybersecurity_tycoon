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
import { bulkPrice, clickValue, defenseProduction, isDefenseUnlocked, nextQuantityThreshold, productionMultiplier, productionPerSecond } from '../src/core/economy.ts';
import { advance, buy, click } from '../src/core/game.ts';
import { UPGRADES_BY_PRICE, buyUpgrade, clickShare, defenseUpgradeMultiplier, upgradeStatus } from '../src/core/upgrades.ts';
import { createInitialState, type GameState } from '../src/core/state.ts';
import { PRESTIGE_UNLOCK_EARNINGS } from '../src/data/balance.ts';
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
}

/** Mode du rythme visé de CLAUDE.md : sans améliorations ni succès. */
export const BASE_SIMULATION: SimulationOptions = { upgrades: false, achievements: false };
export const FULL_SIMULATION: SimulationOptions = { upgrades: true, achievements: true };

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
      } else {
        extra = cps * (upgrade.share - share) * production;
      }
      consider({ kind: 'upgrade', id: upgrade.id, remaining: 1 }, upgrade.price, extra);
    }
  }
  return best;
}

export function runSimulation(
  options: SimulationOptions = BASE_SIMULATION,
  maxDuration: number = SIMULATION_PLAYER.maxDurationSeconds,
): SimulationResult {
  const state = createInitialState(0);
  const milestones: Partial<Record<MilestoneId, number>> = {};
  const firstPurchase: Partial<Record<DefenseId, number>> = {};
  const step = SIMULATION_PLAYER.stepSeconds;
  const targets = Object.keys(SIMULATION_TARGETS) as MilestoneId[];
  let time = 0;
  let pendingClicks = 0;
  let plan: Plan | null = null;

  while (time < maxDuration) {
    // Les clics de cet intervalle, puis la production.
    pendingClicks += clicksPerSecond(time) * step;
    while (pendingClicks >= 1) {
      click(state);
      pendingClicks -= 1;
    }
    advance(state, step);
    time += step;

    if (milestones.prestige === undefined && state.totalEarnings >= PRESTIGE_UNLOCK_EARNINGS) {
      milestones.prestige = time;
    }

    // Achats : le joueur suit son plan, exemplaire par exemplaire.
    for (;;) {
      plan ??= choosePlan(state, time, options);
      if (!plan) break;
      if (plan.kind === 'upgrade') {
        const unlocked = (id: DefenseId) => isDefenseUnlocked(state, getDefense(id));
        if (!buyUpgrade(state, plan.id, unlocked)) break;
        plan = null;
        continue;
      }
      const result = buy(state, plan.id, 'x1');
      if (result.bought === 0) break;
      if (firstPurchase[plan.id] === undefined) {
        firstPurchase[plan.id] = time;
        if (plan.id !== 'stagiaire') milestones[plan.id] = time;
      }
      plan.remaining -= 1;
      if (plan.remaining <= 0) plan = null;
    }
    if (options.achievements) checkAchievements(state);

    if (targets.every((id) => milestones[id] !== undefined)) break;
  }

  return { milestones, firstPurchase, state, duration: time };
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
