/** Succès : conditions et déblocage. Logique pure. */
import { ACHIEVEMENTS, type AchievementDef, type AchievementId } from '../data/achievements.ts';
import { DEFENSE_IDS } from '../data/defenses.ts';
import { productionPerSecond } from './economy.ts';
import type { GameState } from './state.ts';

/** Progression vers un succès : valeur actuelle et objectif. */
export function achievementProgress(state: GameState, achievement: AchievementDef): { current: number; target: number } {
  const c = achievement.condition;
  switch (c.kind) {
    case 'stat':
      return { current: state.stats[c.stat], target: c.value };
    case 'totalEarnings':
      return { current: state.totalEarnings, target: c.value };
    case 'production':
      return { current: Math.max(state.stats.bestProduction, productionPerSecond(state)), target: c.value };
    case 'owned':
      return { current: state.owned[c.defense], target: c.value };
    case 'ownedEach':
      return { current: Math.min(...DEFENSE_IDS.map((id) => state.owned[id])), target: c.value };
    case 'ownedAny':
      return { current: Math.max(...DEFENSE_IDS.map((id) => state.owned[id])), target: c.value };
    case 'platinum':
      return { current: state.platinum, target: c.value };
  }
}

export function isAchievementMet(state: GameState, achievement: AchievementDef): boolean {
  const { current, target } = achievementProgress(state, achievement);
  return current >= target;
}

export function hasAchievement(state: GameState, id: AchievementId): boolean {
  return state.achievements.includes(id);
}

/** Débloque les succès dont la condition est remplie. Retourne ceux qui viennent d'être débloqués. */
export function checkAchievements(state: GameState): AchievementDef[] {
  const unlocked: AchievementDef[] = [];
  for (const achievement of ACHIEVEMENTS) {
    if (hasAchievement(state, achievement.id) || !isAchievementMet(state, achievement)) continue;
    state.achievements.push(achievement.id);
    unlocked.push(achievement);
  }
  return unlocked;
}
