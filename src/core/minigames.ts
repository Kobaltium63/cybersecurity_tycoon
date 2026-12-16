/**
 * Règles des trois mini-jeux, sans affichage. Le hasard est passé en paramètre.
 * Les mini-jeux sont purement défensifs : on repère, on bloque, on restaure.
 */
import { MINIGAMES } from '../data/events.ts';
import type { Random } from './events.ts';

/** Mélange une liste (sans la modifier). */
export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = copy[i] as T;
    copy[i] = copy[j] as T;
    copy[j] = a;
  }
  return copy;
}

/** Durée d'un mini-jeu, allongée par l'option « plus de temps ». */
export function minigameSeconds(base: number, moreTime: boolean): number {
  return moreTime ? base * MINIGAMES.extraTimeFactor : base;
}

// ---------- Phishing : repérer le message frauduleux parmi trois ----------

export interface PhishingRound {
  /** Indice du scénario choisi. */
  scenario: number;
  /** Ordre d'affichage des messages du scénario (indices). */
  order: number[];
}

export function createPhishingRound(scenarioCount: number, messageCount: number, random: Random): PhishingRound {
  const scenario = Math.min(scenarioCount - 1, Math.floor(random() * scenarioCount));
  return { scenario, order: shuffle([...Array(messageCount).keys()], random) };
}

// ---------- DDoS : toucher 15 robots en 10 secondes ----------

export interface DdosGame {
  /** Robots touchés. */
  hits: number;
  /** Cases où un robot est visible. */
  bots: number[];
  /** Temps restant, en secondes. */
  remaining: number;
  status: 'playing' | 'success' | 'failure';
}

function freeCell(game: DdosGame, random: Random): number {
  const free = [...Array(MINIGAMES.ddos.cells).keys()].filter((cell) => !game.bots.includes(cell));
  return free[Math.min(free.length - 1, Math.floor(random() * free.length))] ?? 0;
}

export function createDdosGame(moreTime: boolean, random: Random): DdosGame {
  const game: DdosGame = { hits: 0, bots: [], remaining: minigameSeconds(MINIGAMES.ddos.seconds, moreTime), status: 'playing' };
  while (game.bots.length < MINIGAMES.ddos.visible) game.bots.push(freeCell(game, random));
  return game;
}

/** Le joueur touche une case. Retourne vrai si un robot y était. */
export function hitDdosBot(game: DdosGame, cell: number, random: Random): boolean {
  if (game.status !== 'playing' || !game.bots.includes(cell)) return false;
  game.hits += 1;
  game.bots = game.bots.filter((c) => c !== cell);
  if (game.hits >= MINIGAMES.ddos.target) {
    game.status = 'success';
    game.bots = [];
    return true;
  }
  // Un nouveau robot apparaît ailleurs, tant qu'il en reste à bloquer.
  const left = MINIGAMES.ddos.target - game.hits;
  if (game.bots.length < Math.min(MINIGAMES.ddos.visible, left)) game.bots.push(freeCell(game, random));
  return true;
}

export function tickDdos(game: DdosGame, seconds: number): void {
  if (game.status !== 'playing') return;
  game.remaining = Math.max(0, game.remaining - seconds);
  if (game.remaining === 0) game.status = 'failure';
}

// ---------- Ransomware : mémoriser et reproduire une suite de 4 symboles ----------

export interface RansomwareGame {
  sequence: number[];
  input: number[];
  status: 'memorize' | 'input' | 'success' | 'failure';
}

export function createRansomwareGame(random: Random): RansomwareGame {
  const { length, symbols } = MINIGAMES.ransomware;
  const sequence = Array.from({ length }, () => Math.min(symbols - 1, Math.floor(random() * symbols)));
  return { sequence, input: [], status: 'memorize' };
}

/** Fin de la mémorisation : le joueur doit maintenant reproduire la suite. */
export function hideRansomwareSequence(game: RansomwareGame): void {
  if (game.status === 'memorize') game.status = 'input';
}

/** Le joueur choisit un symbole. Une erreur fait perdre, la suite complète fait gagner. */
export function pickRansomwareSymbol(game: RansomwareGame, symbol: number): void {
  if (game.status !== 'input') return;
  const expected = game.sequence[game.input.length];
  game.input.push(symbol);
  if (symbol !== expected) game.status = 'failure';
  else if (game.input.length === game.sequence.length) game.status = 'success';
}
