/**
 * Affichage des événements : le canard doré qui traverse l'écran, l'alerte de
 * cyberattaque et les effets en cours (bonus, malus, contrôle de l'URSSOUF) avec leur durée.
 */
import { activeRemaining, effectRemaining, urssafRemaining } from '../core/events.ts';
import { formatAmount } from '../core/format.ts';
import type { GameState } from '../core/state.ts';
import { GOLDEN_DUCK } from '../data/events.ts';
import { t } from '../i18n/index.ts';
import { ALERT_ICON } from './art.ts';
import { art } from './theme.ts';
import { el, setText, svgArt } from './dom.ts';
import { formatDuration } from './progressViews.ts';

export interface EventsLayerHandlers {
  onCatchGolden(): void;
  onDefend(): void;
  reduced(): boolean;
}

export class EventsLayer {
  /** Canard doré (placé en tête de page pour être vite atteint au clavier). */
  readonly golden: HTMLButtonElement;
  /** Alerte de cyberattaque. */
  readonly warning: HTMLElement;
  /** Effets en cours, affichés sous le compteur. */
  readonly effects: HTMLElement;
  private readonly warningTitle: HTMLElement;
  private readonly warningHint: HTMLElement;
  private readonly goldenChip: HTMLElement;
  private readonly penaltyChip: HTMLElement;
  private readonly urssafChip: HTMLElement;
  private readonly reduced: () => boolean;
  private readonly random: () => number;
  private goldenShown = false;

  constructor(handlers: EventsLayerHandlers, random: () => number = Math.random) {
    this.reduced = handlers.reduced;
    this.random = random;
    this.golden = el('button', { type: 'button', class: 'golden-duck', 'aria-label': t.golden.label, hidden: true }, svgArt(art.golden));
    this.golden.addEventListener('click', () => handlers.onCatchGolden());

    this.warningTitle = el('p', { class: 'warning-title' });
    this.warningHint = el('p', { class: 'warning-hint num' });
    const defend = el('button', { type: 'button', class: 'btn btn-danger-solid', text: t.attacks.defend });
    defend.addEventListener('click', () => handlers.onDefend());
    this.warning = el(
      'div',
      { class: 'attack-warning', role: 'alert', hidden: true },
      el('span', { class: 'warning-icon' }, svgArt(ALERT_ICON)),
      el('div', { class: 'warning-text' }, this.warningTitle, this.warningHint),
      defend,
    );

    this.goldenChip = el('span', { class: 'effect-chip effect-golden num', hidden: true });
    this.penaltyChip = el('span', { class: 'effect-chip effect-penalty num', hidden: true });
    this.urssafChip = el('span', { class: 'effect-chip effect-urssaf num', hidden: true });
    this.effects = el('p', { class: 'effects', 'aria-label': t.effects.label }, this.goldenChip, this.penaltyChip, this.urssafChip);
  }

  update(state: GameState): void {
    const active = state.events.active;

    // Canard doré : sa position suit l'horloge des événements (en pause si l'onglet est caché).
    const goldenVisible = active?.kind === 'golden';
    if (goldenVisible && !this.goldenShown) {
      this.golden.style.top = `${(18 + this.random() * 50).toFixed(1)}%`;
    }
    this.goldenShown = goldenVisible;
    this.golden.hidden = !goldenVisible;
    if (goldenVisible) {
      const progress = 1 - activeRemaining(state) / GOLDEN_DUCK.visibleSeconds;
      if (this.reduced()) {
        // Sans animation : il reste immobile au milieu de l'écran.
        this.golden.style.left = '50%';
        this.golden.style.transform = 'translateX(-50%)';
      } else {
        const wave = Math.sin(progress * Math.PI * 4) * 24;
        this.golden.style.left = `${-12 + progress * 124}%`;
        this.golden.style.transform = `translate(-50%, ${wave.toFixed(1)}px)`;
      }
    }

    // Alerte de cyberattaque.
    const warningVisible = active?.kind === 'attack' && active.phase === 'warning';
    this.warning.hidden = !warningVisible;
    if (warningVisible) {
      setText(this.warningTitle, t.attacks.warning(t.attacks.names[active.attack]));
      setText(this.warningHint, t.attacks.warningHint(formatAmount(Math.ceil(activeRemaining(state)))));
    }

    // Effets en cours, avec un texte (pas seulement une couleur).
    const golden = effectRemaining(state, 'golden');
    const penalty = effectRemaining(state, 'attackPenalty');
    this.goldenChip.hidden = golden <= 0;
    this.penaltyChip.hidden = penalty <= 0;
    if (golden > 0) setText(this.goldenChip, t.golden.effect(formatAmount(Math.ceil(golden))));
    if (penalty > 0) setText(this.penaltyChip, t.attacks.penalty(formatAmount(Math.ceil(penalty))));
    const urssaf = urssafRemaining(state);
    this.urssafChip.hidden = urssaf <= 0;
    if (urssaf > 0) setText(this.urssafChip, t.urssaf.effect(formatDuration(Math.ceil(urssaf))));
  }

}
