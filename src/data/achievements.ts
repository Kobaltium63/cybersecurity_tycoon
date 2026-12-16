/**
 * Les 30 succès. Chacun donne +1 % de production. Les noms sont dans src/i18n/fr.ts,
 * les descriptions sont construites à partir de la condition.
 */
import type { DefenseId } from './defenses.ts';

/** Bonus de production par succès débloqué. */
export const ACHIEVEMENT_BONUS = 0.01;

/** Statistiques qui peuvent servir de condition. */
export type CountedStat = 'clicks' | 'upgradesBought' | 'offlineReturns' | 'exports';

export type AchievementCondition =
  | { readonly kind: 'stat'; readonly stat: CountedStat; readonly value: number }
  | { readonly kind: 'totalEarnings'; readonly value: number }
  | { readonly kind: 'production'; readonly value: number }
  | { readonly kind: 'owned'; readonly defense: DefenseId; readonly value: number }
  | { readonly kind: 'ownedEach'; readonly value: number }
  | { readonly kind: 'ownedAny'; readonly value: number };

export interface AchievementDef {
  readonly id: string;
  readonly condition: AchievementCondition;
}

const stat = (id: string, s: CountedStat, value: number): AchievementDef => ({ id, condition: { kind: 'stat', stat: s, value } });
const earned = (id: string, value: number): AchievementDef => ({ id, condition: { kind: 'totalEarnings', value } });
const production = (id: string, value: number): AchievementDef => ({ id, condition: { kind: 'production', value } });
const first = (id: string, defense: DefenseId): AchievementDef => ({ id, condition: { kind: 'owned', defense, value: 1 } });

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  stat('premierCoinCoin', 'clicks', 1),
  stat('doigtAgile', 'clicks', 100),
  stat('tendinite', 'clicks', 1_000),
  stat('clicMaster', 'clicks', 10_000),

  earned('argentDePoche', 100),
  earned('petiteEntreprise', 10_000),
  earned('millionnaire', 1_000_000),
  earned('centMillions', 100_000_000),
  earned('milliardaire', 10_000_000_000),
  earned('billionnaire', 1_000_000_000_000),

  production('goutteAGoutte', 10),
  production('robinet', 1_000),
  production('cascade', 100_000),
  production('raz', 10_000_000),

  first('premierStagiaire', 'stagiaire'),
  first('premierAntivirus', 'antivirus'),
  first('premierPareFeu', 'pareFeu'),
  first('premierAnalyste', 'analysteSoc'),
  first('premierPentester', 'pentester'),
  first('premierHoneypot', 'honeypot'),
  first('premiereIa', 'iaDetection'),
  first('premierDatacenter', 'datacenter'),

  { id: 'defenseEnProfondeur', condition: { kind: 'ownedEach', value: 1 } },
  { id: 'collectionneur', condition: { kind: 'ownedEach', value: 25 } },
  { id: 'centurion', condition: { kind: 'ownedAny', value: 100 } },

  stat('premiereAmelioration', 'upgradesBought', 1),
  stat('bienEquipe', 'upgradesBought', 6),
  stat('toutEquipe', 'upgradesBought', 12),

  stat('bonRetour', 'offlineReturns', 1),
  stat('sauvegardePrudente', 'exports', 1),
];

export type AchievementId = string;

export function isAchievementId(value: unknown): value is AchievementId {
  return typeof value === 'string' && ACHIEVEMENTS.some((a) => a.id === value);
}
