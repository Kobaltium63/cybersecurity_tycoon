/**
 * Tous les textes du jeu, en français. Pour ajouter l'anglais : créer en.ts avec la même
 * forme (type Strings) et choisir la langue dans i18n/index.ts.
 */
import type { DefenseId } from '../data/defenses.ts';

export const fr = {
  lang: 'fr',
  gameTitle: 'Cybersecurity Tycoon',
  tagline: 'Du garage à l’empire mondial de la cybersécurité',

  currency: {
    one: 'mini-canard',
    many: 'mini-canards',
  },

  counter: {
    perSecond: (rate: string) => `${rate} par seconde`,
    perClick: (value: string) => `+${value} par clic`,
  },

  duck: {
    label: (value: string) => `Cliquer sur le canard : gagner ${value} mini-canards`,
    hint: 'Clique sur le canard !',
  },

  tabs: {
    label: 'Sections du jeu',
    defenses: 'Défenses',
    upgrades: 'Améliorations',
    contracts: 'Contrats',
    prestige: 'Prestige',
    more: 'Plus',
  },

  buyMode: {
    label: 'Quantité à acheter',
    x1: '×1',
    x10: '×10',
    max: 'Max',
  },

  defenses: {
    title: 'Défenses',
    owned: (count: string) => `Possédés : ${count}`,
    production: (rate: string) => `${rate}/s`,
    productionLabel: (rate: string) => `Production : ${rate} mini-canards par seconde`,
    perUnit: (rate: string) => `${rate}/s chacun`,
    nextBonus: (threshold: string) => `Production ×2 à ${threshold}`,
    bonusActive: (multiplier: string) => `Bonus ×${multiplier}`,
    buy: (count: string) => `Acheter ×${count}`,
    buyLabel: (count: string, name: string, price: string) => `Acheter ${count} ${name} pour ${price} mini-canards`,
    tooExpensive: 'Pas assez de mini-canards',
    lockedName: '???',
    lockedHint: 'Continue à gagner des mini-canards pour découvrir cette défense.',
    thresholdToast: (name: string, threshold: string) => `${name} : ${threshold} exemplaires, production ×2 !`,
  },

  defenseInfo: {
    stagiaire: {
      name: 'Stagiaire',
      detail: 'mot de passe : 1234',
      description:
        'Plein de bonne volonté. Prochaine leçon : une phrase de passe longue bat n’importe quel « 1234 ».',
    },
    antivirus: {
      name: 'Antivirus',
      detail: 'toujours à jour',
      description: 'Il détecte les programmes malveillants connus. Il n’est efficace que s’il est mis à jour.',
    },
    pareFeu: {
      name: 'Pare-feu',
      detail: 'videur numérique',
      description: 'Il filtre ce qui entre et sort du réseau. Pas de nom sur la liste, pas d’entrée.',
    },
    analysteSoc: {
      name: 'Analyste SOC',
      detail: 'veille 24 h/24',
      description: 'Dans le centre de sécurité, il surveille les alertes et repère ce qui cloche. Café inclus.',
    },
    pentester: {
      name: 'Pentester',
      detail: 'cambrioleur autorisé',
      description: 'Payé pour chercher les failles avant les vrais pirates, avec l’accord écrit du client.',
    },
    honeypot: {
      name: 'Honeypot',
      detail: 'pot de miel',
      description: 'Un faux serveur appétissant : les intrus s’y attardent et révèlent leurs méthodes.',
    },
    iaDetection: {
      name: 'IA de détection',
      detail: 'ne dort jamais',
      description: 'Elle repère les comportements inhabituels dans des milliards d’événements. Un humain vérifie.',
    },
    datacenter: {
      name: 'Datacenter sous-marin',
      detail: 'refroidi à l’eau de mer',
      description: 'Des serveurs au fond de l’océan, avec des sauvegardes à plusieurs endroits. Les poissons gardent l’entrée.',
    },
  } satisfies Record<DefenseId, { name: string; detail: string; description: string }>,

  comingSoon: {
    upgrades: {
      title: 'Améliorations',
      text: 'Bientôt : des améliorations pour booster tes défenses et la valeur de tes clics.',
    },
    contracts: {
      title: 'Contrats',
      text: 'Bientôt : des clients (boulangerie, lycée, banque…) te confieront leur sécurité contre récompense.',
    },
    prestige: {
      title: 'Prestige',
      text: 'Bientôt : revendre ton entreprise contre des canards de platine et repartir plus fort.',
    },
    badge: 'À venir',
  },

  more: {
    title: 'Plus',
    settingsTitle: 'Réglages',
    reduceEffects: 'Réduire les effets visuels',
    reduceEffectsHint: 'Moins d’animations et pas de particules.',
    saveTitle: 'Sauvegarde',
    saveNow: 'Sauvegarder maintenant',
    savedAt: (time: string) => `Dernière sauvegarde à ${time}.`,
    notSavedYet: 'Pas encore sauvegardé.',
    saveFailed: 'La sauvegarde a échoué.',
    exportTitle: 'Exporter ma partie',
    exportHelp: 'Copie ce code et garde-le en lieu sûr : il permet de retrouver ta partie sur un autre appareil.',
    exportButton: 'Créer le code',
    copyButton: 'Copier',
    copied: 'Code copié !',
    copyFailed: 'Copie impossible : sélectionne le code et copie-le à la main.',
    exportCodeLabel: 'Code de sauvegarde',
    importTitle: 'Importer une partie',
    importHelp: 'Colle un code de sauvegarde. Ta partie actuelle sera remplacée.',
    importLabel: 'Code à importer',
    importButton: 'Importer',
    importConfirmTitle: 'Remplacer ta partie ?',
    importConfirmText: 'La partie en cours sera remplacée par celle du code. Pense à exporter la tienne avant si tu veux la garder.',
    importConfirm: 'Remplacer',
    importSuccess: 'Partie importée !',
    importErrors: {
      vide: 'Le champ est vide : colle d’abord un code.',
      trop_long: 'Ce code est beaucoup trop long pour être une sauvegarde du jeu.',
      format: 'Ce code n’est pas une sauvegarde de Cybersecurity Tycoon. Vérifie qu’il est complet.',
      version_inconnue: 'Ce code vient d’une version inconnue du jeu.',
      version_future: 'Ce code vient d’une version plus récente du jeu. Recharge la page pour mettre le jeu à jour.',
      donnees: 'Ce code est abîmé : certaines valeurs sont impossibles. Ta partie n’a pas été modifiée.',
    },
    resetTitle: 'Tout recommencer',
    resetHelp: 'Efface complètement la partie, canards de platine compris.',
    resetButton: 'Effacer ma partie',
    resetConfirmTitle: 'Effacer ta partie ?',
    resetConfirmText: 'Tout sera perdu : mini-canards, défenses et progression. Cette action est définitive.',
    resetConfirm: 'Oui, tout effacer',
    resetDone: 'Nouvelle partie, nouveau garage !',
    cancel: 'Annuler',
    aboutTitle: 'À propos',
    about:
      'Un jeu sans compte, sans publicité et sans traceur. Ta partie reste dans ton navigateur. Toutes les marques et adresses du jeu sont inventées.',
    version: (version: string) => `Version ${version}`,
  },

  storage: {
    unavailable:
      'Ton navigateur bloque la sauvegarde : ta partie sera perdue en fermant la page. Utilise l’export dans « Plus » pour la garder.',
    brokenSave: 'Ta sauvegarde était illisible : une nouvelle partie commence. Une copie de l’ancienne a été gardée.',
    close: 'Fermer',
  },
};

export type Strings = typeof fr;
