/**
 * Décor qui évolue avec l'entreprise (section 4 de CLAUDE.md) : garage, bureau, tour,
 * centre mondial. L'entreprise déménage quand elle recrute pour la première fois la
 * défense indiquée. Chaque partie recommence au garage.
 */
import type { DefenseId } from './defenses.ts';

export const DECOR_IDS = ['garage', 'bureau', 'tour', 'centreMondial'] as const;
export type DecorId = (typeof DECOR_IDS)[number];

export const DECOR_STEPS: readonly { readonly id: DecorId; readonly defense: DefenseId | null }[] = [
  { id: 'garage', defense: null },
  { id: 'bureau', defense: 'analysteSoc' },
  { id: 'tour', defense: 'honeypot' },
  { id: 'centreMondial', defense: 'datacenter' },
];
