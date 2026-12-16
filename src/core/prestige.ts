import { PLATINUM_BONUS, PLATINUM_DIVISOR, PLATINUM_FACTOR } from '../data/balance.ts';

/** Total de canards de platine pour des gains cumulés donnés : ⌊10 × √(gains / 1 milliard)⌋. */
export function platinumForEarnings(totalEarnings: number): number {
  if (!(totalEarnings > 0)) return 0;
  // Petite marge pour que 4 milliards donnent bien 20 malgré les arrondis des flottants.
  return Math.floor(PLATINUM_FACTOR * Math.sqrt(totalEarnings / PLATINUM_DIVISOR) + 1e-9);
}

/** Canards de platine gagnés en revendant maintenant : la différence avec ceux déjà possédés. */
export function platinumGain(totalEarnings: number, platinumOwned: number): number {
  return Math.max(0, platinumForEarnings(totalEarnings) - platinumOwned);
}

/** Multiplicateur du prestige : +10 % par canard de platine. */
export function prestigeMultiplier(platinum: number): number {
  return 1 + PLATINUM_BONUS * platinum;
}
