/**
 * Page de fin du jeu : tous les mini-canards (ou pipeaux) de l'univers ont été créés.
 * Elle occupe tout l'écran, ne se ferme pas avec Échap et n'a qu'un bouton : recommencer.
 */
import type { EndingSummary } from '../core/ending.ts';
import { formatAmount } from '../core/format.ts';
import { t } from '../i18n/index.ts';
import { el, svgArt } from './dom.ts';
import { formatDuration } from './progressViews.ts';
import { art } from './theme.ts';

/** Nombre de petites pièces en orbite autour du personnage. */
const ORBITING_COINS = 12;

/** Le personnage du thème au centre d'un petit univers rempli de sa monnaie. */
function universeArt(): HTMLElement {
  const orbit = el('div', { class: 'ending-orbit' });
  for (let i = 0; i < ORBITING_COINS; i++) {
    const coin = el('span', { class: 'ending-coin' }, svgArt(art.coin));
    coin.style.setProperty('--angle', `${(360 / ORBITING_COINS) * i}deg`);
    coin.style.setProperty('--ring', i % 2 === 0 ? '1' : '0.84');
    orbit.append(coin);
  }
  return el('div', { class: 'ending-universe', 'aria-hidden': 'true' }, orbit, el('div', { class: 'ending-hero' }, svgArt(art.duck)));
}

/** Affiche la page de fin. La promesse se résout quand le joueur choisit de recommencer. */
export function showEndingScreen(summary: EndingSummary): Promise<void> {
  return new Promise((resolve) => {
    const titleId = 'ending-title';
    const button = el('button', { type: 'button', class: 'btn btn-primary ending-restart', text: t.ending.restart });
    const row = (label: string, value: string) => el('div', { class: 'ending-stat' }, el('dt', { text: label }), el('dd', { class: 'num', text: value }));
    const dialog = el(
      'dialog',
      { class: 'ending', 'aria-labelledby': titleId },
      el(
        'div',
        { class: 'ending-content' },
        universeArt(),
        el('h2', { id: titleId, class: 'ending-title', text: t.ending.title }),
        el('p', { class: 'ending-headline' }, svgArt(art.coin), el('span', { text: t.ending.headline })),
        el('p', { class: 'ending-number num', text: t.ending.number }),
        ...t.ending.lines.map((line) => el('p', { class: 'ending-text', text: line })),
        el('p', { class: 'ending-tip', text: t.ending.tip }),
        el('h3', { class: 'ending-subtitle', text: t.ending.summaryTitle }),
        el(
          'dl',
          { class: 'ending-stats' },
          row(t.stats.playTime, formatDuration(summary.playSeconds)),
          row(t.stats.clicks, formatAmount(summary.clicks)),
          row(t.stats.prestiges, formatAmount(summary.prestiges)),
          row(t.ending.platinumLabel, formatAmount(summary.platinum)),
        ),
        el('p', { class: 'ending-restart-info', text: t.ending.restartInfo }),
        button,
      ),
    );
    // La fin ne se ferme pas avec Échap : le seul chemin est de recommencer.
    dialog.addEventListener('cancel', (event) => event.preventDefault());
    button.addEventListener('click', () => {
      dialog.close();
      dialog.remove();
      resolve();
    });
    document.body.append(dialog);
    dialog.showModal();
    button.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  });
}
