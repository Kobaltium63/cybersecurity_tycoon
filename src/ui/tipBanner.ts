/**
 * Bandeau de mini-infos : un conseil de cybersécurité à la fois, qui change toutes les
 * 15 secondes. Il s'arrête quand le pointeur ou le focus est dessus, et un bouton
 * permet de passer au suivant.
 *
 * Tous les conseils sont posés dans la même case, seul l'actif est visible : le bandeau
 * prend la hauteur du plus long, quelle que soit la police de l'appareil. Rien n'est
 * coupé et la page ne bouge pas quand le conseil change.
 */
import { t } from '../i18n/index.ts';
import { NEXT_SVG, TIP_SVG } from './art.ts';
import { el, svgArt } from './dom.ts';

const ROTATION_MS = 15_000;

export class TipBanner {
  readonly element: HTMLElement;
  private readonly text: HTMLElement;
  private readonly items: HTMLElement[];
  private readonly order: number[];
  private position = 0;
  private paused = false;
  private lastChange = 0;

  constructor(random: () => number = Math.random) {
    const tips = t.tips.list;
    // Ordre mélangé, pour ne pas toujours commencer par le même conseil.
    this.order = tips.map((_, i) => i);
    for (let i = this.order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const a = this.order[i] ?? 0;
      this.order[i] = this.order[j] ?? 0;
      this.order[j] = a;
    }
    this.items = tips.map((tip) => el('p', { class: 'tip-item', text: tip }));
    this.text = el('div', { class: 'tip-text' }, ...this.items);
    const next = el('button', { type: 'button', class: 'tip-next', 'aria-label': t.tips.next }, svgArt(NEXT_SVG));
    next.addEventListener('click', () => this.show(this.position + 1));
    this.element = el(
      'aside',
      { class: 'tip-banner', 'aria-label': t.tips.label },
      el('span', { class: 'tip-icon' }, svgArt(TIP_SVG)),
      this.text,
      next,
    );
    const pause = () => (this.paused = true);
    const resume = () => {
      this.paused = false;
      this.lastChange = performance.now();
    };
    this.element.addEventListener('pointerenter', pause);
    this.element.addEventListener('pointerleave', resume);
    this.element.addEventListener('focusin', pause);
    this.element.addEventListener('focusout', resume);
    this.show(0);
  }

  private show(position: number): void {
    const count = this.order.length;
    this.position = ((position % count) + count) % count;
    const active = this.order[this.position] ?? 0;
    this.items.forEach((item, i) => {
      if (i === active) item.dataset['active'] = '';
      else delete item.dataset['active'];
    });
    this.lastChange = performance.now();
  }

  /** Appelé par la boucle de jeu. */
  tick(now: number): void {
    if (!this.paused && now - this.lastChange >= ROTATION_MS) this.show(this.position + 1);
  }
}
