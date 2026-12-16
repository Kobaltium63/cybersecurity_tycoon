/** Événements : canard doré et cyberattaques (section 3 de CLAUDE.md). Durées en secondes. */

export const GOLDEN_DUCK = {
  /** Intervalle entre deux canards dorés : de 3 à 6 minutes. */
  minInterval: 3 * 60,
  maxInterval: 6 * 60,
  /** Temps pendant lequel il reste visible. */
  visibleSeconds: 12,
  /** Multiplicateur de tous les gains une fois attrapé. */
  multiplier: 5,
  /** Durée du bonus. */
  effectSeconds: 30,
} as const;

export const ATTACKS = {
  /** Intervalle entre deux attaques : de 4 à 8 minutes, après le premier Pare-feu. */
  minInterval: 4 * 60,
  maxInterval: 8 * 60,
  /** Une attaque ignorée disparaît sans effet après ce délai. */
  warningSeconds: 30,
  /** Réussite : gain équivalent à ce nombre de secondes de production. */
  successRewardSeconds: 90,
  /** Échec : production multipliée par ce facteur… */
  failureProductionMultiplier: 0.75,
  /** …pendant cette durée. */
  failureSeconds: 60,
} as const;

/** Pause minimale entre la fin d'un événement et le début du suivant. */
export const EVENT_GAP_SECONDS = 5;

export const ATTACK_KINDS = ['phishing', 'ddos', 'ransomware'] as const;
export type AttackKind = (typeof ATTACK_KINDS)[number];

/** Réglages des mini-jeux. */
export const MINIGAMES = {
  /** Option « plus de temps » : les durées sont multipliées par ce facteur. */
  extraTimeFactor: 1.5,
  ddos: {
    /** Robots à toucher… */
    target: 15,
    /** …en tant de secondes. */
    seconds: 10,
    /** Nombre de cases de la grille. */
    cells: 12,
    /** Robots visibles en même temps. */
    visible: 3,
  },
  ransomware: {
    /** Longueur de la suite à mémoriser. */
    length: 4,
    /** Nombre de symboles différents proposés. */
    symbols: 6,
    /** Temps pour mémoriser la suite. */
    memorizeSeconds: 4,
  },
} as const;
