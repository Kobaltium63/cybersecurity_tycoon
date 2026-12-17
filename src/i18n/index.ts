import type { ThemeId } from '../core/state.ts';
import { fr, type Strings } from './fr.ts';
import { nounours } from './nounours.ts';

/** Textes de chaque thème, en français. */
const THEME_STRINGS: Record<ThemeId, Strings> = { cyber: fr, nounours };

/**
 * Textes du thème actif. Le thème est choisi une seule fois, au démarrage, avant de
 * construire la page : changer de thème recharge la page.
 */
export let t: Strings = fr;

export function useThemeStrings(theme: ThemeId): void {
  t = THEME_STRINGS[theme];
}
