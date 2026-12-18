/**
 * Les 60 succès. Chacun donne +1 % de production. Les noms sont dans src/i18n/fr.ts,
 * les descriptions sont construites à partir de la condition.
 */
import type { DefenseId } from './defenses.ts';

/** Bonus de production par succès débloqué. */
export const ACHIEVEMENT_BONUS = 0.01;

/** Statistiques qui peuvent servir de condition. */
export type CountedStat =
  | 'clicks'
  | 'upgradesBought'
  | 'offlineReturns'
  | 'exports'
  | 'goldenDucks'
  | 'attacksWon'
  | 'attacksLost'
  | 'contractsCompleted'
  | 'prestiges';

export type AchievementCondition =
  | { readonly kind: 'stat'; readonly stat: CountedStat; readonly value: number }
  | { readonly kind: 'totalEarnings'; readonly value: number }
  | { readonly kind: 'production'; readonly value: number }
  | { readonly kind: 'owned'; readonly defense: DefenseId; readonly value: number }
  | { readonly kind: 'ownedEach'; readonly value: number }
  | { readonly kind: 'ownedAny'; readonly value: number }
  | { readonly kind: 'platinum'; readonly value: number };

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

  // Grosse mise à jour : 20 succès de plus.
  first('premierSatellite', 'satellite'),
  first('premierQuantique', 'quantique'),
  first('premiereAlliance', 'alliance'),
  first('premiereBaseLunaire', 'baseLunaire'),

  stat('doigtDeFer', 'clicks', 100_000),
  earned('galaxie', 1e15),
  earned('univers', 1e18),
  production('tsunami', 1_000_000_000),

  { id: 'grandCollectionneur', condition: { kind: 'ownedEach', value: 50 } },
  { id: 'legion', condition: { kind: 'ownedAny', value: 200 } },
  stat('arsenalComplet', 'upgradesBought', 16),

  stat('coinCoinDore', 'goldenDucks', 1),
  stat('chasseurDOr', 'goldenDucks', 50),
  stat('premiereVictoire', 'attacksWon', 1),
  stat('forteresse', 'attacksWon', 50),
  stat('leconRetenue', 'attacksLost', 1),
  stat('premierClient', 'contractsCompleted', 1),
  stat('carnetDAdresses', 'contractsCompleted', 25),
  stat('affaireConclue', 'prestiges', 1),
  { id: 'collectionPlatine', condition: { kind: 'platinum', value: 100 } },

  // Deuxième série : 10 objectifs de plus.
  first('premiereStationMartienne', 'stationMartienne'),
  first('premierBouclierSolaire', 'bouclierSolaire'),
  first('premiereSphereDyson', 'sphereDyson'),
  first('premierTrouNoir', 'trouNoir'),
  earned('coffreCosmique', 1e21),
  production('deluge', 1_000_000_000_000),
  { id: 'collectionneurUltime', condition: { kind: 'ownedEach', value: 100 } },
  { id: 'armeeDeClones', condition: { kind: 'ownedAny', value: 500 } },
  stat('accroAuxAmeliorations', 'upgradesBought', 50),
  stat('serialEntrepreneur', 'prestiges', 10),
];

export type AchievementId = string;

export function isAchievementId(value: unknown): value is AchievementId {
  return typeof value === 'string' && ACHIEVEMENTS.some((a) => a.id === value);
}
