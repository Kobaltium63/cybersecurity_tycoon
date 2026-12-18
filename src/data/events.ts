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
  /** Intervalle entre deux attaques : de 1 min 30 à 3 minutes, après le premier Pare-feu. */
  minInterval: 90,
  maxInterval: 3 * 60,
  /** Une attaque ignorée disparaît sans effet après ce délai. */
  warningSeconds: 30,
  /** Réussite : gain équivalent à ce nombre de secondes de production. */
  successRewardSeconds: 45,
  /** Échec : production multipliée par ce facteur… */
  failureProductionMultiplier: 0.5,
  /** …pendant cette durée. */
  failureSeconds: 120,
} as const;

/**
 * Contrôle de l'URSSOUF, parodie d'un contrôle de l'Urssaf. Malus imprévisible : il ne se
 * joue pas, il s'abat. Il commence avec les cyberattaques (premier Pare-feu), puis revient
 * toutes les 30 à 60 minutes de jeu. Les durées comptent le temps de jeu ouvert et sont
 * sauvegardées : recharger la page ou fermer le jeu ne les fait pas passer plus vite.
 */
export const URSSAF = {
  minInterval: 30 * 60,
  maxInterval: 60 * 60,
  /** Production multipliée par ce facteur… */
  productionMultiplier: 0.5,
  /** …pendant cette durée. */
  penaltySeconds: 10 * 60,
  /** Délai avant un contrôle demandé hors calendrier (versement exceptionnel). */
  requestDelaySeconds: 3,
} as const;

/** Pause minimale entre la fin d'un événement et le début du suivant. */
export const EVENT_GAP_SECONDS = 5;

export const ATTACK_KINDS = ['phishing', 'ddos', 'ransomware', 'bruteforce', 'trojan'] as const;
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
  bruteforce: {
    /** Manches à jouer : à chaque fois, choisir le mot de passe le plus solide. */
    rounds: 3,
    /** Mots de passe proposés par manche. */
    options: 3,
  },
  trojan: {
    /** Éléments à trier (autoriser ou bloquer)… */
    items: 5,
    /** …dont au moins ce nombre de chaque sorte. */
    minEachKind: 2,
    /** Temps pour tout trier. */
    seconds: 20,
  },
} as const;
