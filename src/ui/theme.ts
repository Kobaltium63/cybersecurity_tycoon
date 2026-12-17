/**
 * Thème du jeu : textes, dessins, sons et quelques couleurs. L'économie ne change jamais.
 * Le thème est appliqué une seule fois, au démarrage, avant de construire la page.
 */
import type { ThemeId } from '../core/state.ts';
import { t, useThemeStrings } from '../i18n/index.ts';
import { CYBER_ART, type ThemeArt } from './art.ts';
import { NOUNOURS_ART } from './art-nounours.ts';

const THEME_ART: Record<ThemeId, ThemeArt> = { cyber: CYBER_ART, nounours: NOUNOURS_ART };

/** Dessins du thème actif. */
export let art: ThemeArt = CYBER_ART;

export function applyTheme(theme: ThemeId): void {
  useThemeStrings(theme);
  art = THEME_ART[theme];
  // Les couleurs propres au thème sont dans tokens.css ([data-theme='nounours']).
  document.documentElement.dataset['theme'] = theme;
  document.title = t.gameTitle;
}
