/**
 * Sons du jeu, fabriqués à la volée avec la Web Audio API : aucun fichier audio à
 * télécharger, rien qui vienne d'un autre jeu.
 *
 * Règles (CLAUDE.md) : les sons se coupent dans « Plus », et aucun son n'est joué avant
 * une première action du joueur. Le contexte audio n'est créé qu'après ce premier geste.
 */

export type SoundId =
  | 'click'
  | 'tap'
  | 'buy'
  | 'bonus'
  | 'upgrade'
  | 'golden'
  | 'goldenCatch'
  | 'alert'
  | 'win'
  | 'lose'
  | 'achievement'
  | 'contract'
  | 'prestige';

interface Note {
  /** Fréquence de départ, en hertz. */
  freq: number;
  /** Fréquence d'arrivée (glissando), si elle change. */
  to?: number;
  /** Début, en secondes après le lancement du son. */
  at: number;
  /** Durée, en secondes. */
  dur: number;
  wave: OscillatorType;
  /** Volume de la note, entre 0 et 1 (avant le volume général). */
  gain: number;
}

const note = (freq: number, at: number, dur: number, wave: OscillatorType = 'triangle', gain = 0.5, to?: number): Note =>
  to === undefined ? { freq, at, dur, wave, gain } : { freq, at, dur, wave, gain, to };

/** Petites mélodies, courtes et douces. Les notes sont en hertz (do5 = 523 Hz). */
const SOUNDS: Record<SoundId, readonly Note[]> = {
  // Un « pop » de canard en plastique, très bref.
  click: [note(620, 0, 0.07, 'sine', 0.5, 940)],
  tap: [note(880, 0, 0.05, 'square', 0.18, 660)],
  buy: [note(523, 0, 0.07), note(784, 0.06, 0.1)],
  bonus: [note(523, 0, 0.08), note(659, 0.07, 0.08), note(784, 0.14, 0.08), note(1047, 0.21, 0.2)],
  upgrade: [note(440, 0, 0.18, 'sine', 0.45, 880), note(1319, 0.16, 0.16, 'sine', 0.35)],
  golden: [note(1568, 0, 0.12, 'sine', 0.3), note(2093, 0.1, 0.18, 'sine', 0.25)],
  goldenCatch: [note(784, 0, 0.07), note(988, 0.06, 0.07), note(1175, 0.12, 0.07), note(1568, 0.18, 0.25, 'sine', 0.45)],
  alert: [note(330, 0, 0.12, 'square', 0.16), note(247, 0.16, 0.16, 'square', 0.16)],
  win: [note(523, 0, 0.09), note(659, 0.08, 0.09), note(784, 0.16, 0.09), note(1047, 0.24, 0.32, 'sine', 0.5)],
  lose: [note(392, 0, 0.14), note(330, 0.13, 0.14), note(262, 0.26, 0.3, 'triangle', 0.4)],
  achievement: [note(1047, 0, 0.12, 'sine', 0.4), note(1319, 0.1, 0.25, 'sine', 0.4)],
  contract: [note(659, 0, 0.1), note(880, 0.09, 0.22)],
  prestige: [
    note(220, 0, 0.6, 'sine', 0.4, 880),
    note(523, 0.5, 0.5, 'triangle', 0.35),
    note(659, 0.5, 0.5, 'triangle', 0.3),
    note(784, 0.5, 0.6, 'triangle', 0.3),
  ],
};

/** Volume général : les sons restent discrets. */
const MASTER_VOLUME = 0.22;
/** Écart minimal entre deux sons identiques, pour les clics très rapides. */
const MIN_GAP_SECONDS = 0.04;
/** Gestes qui comptent comme une première action du joueur pour le navigateur. */
const FIRST_ACTION_EVENTS = ['pointerup', 'touchend', 'keydown', 'click'] as const;

type AudioContextClass = typeof AudioContext;

export class SoundBoard {
  private readonly enabled: () => boolean;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private playerActed = false;
  private readonly lastPlayed = new Map<SoundId, number>();

  constructor(enabled: () => boolean) {
    this.enabled = enabled;
    const onFirstAction = (event: Event) => {
      if (!event.isTrusted) return;
      this.playerActed = true;
      for (const type of FIRST_ACTION_EVENTS) window.removeEventListener(type, onFirstAction, true);
    };
    for (const type of FIRST_ACTION_EVENTS) window.addEventListener(type, onFirstAction, { capture: true, passive: true });
  }

  /** Joue un son, seulement si les sons sont activés et que le joueur a déjà agi. */
  play(id: SoundId): void {
    if (!this.playerActed || !this.enabled() || document.hidden) return;
    const context = this.ensureContext();
    if (!context || !this.master) return;
    const start = context.currentTime + 0.01;
    const last = this.lastPlayed.get(id);
    if (last !== undefined && start - last < MIN_GAP_SECONDS) return;
    this.lastPlayed.set(id, start);
    // Une légère variation de hauteur rend les clics répétés moins monotones.
    const detune = id === 'click' || id === 'tap' ? 1 + (Math.random() - 0.5) * 0.08 : 1;
    for (const n of SOUNDS[id]) this.playNote(context, this.master, n, start, detune);
  }

  /** Met le son en veille quand l'onglet est caché. */
  suspend(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }

  resume(): void {
    if (this.context?.state === 'suspended' && this.enabled()) void this.context.resume().catch(() => undefined);
  }

  private ensureContext(): AudioContext | null {
    if (!this.context) {
      const Ctor: AudioContextClass | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextClass }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.context = new Ctor();
      } catch {
        return null;
      }
      this.master = this.context.createGain();
      this.master.gain.value = MASTER_VOLUME;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
    return this.context;
  }

  private playNote(context: AudioContext, output: AudioNode, n: Note, start: number, detune: number): void {
    const begin = start + n.at;
    const end = begin + n.dur;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = n.wave;
    osc.frequency.setValueAtTime(n.freq * detune, begin);
    if (n.to !== undefined) osc.frequency.exponentialRampToValueAtTime(n.to * detune, end);
    // Attaque très courte puis extinction douce : pas de « clic » parasite.
    gain.gain.setValueAtTime(0.0001, begin);
    gain.gain.exponentialRampToValueAtTime(n.gain, begin + Math.min(0.012, n.dur / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain);
    gain.connect(output);
    osc.start(begin);
    osc.stop(end + 0.02);
  }
}
