/**
 * Effets visuels : canard qui s'écrase, gain qui s'envole, particules, messages.
 * Tous sont coupés ou adoucis quand le joueur réduit les effets.
 */
import { el } from './dom.ts';

export interface EffectsOptions {
  /** Vrai si les effets doivent être réduits (réglage ou prefers-reduced-motion). */
  reduced: () => boolean;
}

/** Petite déformation du canard à chaque clic. */
export function squash(target: Element, options: EffectsOptions): void {
  if (options.reduced() || typeof target.animate !== 'function') return;
  target.animate(
    [
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.07, 0.9) translateY(4%)' },
      { transform: 'scale(1, 1)' },
    ],
    { duration: 150, easing: 'ease-out' },
  );
}

const MAX_FLOATERS = 24;

/** Texte « +12 » qui s'envole depuis le point du clic. */
export function floatGain(layer: HTMLElement, text: string, x: number, y: number): void {
  if (layer.childElementCount >= MAX_FLOATERS) layer.firstElementChild?.remove();
  const floater = el('span', { class: 'floater', text, 'aria-hidden': 'true' });
  floater.style.left = `${x}px`;
  floater.style.top = `${y}px`;
  floater.addEventListener('animationend', () => floater.remove(), { once: true });
  layer.append(floater);
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

const PARTICLE_COLORS = ['#FFD60A', '#FFE45C', '#22E6FF'];
const MAX_PARTICLES = 140;

/** Particules dessinées sur un canvas (le seul usage du canvas dans le jeu). */
export class Particles {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private particles: Particle[] = [];
  private running = false;
  private last = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  burst(x: number, y: number, random: () => number = Math.random): void {
    if (!this.ctx) return;
    for (let i = 0; i < 7; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const angle = -Math.PI / 2 + (random() - 0.5) * Math.PI * 1.4;
      const speed = 90 + random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.55 + random() * 0.3,
        size: 2 + random() * 2.5,
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length] ?? '#FFD60A',
      });
    }
    if (!this.running) {
      this.running = true;
      this.last = performance.now();
      requestAnimationFrame((now) => this.frame(now));
    }
  }

  private resize(): void {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(this.canvas.clientWidth * ratio);
    const height = Math.round(this.canvas.clientHeight * ratio);
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  private frame(now: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.resize();
    ctx.clearRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    this.particles = this.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of this.particles) {
      p.vy += 380 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    if (this.particles.length > 0) requestAnimationFrame((t) => this.frame(t));
    else {
      this.running = false;
      ctx.clearRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    }
  }
}

/** Messages courts, lus par les lecteurs d'écran (zone aria-live). */
export class Toasts {
  readonly element: HTMLElement;

  constructor() {
    this.element = el('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
  }

  show(text: string, kind: 'info' | 'success' = 'info'): void {
    while (this.element.childElementCount >= 2) this.element.firstElementChild?.remove();
    const toast = el('div', { class: `toast toast-${kind}`, text });
    this.element.append(toast);
    window.setTimeout(() => {
      toast.classList.add('toast-out');
      window.setTimeout(() => toast.remove(), 300);
    }, 2600);
  }
}

/** Courte animation quand une défense franchit un palier du bonus de quantité. */
export function levelUp(card: HTMLElement, options: EffectsOptions): void {
  card.classList.remove('level-up');
  if (options.reduced()) return;
  // Relance l'animation CSS même si elle vient d'être jouée.
  void card.offsetWidth;
  card.classList.add('level-up');
  card.addEventListener('animationend', () => card.classList.remove('level-up'), { once: true });
}

/** Petit rebond d'un élément qu'on vient d'acheter. */
export function pop(target: Element, options: EffectsOptions): void {
  if (options.reduced() || typeof target.animate !== 'function') return;
  target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.025)' }, { transform: 'scale(1)' }], {
    duration: 220,
    easing: 'ease-out',
  });
}

/** Apparition douce d'un panneau quand on change d'onglet. */
export function fadeIn(target: Element, options: EffectsOptions): void {
  if (options.reduced() || typeof target.animate !== 'function') return;
  target.animate(
    [
      { opacity: 0, transform: 'translateY(6px)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 180, easing: 'ease-out' },
  );
}

/** Anneau lumineux qui s'élargit à un point de l'écran (canard doré attrapé). */
export function ringAt(x: number, y: number, options: EffectsOptions): void {
  if (options.reduced()) return;
  const ring = el('span', { class: 'ring-burst', 'aria-hidden': 'true' });
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  ring.addEventListener('animationend', () => ring.remove(), { once: true });
  document.body.append(ring);
}

/**
 * Halo de fête en plein écran : une seule vague lente, jamais de clignotement.
 * Pour la revente, un canard de platine monte au centre de l'écran.
 */
export function celebrate(kind: 'golden' | 'prestige', options: EffectsOptions, art?: SVGElement): void {
  if (options.reduced()) return;
  const overlay = el('div', { class: 'celebration', 'data-kind': kind, 'aria-hidden': 'true' });
  if (art) overlay.append(el('span', { class: 'celebration-art' }, art));
  overlay.addEventListener('animationend', (event) => {
    if (event.target === overlay) overlay.remove();
  });
  document.body.append(overlay);
}
