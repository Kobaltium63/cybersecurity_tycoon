import { DEFENSE_IDS, type DefenseId } from '../data/defenses.ts';

export type BuyMode = 'x1' | 'x10' | 'max';
export const BUY_MODES: readonly BuyMode[] = ['x1', 'x10', 'max'];

export interface GameStats {
  /** Nombre total de clics sur le canard. */
  clicks: number;
  /** Mini-canards gagnés grâce aux clics. */
  clickEarnings: number;
  /** Date de création de la sauvegarde (ms depuis 1970). */
  createdAt: number;
}

export interface GameSettings {
  /** Réduire les effets visuels (en plus de prefers-reduced-motion). */
  reduceEffects: boolean;
  /** Mode d'achat choisi : ×1, ×10 ou Max. */
  buyMode: BuyMode;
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
  /** Nombre d'exemplaires de chaque défense. */
  owned: Record<DefenseId, number>;
  stats: GameStats;
  settings: GameSettings;
}

export function emptyOwned(): Record<DefenseId, number> {
  const owned = {} as Record<DefenseId, number>;
  for (const id of DEFENSE_IDS) owned[id] = 0;
  return owned;
}

export function createInitialState(now: number): GameState {
  return {
    money: 0,
    runEarnings: 0,
    totalEarnings: 0,
    platinum: 0,
    owned: emptyOwned(),
    stats: { clicks: 0, clickEarnings: 0, createdAt: now },
    settings: { reduceEffects: false, buyMode: 'x1' },
  };
}
