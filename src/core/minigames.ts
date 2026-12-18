/**
 * Règles des cinq mini-jeux, sans affichage. Le hasard est passé en paramètre.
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

// ---------- Force brute : choisir le mot de passe le plus solide, manche après manche ----------

export interface PasswordRound {
  /** Indice de la manche dans la liste des textes. */
  round: number;
  /** Ordre d'affichage des mots de passe (indices). */
  order: number[];
}

export interface PasswordGame {
  rounds: PasswordRound[];
  /** Manche en cours. */
  current: number;
  /** Mot de passe choisi à tort (indice), en cas d'échec. */
  wrongPick: number | null;
  status: 'playing' | 'success' | 'failure';
}

/**
 * Tire des manches différentes au hasard. `strong` donne, pour chaque manche disponible,
 * l'indice du mot de passe le plus solide.
 */
export function createPasswordGame(strong: readonly number[], random: Random): PasswordGame {
  const { rounds, options } = MINIGAMES.bruteforce;
  const picked = shuffle([...strong.keys()], random).slice(0, Math.min(rounds, strong.length));
  return {
    rounds: picked.map((round) => ({ round, order: shuffle([...Array(options).keys()], random) })),
    current: 0,
    wrongPick: null,
    status: 'playing',
  };
}

/** Le joueur choisit un mot de passe. Une erreur fait perdre, toutes les manches réussies font gagner. */
export function pickPassword(game: PasswordGame, strong: readonly number[], option: number): boolean {
  if (game.status !== 'playing') return false;
  const round = game.rounds[game.current];
  if (!round) return false;
  const right = option === strong[round.round];
  if (!right) {
    game.wrongPick = option;
    game.status = 'failure';
  } else if (game.current + 1 >= game.rounds.length) {
    game.status = 'success';
  } else {
    game.current += 1;
  }
  return right;
}

// ---------- Cheval de Troie : autoriser ce qui est sûr, bloquer ce qui est piégé ----------

export interface TrojanGame {
  /** Éléments à trier (indices dans la liste des textes), dans l'ordre d'affichage. */
  items: number[];
  /** Élément en cours. */
  current: number;
  /** Temps restant, en secondes. */
  remaining: number;
  /** Élément mal trié (indice dans la liste des textes), en cas d'erreur. */
  mistake: number | null;
  status: 'playing' | 'success' | 'failure';
}

/**
 * Tire les éléments à trier. `safe` dit, pour chaque élément disponible, s'il faut
 * l'autoriser. Il y a toujours au moins quelques éléments de chaque sorte.
 */
export function createTrojanGame(safe: readonly boolean[], moreTime: boolean, random: Random): TrojanGame {
  const { items, minEachKind, seconds } = MINIGAMES.trojan;
  const indices = shuffle([...safe.keys()], random);
  const good = indices.filter((i) => safe[i]);
  const bad = indices.filter((i) => !safe[i]);
  const chosen = [...good.slice(0, minEachKind), ...bad.slice(0, minEachKind)];
  const rest = indices.filter((i) => !chosen.includes(i));
  chosen.push(...rest.slice(0, Math.max(0, items - chosen.length)));
  return { items: shuffle(chosen, random), current: 0, remaining: minigameSeconds(seconds, moreTime), mistake: null, status: 'playing' };
}

/** Le joueur autorise (vrai) ou bloque (faux) l'élément affiché. Une erreur fait perdre. */
export function sortTrojanItem(game: TrojanGame, safe: readonly boolean[], allow: boolean): boolean {
  if (game.status !== 'playing') return false;
  const item = game.items[game.current];
  if (item === undefined) return false;
  const right = safe[item] === allow;
  if (!right) {
    game.mistake = item;
    game.status = 'failure';
  } else if (game.current + 1 >= game.items.length) {
    game.status = 'success';
  } else {
    game.current += 1;
  }
  return right;
}

export function tickTrojan(game: TrojanGame, seconds: number): void {
  if (game.status !== 'playing') return;
  game.remaining = Math.max(0, game.remaining - seconds);
  if (game.remaining === 0) game.status = 'failure';
}
