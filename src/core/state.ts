import type { AchievementId } from '../data/achievements.ts';
import type { ContractId } from '../data/contracts.ts';
import type { AttackKind } from '../data/events.ts';
import { DEFENSE_IDS, type DefenseId } from '../data/defenses.ts';
import type { UpgradeId } from '../data/upgrades.ts';

export type BuyMode = 'x1' | 'x10' | 'max';
export const BUY_MODES: readonly BuyMode[] = ['x1', 'x10', 'max'];

/**
 * Thème du jeu : seuls les textes, les dessins et les sons changent, jamais l'économie.
 * « cyber » est le thème d'origine (par défaut), « nounours » la parodie Pipeau Tycoon.
 */
export type ThemeId = 'cyber' | 'nounours';
export const THEMES: readonly ThemeId[] = ['cyber', 'nounours'];
export const DEFAULT_THEME: ThemeId = 'cyber';

export interface GameStats {
  /** Nombre total de clics sur le canard. */
  clicks: number;
  /** Mini-canards gagnés grâce aux clics. */
  clickEarnings: number;
  /** Date de création de la sauvegarde (ms depuis 1970). */
  createdAt: number;
  /** Temps passé le jeu ouvert, en secondes. */
  playSeconds: number;
  /** Mini-canards gagnés hors ligne. */
  offlineEarnings: number;
  /** Nombre de retours avec des gains hors ligne. */
  offlineReturns: number;
  /** Exemplaires de défenses achetés au total. */
  defensesBought: number;
  /** Améliorations achetées au total. */
  upgradesBought: number;
  /** Nombre de codes de sauvegarde exportés. */
  exports: number;
  /** Meilleure production par seconde atteinte. */
  bestProduction: number;
  /** Canards dorés attrapés. */
  goldenDucks: number;
  /** Cyberattaques repoussées. */
  attacksWon: number;
  /** Cyberattaques perdues. */
  attacksLost: number;
  /** Contrats terminés. */
  contractsCompleted: number;
  /** Entreprises revendues (prestiges). */
  prestiges: number;
}

export interface GameSettings {
  /** Réduire les effets visuels (en plus de prefers-reduced-motion). */
  reduceEffects: boolean;
  /** Mode d'achat choisi : ×1, ×10 ou Max. */
  buyMode: BuyMode;
  /** Option « plus de temps » pour les mini-jeux. */
  moreTime: boolean;
  /** Défenses achetées automatiquement (avantage à 100 canards de platine). */
  autoBuy: DefenseId[];
  /** Sons du jeu (jamais joués avant une première action du joueur). */
  sound: boolean;
  /** Thème choisi dans « Plus » (textes, dessins et sons). */
  theme: ThemeId;
}

/** Contrat en cours : il avance selon l'horloge réelle, même jeu fermé. */
export interface ActiveContract {
  id: ContractId;
  /** Début du contrat (ms depuis 1970). */
  startedAt: number;
}

/** Événement à l'écran. Un seul à la fois. */
export type ActiveEvent =
  | { kind: 'golden'; endsAt: number }
  | { kind: 'attack'; attack: AttackKind; phase: 'warning'; endsAt: number }
  | { kind: 'attack'; attack: AttackKind; phase: 'playing' }
  | { kind: 'urssaf' };

/** Bonus ou malus temporaire. */
export interface TimedEffect {
  kind: 'golden' | 'attackPenalty';
  /** Fin de l'effet, sur l'horloge des événements. */
  endsAt: number;
  productionMultiplier: number;
  clickMultiplier: number;
}

/**
 * Horloge et file des événements. Elle n'avance que lorsque le jeu est visible :
 * les événements sont suspendus quand l'onglet est caché. Elle n'est pas sauvegardée.
 */
