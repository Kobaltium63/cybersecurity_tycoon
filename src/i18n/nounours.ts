/**
 * Thème « Pipeau Tycoon » : une parodie de la parodie « Bonne nuit les tipeu » (YouTube Poop
 * de 2018). Même jeu, mêmes chiffres : seuls les textes changent. La monnaie devient le
 * pipeau (qui veut aussi dire « baratin »), les défenses deviennent l'équipe de Nounours.
 *
 * Règles de ton : humour décalé et un peu grossier (boloss, gros forceur, balek), mais
 * jamais d'insulte sexuelle, de « ta mère », de suicide ni d'arme. Les répliques sont des
 * clins d'œil courts, le reste est écrit pour le jeu. Les dessins sont dans art-nounours.ts.
 *
 * Les textes qui ne parlent ni de canards ni de cybersécurité (réglages, sauvegarde,
 * durées…) sont repris tels quels du thème d'origine.
 */
import { fr, type Strings } from './fr.ts';

export const nounours: Strings = {
  ...fr,
  gameTitle: 'Pipeau Tycoon',
  tagline: 'Bonne nuit les tipeu… EN FAIT NON !',

  calibration: {
    active: (factor: string) => `Étalonnage activé : toute la production de pipeaux ×${factor}, et ×${factor} sur les disques d’or à la revente, gros forceur`,
  },

  currency: {
    one: 'pipeau',
    many: 'pipeaux',
  },

  duck: {
    label: (value: string) => `Cliquer sur Nounours : gagner ${value} pipeaux`,
    hint: 'Clique sur Nounours !',
  },

  tabs: {
    ...fr.tabs,
    defenses: 'Équipe',
    contracts: 'Concerts',
    prestige: 'Disque d’or',
  },

  defenses: {
    ...fr.defenses,
    title: 'Équipe de Nounours',
    productionLabel: (rate: string) => `Production : ${rate} pipeaux par seconde`,
    buy: (count: string) => `Recruter ×${count}`,
    buyLabel: (count: string, name: string, price: string) => `Recruter ${count} ${name} pour ${price} pipeaux`,
    tooExpensive: 'Pas assez de pipeaux',
    lockedHint: 'Continue à gagner des pipeaux pour découvrir ce membre de l’équipe.',
    thresholdToast: (name: string, threshold: string) => `${name} : ${threshold} exemplaires, production ×2 ! Grave lourd !`,
    autoBuyLabel: (name: string) => `Recruter automatiquement : ${name}`,
    hiddenAutoBuyUnknown: 'Achat auto : membre de l’équipe inconnu',
  },

  defenseInfo: {
    stagiaire: {
      name: 'Nicolas',
      detail: 'souffle dans un pipeau',
      description: 'Il joue du pipeau du matin au soir, faux mais avec conviction. Chaque fausse note rapporte un pipeau. Logique.',
    },
    antivirus: {
      name: 'Pimprenelle',
      detail: '« Quelle horreur ! »',
      description: 'Elle trie les pipeaux de Nicolas et jette ceux qui puent. C’est la seule qui bosse vraiment, ici.',
    },
    pareFeu: {
      name: 'Échelle de Nounours',
      detail: 'et hop !',
      description: 'Nounours descend gaiement. Il tombe à chaque fois, et les pipeaux tombent de ses poches. Aïe aïe aïe.',
    },
    analysteSoc: {
      name: 'Mixtape de Nounours',
      detail: 'en route vers le disque d’or',
      description: '« Vous allez acheter ma mixtape ? » Non. Mais chaque copie est livrée avec un pipeau, alors ça part quand même.',
    },
    pentester: {
      name: 'Flash info',
      detail: 'c’est pas moi qui le dis',
      description: 'Nounours présente les infos en direct. Aucune n’est vraie : c’est du pipeau. Et le pipeau, ici, c’est la monnaie.',
    },
    honeypot: {
      name: 'Pot de miel',
      detail: 'un ours, du miel, logique',
      description: 'Un pot de miel géant au milieu du salon. Nounours y plonge la tête et ressort couvert de pipeaux. Personne ne sait comment.',
    },
    iaDetection: {
      name: 'Le Patron',
      detail: '« Bonsoir. »',
      description: 'Il appuie sur le bouton des surprises. C’est parti ! Parfois ça fait BOUM. Souvent, en fait.',
    },
    datacenter: {
      name: 'Marchand de sable',
      detail: 'usine à sable',
      description: 'Il devait endormir les enfants. Il a ouvert une usine qui sort des pipeaux à la chaîne. Plus personne ne dort.',
    },
    satellite: {
      name: 'Le Nuage',
      detail: 'taxi de Nounours',
      description: 'Nounours arrive dessus, Nounours repart dessus. Entre les deux, il pleut des pipeaux sur tout le quartier.',
    },
    quantique: {
      name: 'Oscar',
      detail: 'chef du générique',
      description: 'Il répète le générique depuis trois ans. Il ne l’a jamais joué en entier, mais chaque répétition rapporte. Grave lourd.',
    },
    alliance: {
      name: 'Tournée mondiale',
      detail: 'Tipeu World Tour',
      description: 'Nounours joue du pipeau dans toutes les salles des fêtes de la planète. Le public ne comprend rien, il achète quand même.',
    },
    baseLunaire: {
      name: 'Concert sur la Lune',
      detail: 'personne pour se plaindre',
      description: 'Là-haut, aucun voisin ne tape au plafond. Nounours joue enfin à fond, et les pipeaux retombent sur Terre comme des étoiles filantes.',
    },
    stationMartienne: {
      name: 'La Fusée de Nounours',
      detail: 'destination : Mars',
      description: 'Nounours part jouer du pipeau sur Mars. Le compte à rebours dure trois heures parce qu’il recommence à chaque fausse note.',
    },
    bouclierSolaire: {
      name: 'Boule à facettes géante',
      detail: 'accrochée au Soleil',
      description: 'Le Patron l’a suspendue devant le Soleil. Toute la galaxie danse, et chaque reflet retombe en pipeau. Grave lourd.',
    },
    sphereDyson: {
      name: 'Festival intergalactique',
      detail: 'Nounours en tête d’affiche',
      description: 'Des milliards de spectateurs venus de partout. Personne ne connaît les paroles, tout le monde chante quand même.',
    },
    trouNoir: {
      name: 'Le Big Bang',
      detail: 'le dernier bouton du Patron',
      description: 'Le Patron a appuyé sur LE bouton. BOUM. Un nouvel univers est né, entièrement fait de pipeaux. Oups.',
    },
  },

  upgrades: {
    ...fr.upgrades,
    none: 'Aucune amélioration pour l’instant. Continue à agrandir l’équipe !',
    buyLabel: (name: string, price: string) => `Acheter l’amélioration ${name} pour ${price} pipeaux`,
    bought: (name: string) => `Amélioration achetée : ${name} ! J’avoue.`,
  },

  defenseUpgradeInfo: {
    stagiaire: { name: 'Cours de pipeau', text: 'Nicolas apprend enfin trois notes. Les voisins, eux, apprennent à porter des bouchons d’oreilles.' },
    antivirus: { name: 'Gants de ménage', text: 'Pimprenelle trie deux fois plus vite. Elle râle deux fois plus aussi.' },
    pareFeu: { name: 'Échelle rembourrée', text: 'Nounours tombe toujours, mais sur un matelas. OUUUH… BOUM… « J’suis dans le rythme ! »' },
    analysteSoc: { name: 'Solo de pipeau', text: 'Six minutes de pipeau en plein milieu du son. Le public adore. Enfin, il ne part pas.' },
    pentester: { name: 'Bandeau qui défile', text: 'Les fausses infos défilent aussi en bas de l’écran. Deux fois plus de pipeau à la minute.' },
    honeypot: { name: 'Miel de compétition', text: 'Récolté par des abeilles qui font le dab. Plus collant, plus rentable.' },
    iaDetection: { name: 'Gros bouton rouge', text: 'Le Patron a un bouton plus gros. Les surprises font plus BOUM. Il est ravi.' },
    datacenter: { name: 'Sable premium', text: 'Tamisé à la main. Les pipeaux sortent plus vite, et presque droits.' },
    satellite: { name: 'Nuage turbo', text: 'Nounours arrive deux fois plus vite. Il repart aussi deux fois plus vite, mais balek.' },
    quantique: { name: 'Générique en boucle', text: 'Oscar joue le générique sans jamais s’arrêter. Personne ne sait comment l’éteindre.' },
    alliance: { name: 'Bus de tournée', text: 'Un bus violet avec la tête de Nounours peinte dessus. Les fans le suivent, les gendarmes aussi.' },
    baseLunaire: { name: 'Écho lunaire', text: 'Chaque fausse note rebondit sur les cratères et revient deux fois. Les extraterrestres ont porté plainte.' },
    stationMartienne: { name: 'Fusée à pipeau', text: 'Le moteur marche au souffle de Nounours. Ça va plus vite, et ça sonne faux jusque dans l’espace.' },
    bouclierSolaire: { name: 'Lunettes de soleil', text: 'Toute l’équipe en lunettes noires. Plus personne n’est ébloui, tout le monde a l’air de gros forceurs.' },
    sphereDyson: { name: 'Tête d’affiche', text: 'Le nom de Nounours écrit en énorme sur l’affiche. Il a vérifié trois fois l’orthographe.' },
    trouNoir: { name: 'Rembobinage cosmique', text: 'Le Patron rembobine l’univers et rappuie sur le bouton. Deux Big Bang pour le prix d’un.' },
  },

  secretUpgradeInfo: {
    'stagiaires-cdi': {
      name: 'Le générique d’Oscar',
      text: 'Cinq cents Nicolas jouent du pipeau en même temps. Oscar arrive enfin pour dire bonne nuit… EN FAIT NON ! Personne ne dormira ce soir.',
    },
    'stagiaires-associes': {
      name: 'L’orchestre des mille Nicolas',
      text: 'Mille Nicolas, mille pipeaux, une seule fausse note géante. Le marchand de sable a démissionné, gros forceur.',
    },
  },

  globalUpgradeInfo: {
    global1: { name: 'Inventaire des pipeaux', text: 'Pimprenelle a tout compté. Il en manque trois. Nicolas siffle d’un air innocent.' },
    global2: { name: 'Chacun son pipeau', text: 'Plus personne ne souffle dans le pipeau des autres. C’est plus propre, et ça part moins en embrouille.' },
    global3: { name: 'Pipeaux codés', text: 'Nounours joue en langage secret. Même lui ne comprend plus rien, mais ça rapporte grave.' },
    global4: { name: 'Carnet du Patron', text: 'Le Patron note tout dans un petit carnet. Surtout les BOUM. Il y a beaucoup de BOUM.' },
    global5: { name: 'Plan anti-embrouille', text: 'Si ça part en vrille : on débranche, on prévient le Patron, on ne paie jamais rien. OKLM.' },
    global6: { name: 'Chambres séparées', text: 'Nicolas et Pimprenelle ont enfin chacun leur chambre. Les embrouilles restent de l’autre côté du mur.' },
    global7: { name: 'Confiance zéro', text: 'Même Nounours doit montrer patte blanche pour rentrer chez lui. Il râle, mais il la montre.' },
    global8: { name: 'Pipeau planétaire', text: 'La planète entière joue du pipeau. Faux, mais tous ensemble. Bonne nuit… EN FAIT NON !' },
  },

  clickUpgradeInfo: {
    clic1: { name: 'Pipeau en bois', text: 'Il sonne un peu moins faux. Un tout petit peu.' },
    clic2: { name: 'Souffle de champion', text: 'Nounours s’entraîne tous les matins. OHOHOHOH !' },
    clic3: { name: 'Pipeau en or', text: 'Il brille dans le noir. Il sonne toujours faux.' },
    clic4: { name: 'Pipeau légendaire', text: 'On dit qu’il a joué une note juste, une fois. Personne n’y croit : c’est du pipeau.' },
  },

  achievements: {
    ...fr.achievements,
    conditions: {
      clicks: (n: string) => (n === '1' ? 'Cliquer pour la première fois sur Nounours' : `Cliquer ${n} fois sur Nounours`),
      upgradesBought: (n: string) => `Acheter ${n} amélioration${n === '1' ? '' : 's'}`,
      offlineReturns: () => 'Revenir et récupérer des gains hors ligne',
      exports: () => 'Exporter ta partie (une vraie sauvegarde, pas du pipeau !)',
      goldenDucks: (n: string) => (n === '1' ? 'Attraper Titine' : `Attraper Titine ${n} fois`),
      attacksWon: (n: string) => (n === '1' ? 'Éviter une embrouille' : `Éviter ${n} embrouilles`),
      attacksLost: () => 'Se faire avoir par une embrouille (ça arrive, on apprend !)',
      contractsCompleted: (n: string) => (n === '1' ? 'Donner un concert' : `Donner ${n} concerts`),
      prestiges: (n: string) => (n === '1' ? 'Sortir ta mixtape' : `Sortir ta mixtape ${n} fois`),
      platinum: (n: string) => `Avoir ${n} disques d’or`,
      totalEarnings: (n: string) => `Gagner ${n} pipeaux au total`,
      production: (n: string) => `Produire ${n} pipeaux par seconde`,
      owned: (name: string) => `Recruter pour la première fois : ${name}`,
      ownedEach: (n: string) =>
        n === '1' ? 'Avoir au moins un exemplaire de chaque membre de l’équipe' : `Avoir ${n} exemplaires de chaque membre de l’équipe`,
      ownedAny: (n: string) => `Avoir ${n} exemplaires d’un même membre de l’équipe`,
    },
    names: {
      premierCoinCoin: 'Pouêt',
      doigtAgile: 'Gros forceur',
      tendinite: 'Ça pique',
      clicMaster: 'Maître du pipeau',
      argentDePoche: 'Argent de poche',
      petiteEntreprise: 'Petite mixtape',
      millionnaire: 'Millionnaire en pipeaux',
      centMillions: 'Grave lourd',
      milliardaire: 'Baignoire de pipeaux',
      billionnaire: 'Océan de pipeaux',
      goutteAGoutte: 'OKLM',
      robinet: 'J’suis dans le rythme',
      cascade: 'Ça part en vrille',
      raz: 'Pom-popopom',
      premierStagiaire: 'Arrête, Nicolas',
      premierAntivirus: 'Quelle horreur !',
      premierPareFeu: 'Mon échelle, et hop !',
      premierAnalyste: 'Écoutez mon nouveau son',
      premierPentester: 'C’est les infos !',
      premierHoneypot: 'La tête dans le pot',
      premiereIa: 'Bonsoir Patron',
      premierDatacenter: 'Plus personne ne dort',
      defenseEnProfondeur: 'Toute la bande',
      collectionneur: 'Collectionneur',
      centurion: 'Cent Nicolas, c’est trop',
      premiereAmelioration: 'Mise à niveau',
      bienEquipe: 'Bien équipé',
      toutEquipe: 'Équipement complet',
      bonRetour: 'Bonne nuit… EN FAIT NON !',
      sauvegardePrudente: 'Pas du pipeau',
      premierSatellite: 'Sur mon nuage',
      premierQuantique: 'Salut Oscar',
      premiereAlliance: 'World tour',
      premiereBaseLunaire: 'Un petit pas pour Nounours',
      doigtDeFer: 'Gros gros forceur',
      galaxie: 'Galaxie de pipeaux',
      univers: 'Tout l’univers en pipeau',
      tsunami: 'Ça déborde de partout',
      grandCollectionneur: 'Toute la smala',
      legion: 'Deux cents Nicolas, au secours',
      arsenalComplet: 'Full équipé',
      coinCoinDore: 'Coucou Titine',
      chasseurDOr: 'Ami des oiseaux',
      premiereVictoire: 'Même pas peur',
      forteresse: 'Inembrouillable',
      leconRetenue: 'Balek, on apprend',
      premierClient: 'Premier concert',
      carnetDAdresses: 'Tournée des salles des fêtes',
      affaireConclue: 'Ma mixtape est sortie',
      collectionPlatine: 'Mur de disques d’or',
      premiereStationMartienne: 'Nounours sur Mars',
      premierBouclierSolaire: 'Disco galactique',
      premiereSphereDyson: 'Tout le monde chante',
      premierTrouNoir: 'BOUM cosmique',
      coffreCosmique: 'Plus de place pour les pipeaux',
      deluge: 'Ça déborde de l’univers',
      collectionneurUltime: 'La smala au complet',
      armeeDeClones: 'Cinq cents Nicolas',
      accroAuxAmeliorations: 'Jamais assez',
      serialEntrepreneur: 'Dix mixtapes, OKLM',
    },
  },

  stats: {
    ...fr.stats,
    clicks: 'Clics sur Nounours',
    defensesBought: 'Membres recrutés',
    goldenDucks: 'Titine attrapée',
    attacksWon: 'Embrouilles évitées',
    attacksLost: 'Embrouilles subies',
    contractsCompleted: 'Concerts donnés',
    prestiges: 'Mixtapes sorties',
  },

  offline: {
    ...fr.offline,
    title: 'Bonne nuit… EN FAIT NON !',
    away: (time: string) => `Tu as roupillé pendant ${time}.`,
    gain: (amount: string) => `Pendant ce temps, ton équipe a produit ${amount} pipeaux.`,
    halfRate: 'Hors ligne, ton équipe joue du pipeau à 50 % de son rythme.',
    perkFullRate: 'Avantage « Insomnie » : hors ligne, ton équipe joue du pipeau à 100 %.',
    capped: (max: string) => `Au-delà de ${max}, même le Marchand de sable s’est endormi.`,
    collect: 'Ramasser',
  },

  tips: {
    label: 'Flash info',
    next: 'Flash info suivant',
    list: [
      'Flash info : un mot de passe comme « nounours123 », c’est du pipeau. Une phrase de passe de quatre mots au hasard, c’est du solide.',
      'Flash info : un mot de passe long bat un mot de passe compliqué. La longueur compte plus que les symboles.',
      'Flash info : un gestionnaire de mots de passe retient tout à ta place. Un mot de passe différent par site, sans effort.',
      'Flash info : le même mot de passe partout, c’est une seule clé pour toutes tes portes. Même Nounours ne fait pas ça.',
      'Flash info : active la double authentification. Si ton mot de passe fuite, l’intrus reste dehors, comme le Patron sans son badge.',
      'Flash info : une appli d’authentification ou une clé de sécurité protège mieux qu’un code reçu par SMS.',
      'Flash info : les clés d’accès (passkeys) remplacent le mot de passe et résistent au phishing. Grave lourd.',
      'Flash info : fais les mises à jour vite. Elles bouchent des failles de sécurité. Balek de l’icône qui clignote ? Non.',
      'Flash info : active les mises à jour automatiques sur ton téléphone, ton ordinateur et ton navigateur.',
      'Flash info : règle 3-2-1. Trois copies de tes fichiers, sur deux supports, dont une hors de chez toi.',
      'Flash info : une sauvegarde jamais testée, c’est peut-être du pipeau. Essaie de restaurer un fichier de temps en temps.',
      'Flash info : garde une sauvegarde débranchée. Un rançongiciel ne peut pas abîmer ce qu’il ne voit pas.',
      'Flash info : ta banque ne te demandera jamais ton mot de passe ni un code reçu par SMS. Personne d’honnête non plus.',
      'Flash info : un message urgent qui te presse de cliquer ? Respire, puis vérifie par un autre moyen. C’est souvent du pipeau.',
      'Flash info : « Achète des cartes cadeaux et envoie-moi les codes » ? C’est une arnaque, même si ça a l’air de venir du Patron.',
      'Flash info : un SMS « colis en attente, payez les frais » avec un lien ? Grand classique de l’arnaque.',
      'Flash info : avant de cliquer, regarde l’adresse du lien. Elle doit correspondre exactement au vrai site.',
      'Flash info : le cadenas dans la barre d’adresse veut dire « connexion chiffrée », pas « site honnête ».',
      'Flash info : « Coucou, c’est moi, j’ai changé de numéro, envoie-moi des sous » ? Appelle la personne sur son ancien numéro.',
      'Flash info : une fenêtre qui hurle « Votre PC est infecté, appelez ce numéro ! » ? Faux support. N’appelle pas.',
      'Flash info : une clé USB trouvée par terre, on ne la branche pas. Même si elle a une étiquette « mixtape de Nounours ».',
      'Flash info : verrouille ton écran quand tu t’éloignes. Sinon Nicolas va changer ton fond d’écran.',
      'Flash info : change le mot de passe par défaut de ta box et de tes objets connectés.',
      'Flash info : installe tes applis depuis les boutiques officielles et regarde les autorisations qu’elles demandent.',
      'Flash info : sur un Wi-Fi public, vérifie le nom exact du réseau. Un faux peut porter un nom presque identique.',
      'Flash info : les questions secrètes se devinent facilement. Réponds par une phrase inventée, gardée dans ton gestionnaire.',
      'Flash info : compte piraté ? Change le mot de passe, active la double authentification, puis préviens tes contacts.',
      'Flash info : Nounours a perdu son échelle. C’est pas moi qui le dis, c’est les infos.',
      'Flash info : la mixtape de Nounours ne se vend toujours pas. Les experts parlent d’un « pipeau de trop ».',
      'Flash info : Pimprenelle a trouvé un pipeau dans la crêpe. Enquête en cours.',
      'Flash info : le Patron a appuyé sur le bouton des surprises. Ça a fait BOUM. Personne n’est surpris.',
      'Flash info : Titine a fait coucou 4 000 fois aujourd’hui. Nouveau record.',
      'Flash info : le Marchand de sable est en grève. Les enfants, eux, sont ravis.',
      'Flash info : Nicolas a appris une nouvelle note. Les voisins ont déménagé.',
      'Flash info : « Bonne nuit… » EN FAIT NON. La rédaction s’excuse pour la gêne occasionnée.',
      'Flash info : les enfants ont compté jusqu’à trois. Il a fallu quatre minutes et beaucoup de « 1 ».',
      'Flash info : Nounours a fait le dab. Il ne l’a jamais refait.',
      'Flash info : selon une étude, 100 % des pipeaux sonnent faux. Les 0 % restants aussi.',
      'Flash info : il pleut des pipeaux sur la chambre des enfants. Prenez un parapluie.',
      'Flash info : Oscar répète son générique depuis trois ans. Il est presque prêt.',
      'Flash info : un pipeau a été aperçu dans le pot de miel. Nounours dément tout.',
      'Flash info : le Patron a dit « Bonsoir ». C’était le matin.',
      'Flash info : « Pom-popopom », a déclaré Nounours. La rédaction n’a pas compris non plus.',
      'Flash info : boire de l’eau, faire des pauses et mettre à jour son navigateur. Même les gros forceurs le font.',
    ],
  },

  golden: {
    label: 'Attraper Titine : tous les gains ×5 pendant 30 secondes',
    spawned: 'Titine traverse l’écran en faisant coucou ! Attrape-la vite.',
    caught: '« Voyons, arrête Titine ! » Tous les gains ×5 pendant 30 secondes !',
    effect: fr.golden.effect,
  },

  urssaf: {
    ...fr.urssaf,
    title: 'Contrôle de l’URSSOFA\u202F!',
    acronym: 'Union de Recouvrement des Sous Sur les Oreillers, Fauteuils et Assimilés',
    text: 'Un contrôleur en peignoir a trouvé des pipeaux non déclarés sous l’oreiller de Nounours. Redressement, boloss : la production de l’équipe baisse de moitié pendant 10 minutes de jeu.',
    note: 'Recharger la page ? Balek, l’URSSOFA a tout noté dans son petit carnet. Tu ne perds ni pipeaux ni membres de l’équipe.',
    tipLabel: 'Flash info',
    tip: 'Un SMS «\u00A0officiel\u00A0» qui réclame un paiement urgent par un lien, c’est souvent du pipeau. Ne clique pas : tape toi-même l’adresse du vrai site pour vérifier.',
    pay: 'Raquer en râlant',
    effect: (time: string) => `URSSOFA\u202F: production −50\u00A0%, encore ${time}`,
    ended: 'L’URSSOFA est repartie faire la sieste. Production rétablie, grave lourd !',
  },

  attacks: {
    ...fr.attacks,
    names: { phishing: 'Du pipeau', ddos: 'Les 1-1-1-1', ransomware: 'Trou de mémoire', bruteforce: 'Le gros forceur', trojan: 'Le cadeau piégé' },
    warning: (name: string) => `Embrouille\u202F: ${name}\u202F!`,
    warningHint: (seconds: string) => `Réagis (encore ${seconds}\u00A0s) ou ignore-la : rien ne sera perdu.`,
    defend: 'Y aller',
    successTitle: 'Embrouille évitée ! Grave lourd !',
    failureTitle: 'Raté ! C’est pas grave… EN FAIT SI.',
    successGain: (amount: string) => `Ta réactivité t’a rapporté ${amount} pipeaux.`,
    failurePenalty: 'Ta production baisse de moitié pendant 2 minutes. Tu ne perds ni pipeaux ni membres de l’équipe.',
    failureShielded: 'Ton Anti-embrouille en or encaisse le coup : ta production ne baisse pas. Balek.',
    lessons: {
      phishing:
        'Comme dans la vraie vie : vérifie l’adresse de l’expéditeur, méfie-toi de l’urgence, et ne donne jamais un mot de passe, un code ou une carte cadeau par message.',
      ddos: 'Quand tout le monde crie en même temps, plus personne ne s’entend. Une attaque DDoS fait pareil avec un site web : des millions de fausses visites qui le saturent.',
      ransomware:
        'Nounours aurait dû noter son son quelque part. Toi, sauvegarde tes fichiers : un rançongiciel ne peut rien contre une copie débranchée.',
      bruteforce:
        'Un robot qui essaie tous les mots de passe, c’est un gros forceur. Contre lui : une phrase de passe longue, une différente par site (un gestionnaire de mots de passe s’en souvient), et la double authentification.',
      trojan:
        'Un cheval de Troie, c’est un cadeau piégé : un fichier ou une appli qui cache un programme malveillant. On installe seulement depuis les boutiques et réglages officiels.',
    },
    phishing: {
      ...fr.attacks.phishing,
      intro: 'Trois messages viennent d’arriver. L’un d’eux, c’est du pipeau : lequel ?',
      right: 'Bien vu, c’était du pipeau !',
      wrong: 'Raté : le pipeau, c’était un autre message.',
      fraudBadge: 'Du pipeau',
    },
    ddos: {
      ...fr.attacks.ddos,
      intro: (target: string, seconds: string) =>
        `Les enfants comptent jusqu’à trois : « 1… 2… 1-1-1-1-1 ! » Calme ${target} braillards en ${seconds} secondes.`,
      robot: 'Calmer cet enfant',
      progress: (hits: string, target: string) => `${hits} / ${target} enfants calmés`,
    },
    ransomware: {
      ...fr.attacks.ransomware,
      memorize: 'Nounours a oublié son nouveau son ! Mémorise la suite pour la lui rappeler :',
      reproduce: 'Rejoue la suite dans le même ordre :',
      symbols: ['Pipeau', 'Échelle', 'Œuf', 'Poêle', 'Nuage', 'Note de musique'],
      ready: 'C’est parti !',
    },
    bruteforce: {
      ...fr.attacks.bruteforce,
      intro: 'Un gros forceur essaie d’ouvrir le coffre à pipeaux en devinant le code ! À chaque manche, choisis le plus solide.',
      wrong: 'Raté : le gros forceur aurait deviné ce code. Le plus solide était :',
    },
    trojan: {
      ...fr.attacks.trojan,
      intro: 'Des cadeaux arrivent sur le plateau, mais l’un d’eux est piégé ! Laisse entrer ce qui est sûr, bloque le reste.',
      wrongAllowed: 'Raté : tu as laissé entrer le cadeau piégé. Gros boloss.',
      timeUp: 'Raté : trop lent, le cadeau piégé est passé.',
    },
  },

  phishingScenarios: [
    {
      messages: [
        { from: 'Le Patron', address: 'patron@plateau-tele.example', subject: 'Répétition du Flash info demain à 18 h. Bonsoir.' },
        { from: 'Pimprenelle', address: 'pimprenelle@chambre-des-enfants.example', subject: 'Tu peux ramener des œufs pour les crêpes ?' },
        { from: 'Le Patron', address: 'patron@plateau-tele-urgent.example', subject: 'URGENT : achète 3 cartes cadeaux et envoie-moi les codes. N’en parle à personne.' },
      ],
      fraud: 2,
      clue: 'L’adresse n’est pas celle du Patron (plateau-tele-urgent au lieu de plateau-tele), le message presse, demande le secret et des codes de cartes cadeaux. On vérifie toujours en appelant la personne.',
    },
    {
      messages: [
        { from: 'Sable Express', address: 'suivi@sable-express.example', subject: 'Colis de sable bloqué : payez 1,99 € de frais sur sable-express-paiement.example' },
        { from: 'Nicolas', address: 'nicolas@chambre-des-enfants.example', subject: 'J’ai appris une nouvelle note au pipeau !!!' },
        { from: 'Radio Pom-Pom', address: 'info@radio-pompom.example', subject: 'Ta mixtape passe ce soir à 3 h du matin.' },
      ],
      fraud: 0,
      clue: 'Des frais surprise à payer en urgence, et un lien vers un autre site que celui du livreur : c’est l’arnaque au colis, un grand classique.',
    },
    {
      messages: [
        { from: 'Pipeau Store', address: 'commandes@pipeau-store.example', subject: 'Ta commande de 12 pipeaux a été expédiée.' },
        { from: 'Support Pipeau Store', address: 'support@pipeau-st0re.example', subject: 'Ton compte va être supprimé : reconnecte-toi ici pour ne rien perdre.' },
        { from: 'Titine', address: 'titine@nid-douillet.example', subject: 'Coucou ! Coucou ! Coucou !' },
      ],
      fraud: 1,
      clue: 'Regarde bien l’adresse : pipeau-st0re avec un zéro à la place du « o ». Les escrocs imitent les vrais noms à une lettre près.',
    },
    {
      messages: [
        { from: 'Loterie du Disque d’or', address: 'gagnant@loterie-disque-or.example', subject: 'Ta mixtape a gagné 10 000 € ! Envoie vite tes coordonnées bancaires.' },
        { from: 'Oscar', address: 'oscar@generique.example', subject: 'Je passerai dire bonne nuit vers 20 h. Pour de vrai, cette fois.' },
        { from: 'Crêperie du coin', address: 'contact@creperie-du-coin.example', subject: 'Ta table est réservée samedi à midi.' },
      ],
      fraud: 0,
      clue: 'On ne gagne pas à une loterie à laquelle on n’a pas joué. Et personne n’a besoin de tes coordonnées bancaires pour te verser un gain.',
    },
    {
      messages: [
        { from: 'Banque du Pipeau', address: 'releves@banque-du-pipeau.example', subject: 'Ton relevé de décembre est disponible dans ton espace client.' },
        { from: 'Le Patron', address: 'patron@plateau-tele.example', subject: 'Bravo pour l’émission d’hier, Nounours. Enfin, presque.' },
        { from: 'Banque du Pipeau', address: 'alerte@banque-du-pipeau-securite.example', subject: 'Compte bloqué ! Donne-nous le code reçu par SMS pour le débloquer.' },
      ],
      fraud: 2,
      clue: 'L’adresse ajoute « -securite » au vrai nom de la banque, et elle réclame un code reçu par SMS. Une banque ne le demande jamais : ce code sert à valider une opération à ta place.',
    },
    {
      messages: [
        { from: 'Pimprenelle', address: 'pimprenelle@chambre-des-enfants.example', subject: 'Le goûter est à 16 h, n’oublie pas les crêpes.' },
        { from: 'Nicolas (nouveau compte)', address: 'nicolas.nouveau.compte@messagerie.example', subject: 'C’est moi Nicolas, j’ai perdu mon téléphone, envoie-moi 50 € vite !' },
        { from: 'Médiathèque', address: 'contact@mediatheque-pompom.example', subject: 'Ton livre « Le pipeau pour les nuls » est à rendre avant le 20.' },
      ],
      fraud: 1,
      clue: 'Un proche qui change soudain de compte ou de numéro et réclame de l’argent en urgence : c’est l’arnaque « coucou, c’est moi ». Appelle-le sur son numéro habituel pour vérifier.',
    },
  ],

  passwordRounds: [
    {
      passwords: ['nounours123', 'Pipeau2018!', 'echelle-crepe-nuage-tambour'],
      strong: 2,
      clue: 'Une phrase de passe de plusieurs mots est bien plus longue, donc bien plus dure à deviner… et plus facile à retenir qu’un son de Nounours.',
    },
    {
      passwords: ['P1p3@u', 'pipeaupipeau', 'la poele vole sous la lune rousse'],
      strong: 2,
      clue: 'Remplacer des lettres par des chiffres ou des symboles (1 pour i, @ pour a) ne trompe pas les robots : ils connaissent ces astuces par cœur.',
    },
    {
      passwords: ['pimprenelle-nicolas-2018', 'Titine1', 'girafe-cuillere-orage-banquise'],
      strong: 2,
      clue: 'Des prénoms de la famille et une année, ça se devine vite. Des mots tirés au hasard, sans lien avec toi, résistent bien mieux.',
    },
    {
      passwords: ['bonsoir', 'Bonsoir!', 'bonsoir-le-patron-mange-des-crepes'],
      strong: 2,
      clue: 'Une majuscule au début et un point d’exclamation à la fin, c’est le premier réflexe… et le premier essai du gros forceur. La longueur compte bien plus.',
    },
    {
      passwords: ['111111', '1-1-1-1', 'le-marchand-range-son-sable-mouille'],
      strong: 2,
      clue: '« 111111 » fait partie des mots de passe les plus utilisés au monde : c’est un des tout premiers que les robots essaient. Même compté jusqu’à trois.',
    },
    {
      passwords: ['MonCodeSecret', 'Azerty!1', 'violon-tulipe-ballon-banquise'],
      strong: 2,
      clue: 'Quatre mots sans rapport entre eux, c’est long et imprévisible. Un gestionnaire de mots de passe peut aussi en créer un différent pour chaque site.',
    },
  ],

  trojanItems: [
    { label: 'nouveau_son.mp3.exe', detail: 'Envoyé par un inconnu « de la part de Nounours »', safe: false, clue: 'Double extension : « .mp3.exe » est un programme déguisé en musique.' },
    { label: 'Mise à jour du lecteur de musique', detail: 'Lancée depuis ses propres réglages', safe: true, clue: 'Les mises à jour faites depuis les réglages officiels corrigent des failles : on les installe vite.' },
    { label: 'Nettoyeur de pipeaux miracle', detail: 'Une fenêtre crie « Ton ordi est infecté ! Télécharge-moi ! »', safe: false, clue: 'Les fausses alertes qui poussent à télécharger un « nettoyeur » sont un piège classique.' },
    { label: 'Appli d’accordeur', detail: 'Depuis la boutique officielle du téléphone, avec beaucoup d’avis', safe: true, clue: 'Les boutiques officielles vérifient les applis. Ce n’est pas parfait, mais c’est bien plus sûr qu’un site au hasard.' },
    { label: 'Partition d’un inconnu', detail: 'Elle demande d’« activer les macros » pour s’afficher', safe: false, clue: 'Un document qui exige d’activer les macros peut lancer un programme caché. Dans le doute, on n’active rien.' },
    { label: 'Photos du goûter', detail: 'Partagées par Pimprenelle dans l’album de la famille', safe: true, clue: 'Un partage attendu, par quelqu’un que tu connais, dans l’outil habituel : pas de raison de s’inquiéter.' },
    { label: 'Logiciel de musique « cracké »', detail: 'Gratuit sur un forum louche', safe: false, clue: 'Les logiciels piratés sont un des moyens préférés pour cacher un cheval de Troie.' },
    { label: 'Correctif de sécurité', detail: 'Proposé par le système de ton ordinateur', safe: true, clue: 'Les correctifs du système bouchent des failles connues : c’est l’une des meilleures protections.' },
    { label: 'Clé USB trouvée sous le lit', detail: 'Étiquette : « Sons secrets du Marchand de sable »', safe: false, clue: 'Une clé trouvée peut contenir un programme piégé. On la jette ou on la confie à quelqu’un du métier, sans la brancher.' },
    { label: 'Extension « Pipeaux gratuits »', detail: 'Elle veut lire toutes les pages que tu visites', safe: false, clue: 'Une extension qui demande à tout lire peut espionner tes comptes. On n’installe que ce qui est utile et connu.' },
  ],

  contracts: {
    ...fr.contracts,
    title: 'Concerts',
    intro: 'On t’invite à jouer quelque part. Signer coûte un peu de production, le concert en rapporte bien plus et continue même quand le jeu est fermé.',
    oneAtATime: 'Un seul concert à la fois.',
    twoAtATime: 'Grâce à ta célébrité, deux concerts à la fois.',
    start: 'Signer',
    startLabel: (name: string, price: string) => `Signer le concert ${name} pour ${price} pipeaux`,
    rewardEstimate: (amount: string) => `soit environ ${amount} pipeaux aujourd’hui`,
    locked: (amount: string) => `Disponible après ${amount} pipeaux gagnés pendant la partie`,
    busy: 'Un autre concert est en cours',
    done: (name: string, amount: string) => `Concert terminé : ${name} ! +${amount} pipeaux`,
    started: (name: string) => `Concert signé : ${name}. C’est parti !`,
    names: {
      boulangerie: 'Goûter chez Pimprenelle',
      dentiste: 'Kermesse de l’école',
      lycee: 'Radio Pom-Pom',
      banque: 'Plateau du Flash info',
      hopital: 'Festival en plein air',
      agenceSpatiale: 'Concert sur la Lune',
    },
    briefs: {
      boulangerie: 'Jouer trois notes de pipeau. Crêpes offertes, ne pas demander la recette.',
      dentiste: 'Tenir le stand pipeau. Le Patron s’occupe de la buvette, hélas.',
      lycee: 'Passer la mixtape à l’antenne. À 3 h du matin, mais quand même.',
      banque: 'Présenter les infos sans dire de bêtises. EN FAIT NON.',
      hopital: 'Faire chanter vingt mille personnes : « Pom-popopom ! »',
      agenceSpatiale: 'Le Marchand de sable fournit la poussière d’étoiles, Oscar fait le générique.',
    },
  },

  prestige: {
    ...fr.prestige,
    title: 'Disque d’or',
    intro: 'Sors ta mixtape : tu reçois des disques d’or, puis tout recommence dans la chambre des enfants, avec un bonus permanent.',
    platinum: (count: string) => `${count} disque${count === '1' ? '' : 's'} d’or`,
    locked: (amount: string) => `La mixtape pourra sortir à 1 Md de pipeaux gagnés depuis toujours. Encore ${amount}.`,
    gain: (count: string) => `Sortir la mixtape maintenant rapporte ${count} disque${count === '1' ? '' : 's'} d’or.`,
    noGain: 'Sortir la mixtape maintenant ne rapporterait aucun disque d’or.',
    nextAt: (amount: string) => `Prochain disque d’or à ${amount} pipeaux gagnés depuis toujours.`,
    sell: 'Sortir la mixtape',
    perkLocked: (count: string) => `À ${count} disques d’or`,
    perks: {
      offline12h: { name: 'Grasse matinée', text: 'Gains hors ligne jusqu’à 12 h au lieu de 8 h.' },
      secondContract: { name: 'Tourneur pro', text: 'Deux concerts en même temps.' },
      autoBuy: { name: 'Le Patron gère', text: 'Recrutement automatique, à activer membre par membre.' },
      goldenFrequency: { name: 'Graines pour oiseaux', text: 'Titine passe deux fois plus souvent.' },
      offlineFull: { name: 'Insomnie', text: 'Hors ligne, l’équipe joue à 100 % au lieu de 50 %. Plus personne ne dort.' },
      goldenLonger: { name: 'Titine en tournée', text: 'Le bonus de Titine dure 60 secondes au lieu de 30.' },
      attackShield: { name: 'Anti-embrouille en or', text: 'Une embrouille subie ne réduit plus la production. Balek.' },
      platinumLegend: { name: 'Légende du pipeau', text: 'Toute la production ×2, pour toujours. Grave lourd.' },
    },
    confirmTitle: 'Sortir la mixtape ?',
    confirmGain: (count: string, total: string) => `Tu reçois ${count} disques d’or (${total} au total).`,
    lostMoney: (amount: string) => `${amount} pipeaux`,
    lostDefenses: (count: string) => `${count} membres de l’équipe`,
    lostContracts: (count: string) => `${count} concert${count === '1' ? '' : 's'} en cours`,
    kept: 'tes disques d’or, tes succès, tes statistiques et tes réglages.',
    confirm: 'Sortir la mixtape',
    cancel: 'Pas encore',
    done: (count: string) => `Mixtape sortie : +${count} disques d’or ! Retour dans la chambre des enfants, en plus fort.`,
  },

  decor: {
    names: {
      garage: 'Chambre des enfants',
      bureau: 'Studio d’enregistrement',
      tour: 'Plateau télé',
      centreMondial: 'Tournée mondiale',
    },
    label: (name: string) => `Quartier général de Nounours : ${name}`,
    moved: (name: string) => `Nounours déménage : ${name} ! Pom-popopom !`,
  },

  ending: {
    title: 'Fin du jeu : y a plus de pipeaux, boloss !',
    headline: 'Un gogol de pipeaux',
    number: '10¹⁰⁰, un 1 suivi de 100 zéros',
    lines: [
      'Nounours et son équipe ont créé tous les pipeaux possibles dans l’univers. Il n’en reste plus un seul à souffler.',
      'C’est bien plus que le nombre d’atomes dans tout l’univers observable (environ 10⁸⁰). Même le Marchand de sable n’a plus de place pour son sable. Balek, c’est la fin.',
      'Le jeu est terminé. Bonne nuit les tipeu… et cette fois, EN FAIT OUI !',
    ],
    tip: 'Flash info avant dodo : une sauvegarde, ça se teste. Vérifie de temps en temps que tu sais vraiment récupérer tes fichiers.',
    summaryTitle: 'Ta carrière',
    platinumLabel: 'Disques d’or',
    restartInfo:
      'La partie recommence entièrement à zéro, dans la chambre des enfants : pipeaux, équipe, disques d’or, succès et statistiques. Tes réglages sont gardés.',
    restart: 'Retour dans la chambre des enfants',
    done: 'Un nouvel univers commence. Gros forceur, va !',
  },

  more: {
    ...fr.more,
    importErrors: {
      ...fr.more.importErrors,
      format: 'Ce code n’est pas une sauvegarde de ce jeu. Vérifie qu’il est complet.',
    },
    resetHelp: 'Efface complètement la partie, disques d’or compris.',
    resetConfirmText: 'Tout sera perdu : pipeaux, équipe et progression. Cette action est définitive. Pour de vrai, pas en fait non.',
    resetDone: 'Nouvelle partie, retour dans la chambre des enfants !',
    about:
      'Un jeu sans compte, sans publicité et sans traceur. Ta partie reste dans ton navigateur. Pipeau Tycoon est une parodie de la parodie « Bonne nuit les tipeu », sans lien avec ses auteurs ni avec l’émission d’origine. Les dessins sont originaux, les marques et adresses sont inventées.',
  },

  install: {
    ...fr.install,
    help: 'Ajoute le jeu à ton écran d’accueil : il s’ouvre comme une appli et se lance même sans connexion.',
    done: 'C’est fait : Nounours t’attend sur ton écran d’accueil !',
  },
};
