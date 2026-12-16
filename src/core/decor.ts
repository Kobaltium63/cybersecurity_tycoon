/** Décor de la partie : garage, bureau, tour, centre mondial. */
import { DECOR_STEPS, type DecorId } from '../data/decor.ts';
import type { GameState } from './state.ts';

export function decorFor(state: GameState): DecorId {
  let decor: DecorId = 'garage';
  for (const step of DECOR_STEPS) if (step.defense === null || state.owned[step.defense] > 0) decor = step.id;
  return decor;
}