export interface EventState {
  /** Secondes écoulées sur l'horloge des événements. */
  clock: number;
  /** Prochain canard doré (−1 : pas encore programmé). */
  nextGoldenAt: number;
  /** Prochaine attaque (−1 : pas encore programmée, avant le premier Pare-feu). */
  nextAttackAt: number;
  /** Fin du dernier événement, pour laisser une pause avant le suivant. */
  lastEventEndedAt: number;
  active: ActiveEvent | null;
  effects: TimedEffect[];
  /** Contrôle de l'URSSOUF demandé hors calendrier, à cette heure de l'horloge (−1 : aucun). */
  urssafAt: number;
}

/**
 * Contrôle de l'URSSOUF. Contrairement aux autres événements, il est sauvegardé : un
 * rechargement de la page ne doit ni effacer le malus ni repousser le prochain contrôle.
 */
export interface UrssafState {
  /** Secondes de jeu avant le prochain contrôle (−1 : pas encore programmé). */
  nextIn: number;
  /** Secondes de jeu restantes du malus en cours (0 : aucun). */
  penaltyLeft: number;
}

export interface GameState {
  /** Mini-canards disponibles. */
  money: number;
  /** Gains de la partie en cours (remis à zéro au prestige). */
  runEarnings: number;
  /** Gains cumulés depuis toujours. */
  totalEarnings: number;
  /** Canards de platine possédés. */
  platinum: number;
  /**
   * Canards de platine « de base » déjà encaissés : ⌊10 × √(gains cumulés / 1 milliard)⌋ au
   * moment de la dernière revente, sans l'étalonnage. Une revente rapporte la différence avec
   * ce nombre (multipliée par l'étalonnage du moment) : une partie revendue avec ?canards
   * peut ainsi être revendue sans, et inversement.
   */
  platinumBase: number;
  /** Nombre d'exemplaires de chaque défense. */
  owned: Record<DefenseId, number>;
  /** Améliorations achetées pendant la partie (perdues au prestige). */
  upgrades: UpgradeId[];
  /** Succès débloqués (conservés au prestige). */
  achievements: AchievementId[];
  stats: GameStats;
  settings: GameSettings;
  /** Contrats clients en cours (un seul, ou deux avec l'avantage de prestige). */
  contracts: ActiveContract[];
  /** Événements et effets temporaires (non sauvegardés). */
  events: EventState;
  /** Contrôle de l'URSSOUF : sauvegardé, et conservé à la revente de l'entreprise. */
  urssaf: UrssafState;
  /** Étalonnage de la production et des reventes : 1 en temps normal. Jamais sauvegardé. */
  calibration: number;
}

export function emptyOwned(): Record<DefenseId, number> {
  const owned = {} as Record<DefenseId, number>;
  for (const id of DEFENSE_IDS) owned[id] = 0;
  return owned;
}

export function createInitialStats(now: number): GameStats {
  return {
    clicks: 0,
    clickEarnings: 0,
    createdAt: now,
    playSeconds: 0,
    offlineEarnings: 0,
    offlineReturns: 0,
    defensesBought: 0,
    upgradesBought: 0,
    exports: 0,
    bestProduction: 0,
    goldenDucks: 0,
    attacksWon: 0,
    attacksLost: 0,
    contractsCompleted: 0,
    prestiges: 0,
  };
}

export function createEventState(): EventState {
  return { clock: 0, nextGoldenAt: -1, nextAttackAt: -1, lastEventEndedAt: -Infinity, active: null, effects: [], urssafAt: -1 };
}

export function createUrssafState(): UrssafState {
  return { nextIn: -1, penaltyLeft: 0 };
}

export function createInitialState(now: number): GameState {
  return {
    money: 0,
    runEarnings: 0,
    totalEarnings: 0,
    platinum: 0,
    platinumBase: 0,
    owned: emptyOwned(),
    upgrades: [],
    achievements: [],
    stats: createInitialStats(now),
    settings: { reduceEffects: false, buyMode: 'x1', moreTime: false, autoBuy: [], sound: true, theme: DEFAULT_THEME },
    contracts: [],
    events: createEventState(),
    urssaf: createUrssafState(),
    calibration: 1,
  };
}
