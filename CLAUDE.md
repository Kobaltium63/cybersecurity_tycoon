# Projet : Cybersecurity Tycoon

Ce document est la référence du projet pour toutes les sessions de travail.

## 1. Le projet en bref

- **Nom** : Cybersecurity Tycoon
- **Dépôt** : https://github.com/Kobaltium63/cybersecurity_tycoon (public, branche `main`)
- **Adresse du jeu** : https://kobaltium63.github.io/cybersecurity_tycoon/
- **Langue** : français. Tous les textes sont rangés dans un fichier à part, pour pouvoir ajouter l'anglais plus tard.
- **Public** : joueurs occasionnels, sans connaissance en cybersécurité.
- **Ton** : humoristique et bienveillant, avec de vraies notions de sécurité expliquées simplement.

**Histoire** : le joueur démarre dans un garage avec un vieux PC et finit à la tête d'un empire mondial de la cybersécurité.

**Monnaie** : le mini-canard, un petit canard jaune en plastique. C'est un clin d'œil au « rubber duck debugging » des développeurs.

**Boucle de jeu** : cliquer sur le canard → gagner des mini-canards → acheter des défenses qui en produisent seules → débloquer le palier suivant → revendre l'entreprise (prestige) et repartir plus fort.

### Vocabulaire à respecter

| Terme | Sens |
| --- | --- |
| Mini-canard | La monnaie du jeu |
| Canard doré | Le bonus qui traverse l'écran au hasard |
| Canard de platine | La monnaie de prestige, permanente |
| Défense | Un des 16 générateurs de mini-canards |
| Partie | La période entre deux prestiges |

## 2. Économie du jeu

### Les 16 défenses

| # | Défense | Prix de départ | Production/s |
| --- | --- | ---: | ---: |
| 1 | Stagiaire (mot de passe : 1234) | 10 | 0,05 |
| 2 | Antivirus | 120 | 0,5 |
| 3 | Pare-feu | 3 000 | 4,5 |
| 4 | Analyste SOC | 20 000 | 34 |
| 5 | Pentester | 300 000 | 320 |
| 6 | Honeypot (pot de miel) | 5 000 000 | 3 200 |
| 7 | IA de détection | 90 000 000 | 34 000 |
| 8 | Datacenter sous-marin | 1 800 000 000 | 400 000 |
| 9 | Satellites de veille | 36 000 000 000 | 4 700 000 |
| 10 | Ordinateur quantique | 750 000 000 000 | 55 000 000 |
| 11 | Alliance mondiale | 16 000 000 000 000 | 700 000 000 |
| 12 | Base lunaire | 350 000 000 000 000 | 9 000 000 000 |
| 13 | Station martienne | 8 × 10¹⁵ | 120 000 000 000 |
| 14 | Bouclier solaire | 1,9 × 10¹⁷ | 1 600 000 000 000 |
| 15 | Sphère de Dyson | 4,5 × 10¹⁸ | 21 000 000 000 000 |
| 16 | Trou noir de quarantaine | 1,1 × 10²⁰ | 280 000 000 000 000 |

Étape 7 : le Pare-feu est passé de 1 500 à 3 000, et la production des défenses 4 à 8 a baissé d'environ 15 %.

Grosse mise à jour (demandée par Baptiste) : les défenses 9 à 12 arrivent après le Datacenter. D'une défense à la suivante, le prix est multiplié par 20 à 22 et la production par 12 à 13, comme entre le Pentester et le Datacenter : chaque nouvelle défense met un peu plus longtemps à se rembourser que la précédente. Les défenses 13 à 16 (deuxième série) suivent les mêmes écarts.

Une défense apparaît quand les gains de la partie atteignent 50 % de son prix de départ. La suivante est affichée en silhouette avec « ??? ».

### Formules

- **Prix du prochain exemplaire** : prixDepart × 1,15^possédés
- **Prix de k exemplaires** : prixDepart × 1,15^possédés × (1,15^k − 1) / 0,15
- **Bonus de quantité** : la production d'une défense double à 10, 25, 50 et 100 exemplaires, puis tous les 50 (150, 200…). Ce bonus est automatique et gratuit.
- **Production totale** : somme des défenses × bonus de prestige × bonus de succès × améliorations de fin de partie × bonus temporaires
- **Valeur d'un clic** : 1 × bonus de prestige + 1 % de la production par seconde

Les calculs gardent les décimales ; seul l'affichage arrondit. Les prix affichés sont arrondis au supérieur. Les nombres JavaScript standards suffisent, sans bibliothèque de grands nombres.

### Valeurs de contrôle pour les tests

| Cas | Résultat attendu |
| --- | --- |
| 51e Antivirus (50 possédés) | environ 130 039 |
| 10 premiers Stagiaires, achetés ensemble | environ 203,04 |
| Canards de platine pour 1 milliard de gains cumulés | 10 |
| Canards de platine pour 4 milliards | 20 |
| Canards de platine pour 100 milliards | 100 |

### Rythme visé

Ces temps viennent de la simulation `npm run simulate`, faite avec le vrai code du jeu : un joueur qui achète toujours au mieux, avec 3 clics par seconde pendant 30 minutes, puis un clic toutes les 2 secondes. Depuis l'étape 4, elle compte tous les bonus : améliorations, succès, canard doré attrapé, attaques repoussées et contrats enchaînés. Elle compte aussi le malus des contrôles de l'URSSOUF. Sans aucun bonus, le même joueur met environ deux fois plus de temps.

| Moment | Temps de jeu |
| --- | --- |
| Antivirus | 1 min |
| Pare-feu | 9 min |
| Analyste SOC | 17 min |
| Pentester | 34 min |
| Honeypot | 58 min |
| IA de détection | 1 h 37 |
| Premier prestige disponible | 2 h |
| Datacenter sous-marin | 2 h 45 |

Depuis l'étape 7, la simulation joue aussi une longue session de 6 heures, en revendant l'entreprise dès qu'une revente double ses canards de platine. La meilleure production atteinte (sans bonus temporaires) doit rester sous ces plafonds :

| Temps de jeu | Production maximale |
| --- | ---: |
| 1 h | 20 k/s |
| 3 h | 500 k/s |
| 6 h | 15 M/s (10 M/s avant le deuxième durcissement des attaques) |

Le premier prestige arrive volontairement avant le Datacenter : le joueur le débloque en général à sa deuxième partie.

Objectif une fois tous les bonus ajoutés : premier prestige entre 1 h 30 et 2 h 30, parties suivantes plus courtes. Crée un script `npm run simulate` qui rejoue cette simulation avec le vrai code du jeu, et utilise-le avant tout changement d'équilibrage. Préviens-moi avant de modifier un chiffre de ce document.

## 3. Fonctionnalités

### Améliorations à acheter

- Une par défense : production × 1,5. Prix : 50 fois le prix de départ. Condition : posséder 15 exemplaires.
- Quatre pour le clic : la part de production par clic passe à 2 %, 3 %, 4 % puis 5 %. Prix : 10 000, 1 million, 100 millions, 10 milliards.
- Une secrète, « Stagiaires en CDI » : production des Stagiaires × 1 000. Invisible avant 450 Stagiaires, montrée avec un cadenas de 450 à 499, achetable à 500. Prix : 10³⁰. Avec la hausse de 15 % par exemplaire, 500 Stagiaires coûtent environ 1,5 × 10³² : c'est un secret pour les plus acharnés.
- Une deuxième secrète, « Stagiaires associés » (demandée par Baptiste) : production des Stagiaires encore × 1 000 (× 1 000 000 avec la précédente). Invisible avant 950 Stagiaires, montrée avec un cadenas de 950 à 999, achetable à 1 000. Prix : 10⁶⁰. 1 000 Stagiaires coûtent environ 3,5 × 10⁶² au total. Dans Pipeau Tycoon : « L'orchestre des mille Nicolas ».
- Huit de fin de partie (demandées par Baptiste) : chacune multiplie toute la production par 1,25 (environ × 6 pour les huit). Prix : 2 × 10¹⁷, puis × 10 à chaque niveau, jusqu'à 2 × 10²⁴ pour la dernière. Chaque niveau demande le précédent et apparaît quand les gains de la partie atteignent la moitié de son prix. Noms : Inventaire complet, Moindre privilège, Chiffrement partout, Journaux centralisés, Plan de réponse aux incidents, Réseau cloisonné, Zéro confiance, Planète sensibilisée.
- Elles sont perdues au prestige.

### Canard doré

- Il traverse l'écran toutes les 3 à 6 minutes et reste visible 12 secondes.
- L'attraper multiplie tous les gains par 5 pendant 30 secondes.

### Cyberattaques

- Elles commencent après l'achat du premier Pare-feu, puis surviennent toutes les 1 min 30 à 3 minutes.
- Réussite : gain équivalent à 45 secondes de production.
- Échec : production réduite de 50 % pendant 2 minutes. Le joueur ne perd jamais de mini-canards ni de défenses.
- Durcissement après l'étape 7 : avant, une attaque toutes les 4 à 8 minutes, 90 secondes de gain en cas de réussite, et −25 % pendant 60 secondes en cas d'échec. Le gain d'une réussite a été divisé par deux pour que la simulation garde le même rythme malgré des attaques deux fois plus fréquentes.
- Deuxième durcissement (demandé par Baptiste) : un tiers d'attaques en plus (toutes les 1 min 30 à 3 minutes au lieu de 2 à 4), en gardant 45 secondes de gain. La simulation va donc un peu plus vite, et le plafond de production à 6 h est passé de 10 à 15 M/s.
- Le joueur voit un avertissement et lance lui-même le mini-jeu. S'il l'ignore pendant 30 secondes, l'attaque disparaît sans effet.

| Attaque | Mini-jeu |
| --- | --- |
| Phishing | Repérer le message frauduleux parmi trois, puis voir l'indice expliqué |
| DDoS | Toucher 15 robots en 10 secondes |
| Ransomware | Mémoriser et reproduire une suite de 4 symboles |
| Force brute | Trois manches : choisir à chaque fois le mot de passe le plus solide parmi trois, puis voir pourquoi |
| Cheval de Troie | Trier 5 éléments (fichiers, applis, mises à jour) en 20 secondes : autoriser ce qui est sûr, bloquer ce qui est piégé. Une erreur fait échouer |

Force brute et Cheval de Troie ont été ajoutés à la demande de Baptiste. Dans Pipeau Tycoon : « Le gros forceur » et « Le cadeau piégé ».

Les mini-jeux sont purement défensifs et pédagogiques : aucune technique d'attaque réelle, et uniquement des marques et adresses inventées (domaines en `.example`).

### Contrôle de l'URSSOUF

Demandé par Baptiste : un malus surprise, parodie d'un contrôle de l'Urssaf. Le nom est détourné et le dessin est original : aucun logo ni aucune charte de l'organisme réel.

- **Cybersecurity Tycoon** : l'URSSOUF, « Union de Recouvrement des Sous Sur les Objets Un peu Flottants ».
- **Pipeau Tycoon** : l'URSSOFA, « Union de Recouvrement des Sous Sur les Oreillers, Fauteuils et Assimilés ».
- Il commence avec les cyberattaques (premier Pare-feu), puis revient toutes les 30 à 60 minutes de jeu.
- Un avis s'ouvre au milieu de l'écran. Le malus commence tout de suite : production réduite de 50 % pendant 10 minutes de jeu. Fermer l'avis ne l'annule pas.
- Il ne se chevauche jamais avec le canard doré ni avec une cyberattaque : s'il tombe pendant un autre événement, il attend la fin de celui-ci.
- Le malus restant et le délai avant le prochain contrôle sont sauvegardés tout de suite : recharger la page ne l'efface pas, et fermer le jeu ne le fait pas passer plus vite (il ne s'use qu'en jouant). Il est aussi conservé à la revente de l'entreprise, et importer un ancien code ne l'efface pas.
- L'avantage de prestige contre les cyberattaques ratées ne le bloque pas.
- L'avis glisse un vrai conseil : un SMS ou un mail « officiel » qui réclame un paiement urgent par un lien est souvent une arnaque.

### Contrats clients

Un seul contrat à la fois. Il avance aussi quand le jeu est fermé. La récompense est calculée à la fin, sur la production sans bonus temporaires.

Depuis l'étape 7, signer un contrat coûte des mini-canards : quelques secondes de production sans bonus temporaires (au moins 100), payées tout de suite. Le prix est affiché sur le bouton, qui reste inactif tant que le joueur n'a pas la somme.

| Client | Gains de la partie requis | Durée | Récompense (temps de production) | Prix (temps de production) |
| --- | ---: | --- | --- | --- |
| Boulangerie du coin | 5 000 | 1 min | 30 s | 10 s |
| Cabinet dentaire | 500 000 | 5 min | 2 min | 40 s |
| Lycée | 50 millions | 15 min | 5 min | 1 min 40 s |
| Banque | 5 milliards | 30 min | 9 min | 3 min |
| Hôpital | 500 milliards | 1 h | 15 min | 5 min |
| Agence spatiale | 50 000 milliards | 4 h | 50 min | 16 min 40 s |

### Prestige : revendre l'entreprise

- Total de canards de platine : partie entière de 10 × √(gains cumulés depuis toujours / 1 milliard). Le joueur reçoit la différence avec ce qu'il possède déjà.
- Le bouton apparaît à partir de 1 milliard de gains cumulés.
- Effet : chaque canard de platine donne +5 % de production et de clic (+10 % avant l'étape 7). Ils ne se dépensent pas.
- Remis à zéro : mini-canards, défenses, améliorations, contrat en cours.
- Conservé : canards de platine, succès, statistiques, réglages, et un contrôle de l'URSSOUF en cours.
- Avant de confirmer, l'écran montre le gain, le nouveau bonus et ce qui sera perdu.

| Canards de platine | Avantage permanent |
| ---: | --- |
| 10 | Gains hors ligne jusqu'à 12 h au lieu de 8 h |
| 50 | Deuxième contrat simultané |
| 100 | Achat automatique, activable défense par défense |
| 500 | Canard doré deux fois plus fréquent |
| 100 000 | Gains hors ligne à 100 % au lieu de 50 % |
| 100 millions | Bonus du canard doré pendant 60 secondes au lieu de 30 |
| 100 milliards | Une cyberattaque ratée ne réduit plus la production |
| 20 Bn (2 × 10¹³) | Toute la production × 2 |

Les quatre derniers avantages (deuxième série, demandée par Baptiste) s'étalent jusqu'à 20 Bn canards de platine.

### Fin du jeu

Demandée par Baptiste.

- Elle arrive quand les gains cumulés depuis toujours atteignent 10¹⁰⁰ mini-canards (un gogol) : tous les mini-canards possibles de l'univers ont été créés.
- Une page plein écran l'annonce, dans les deux thèmes (mini-canards ou pipeaux), avec un résumé du parcours : temps de jeu, clics, reventes, canards de platine.
- Son seul bouton relance une partie entièrement remise à zéro : mini-canards, défenses, améliorations, contrats, canards de platine, succès et statistiques. Seuls les réglages (thème, sons, effets…) sont gardés. Échap ne ferme pas la page.
- Pendant la page de fin, le temps ne compte plus. Si le joueur ferme le jeu avant de recommencer, la page revient à la prochaine ouverture.
- Choix validé : avec l'économie actuelle, la simulation longue plafonne vers 10⁴⁶ après 500 heures de jeu parfait. Cette fin est donc symbolique, comme « Stagiaires associés ».

### Gains hors ligne

- 50 % de la production normale, dans la limite de 8 heures, à partir d'une minute d'absence.
- Une fenêtre résume les gains au retour.
- Si l'horloge de l'appareil a reculé, le gain est nul et le jeu continue normalement.
- Un onglet resté en arrière-plan produit à 100 % jusqu'à 5 minutes ; au-delà, la règle hors ligne s'applique. Les événements sont suspendus quand l'onglet est caché.

### Succès et mini-infos

- 60 succès (30 d'origine, 20 ajoutés par la grosse mise à jour : nouvelles défenses, canards dorés, attaques, contrats, reventes, canards de platine… puis 10 avec la deuxième série : défenses 13 à 16, très gros totaux, 100 de chaque défense, 500 d'une même défense, 50 améliorations, 10 reventes). Chacun donne +1 % de production.
- Au moins 40 mini-infos dans un bandeau : de vrais conseils de cybersécurité mélangés à de l'humour. Les conseils doivent être exacts et actuels (phrases de passe longues, gestionnaire de mots de passe, double authentification, mises à jour, sauvegardes).

### Thème parodique « Pipeau Tycoon »

Ajouté à la demande de Baptiste. Dans « Plus », le joueur choisit entre deux thèmes ; le choix est sauvegardé. Le thème d'origine reste celui par défaut.

- **Cybersecurity Tycoon** : le thème décrit dans ce document.
- **Pipeau Tycoon** : une parodie de la parodie « Bonne nuit les tipeu » (YouTube Poop de 2018). Nounours et son équipe (Nicolas, Pimprenelle, le Patron, le Marchand de sable, puis le Nuage, Oscar, la Tournée mondiale et le Concert sur la Lune pour les défenses 9 à 12, et la Fusée de Nounours, la Boule à facettes géante, le Festival intergalactique et le Big Bang pour les défenses 13 à 16), Titine à la place du canard doré, des pipeaux comme monnaie et des disques d'or comme monnaie de prestige.
- Même jeu, mêmes chiffres : seuls les textes (`src/i18n/nounours.ts`), les dessins (`src/ui/art-nounours.ts`), quelques sons et les couleurs de fond changent.
- Exception voulue à la règle « pas de personnage existant » : les noms des personnages sont gardés, mais tous les dessins sont originaux, sans rien copier de l'émission ni de la vidéo.
- Ton : humour décalé et un peu grossier (boloss, gros forceur, balek), jamais d'insulte sexuelle, de « ta mère », de suicide ni d'arme. Les mini-jeux et les « Flash info » gardent de vrais conseils de sécurité.

## 4. Style visuel : néon

Ambiance : une salle de contrôle de nuit, sombre et lumineuse à la fois. Le canard jaune est la star et l'élément le plus brillant de l'écran.

| Rôle | Couleur |
| --- | --- |
| Fond | `#0A0E1A` |
| Panneaux | `#121A2E` |
| Texte principal | `#E6F1FF` |
| Texte secondaire | `#8A9BB8` |
| Canard, monnaie, action principale | `#FFD60A` |
| Éléments interactifs | `#22E6FF` |
| Prestige, événements rares | `#FF3DCB` |
| Succès, achat possible | `#3DFFA2` |
| Attaque, danger | `#FF4D5E` |

- Le halo néon est réservé à ce qui compte : le canard, les achats possibles, les événements. S'il y en a partout, plus rien ne ressort.
- Le texte courant n'a jamais de halo, pour rester lisible.
- Les chiffres ont une largeur fixe (`tabular-nums`), pour que les compteurs ne tremblent pas.
- Le canard, les icônes et les décors sont des SVG originaux créés pour le projet. Pas d'emoji comme illustration, pas de personnage ni de logo existant.
- Le décor évolue avec l'entreprise : garage, bureau, tour, centre mondial.
- À chaque clic, le canard s'écrase légèrement et le gain s'envole. Chaque bonus de quantité déclenche une courte animation.

### Mise en page

- **PC (à partir de 900 px)** : canard et compteur à gauche, défenses au centre, améliorations et contrats à droite.
- **Téléphone** : compteur toujours visible en haut, canard dessous, onglets en bas (Défenses, Améliorations, Contrats, Prestige, Plus). Jouable d'une main en portrait, dès 360 px de large.

### Confort et accessibilité

- Zones tactiles d'au moins 44 × 44 px, sans zoom accidentel lors des touchers rapides.
- Jeu utilisable au clavier, focus visible, contraste de texte d'au moins 4,5:1.
- L'information ne repose jamais sur la couleur seule.
- Respect de `prefers-reduced-motion` et option pour réduire les effets. Aucun clignotement rapide.
- Option « plus de temps » pour les mini-jeux.
- Sons désactivables, jamais lancés avant une première action du joueur.

### Affichage des nombres

Format français avec espaces et virgule : 1 234, puis 12,3 k, 4,56 M, 7,89 Md (10⁹), 1,23 Bn (10¹²), Bd (10¹⁵), Tn (10¹⁸), puis notation scientifique.

## 5. Technique

- TypeScript en mode strict et Vite, sans framework d'interface.
- Vitest pour les tests de logique, Playwright pour un test de parcours aux formats PC et téléphone.
- HTML et CSS pour l'interface ; canvas réservé aux particules.
- Aucun serveur, compte, traceur, publicité ou achat réel. Le moins de dépendances possible.
- `base: '/cybersecurity_tycoon/'` dans la configuration Vite (avec un tiret bas, comme le dépôt).

### Organisation

```
src/
  core/      logique pure, sans accès à la page : économie, prestige, hors ligne, événements
  data/      défenses, améliorations, contrats, succès
  i18n/      fr.ts : tous les textes
  save/      sauvegarde, export, import, migrations
  pwa/       service worker : jeu sans connexion et mises à jour
  ui/        affichage et interactions
  styles/    couleurs et mise en page
public/      icônes, manifeste d'installation, image de partage
scripts/     simulation d'équilibrage, service worker et images
tests/
```

### Règles de code

- `core/` ne dépend jamais de `ui/`. Le temps et le hasard y sont passés en paramètres, pour être testables.
- Les chiffres d'équilibrage vivent uniquement dans `data/`, jamais dans l'interface.
- La progression se calcule sur le temps réellement écoulé, pas sur le nombre d'images affichées.
- L'affichage ne met à jour que ce qui change, et reste fluide sur un téléphone de milieu de gamme.

### Sauvegarde

- `localStorage`, toutes les 10 secondes, après chaque prestige et quand la page est masquée ou fermée.
- Format JSON avec numéro de version et migrations, pour ne jamais casser la partie d'un joueur après une mise à jour.
- Export et import par un code texte. Un code invalide est refusé avec un message clair, sans toucher à la partie en cours.
- Les données importées sont entièrement vérifiées et jamais insérées comme HTML.
- Si `localStorage` est indisponible, le jeu fonctionne quand même et prévient le joueur.
- La remise à zéro complète demande une confirmation.

### Mise en ligne

- Un workflow GitHub Actions lance les vérifications de types, les tests et la compilation, puis publie sur GitHub Pages à chaque mise à jour de `main`.
- Je dois activer Pages moi-même : Settings → Pages → Source → GitHub Actions. Rappelle-le-moi à la fin de l'étape 1.
- Si tu n'as pas le droit d'envoyer le fichier de workflow, donne-moi son contenu et l'endroit où le créer.

## 6. Feuille de route

Une étape à la fois. Ne commence pas la suivante sans mon accord.

### Étape 1 : version jouable

Clic, 8 défenses, achat ×1 / ×10 / Max, bonus de quantité, sauvegarde avec export et import, style néon, affichage PC et téléphone, script de simulation, mise en ligne.

Terminé quand :

- les valeurs de contrôle de la section 2 sont couvertes par des tests qui passent ;
- la partie est retrouvée après rechargement de la page ;
- le jeu est jouable en 360 × 640 et en 1440 × 900, sans défilement horizontal ;
- la simulation retrouve le rythme visé à 15 % près ;
- la compilation de production fonctionne avec le chemin `/cybersecurity_tycoon/`.

### Étape 2 : profondeur

Améliorations, gains hors ligne, succès, mini-infos, statistiques.

Terminé quand : les gains hors ligne sont testés (absence courte, longue, horloge reculée) et une sauvegarde de l'étape 1 se charge sans perte.

### Étape 3 : événements

Canard doré, trois cyberattaques avec mini-jeux, contrats clients.

Terminé quand : chaque mini-jeu est jouable au doigt et au clavier, deux événements ne se chevauchent jamais, et un contrat se termine correctement jeu fermé.

### Étape 4 : longue durée

Prestige, avantages permanents, évolution du décor, équilibrage complet.

Terminé quand : la simulation avec tous les bonus donne un premier prestige entre 1 h 30 et 2 h 30, et des tests vérifient ce qui est conservé et remis à zéro.

### Étape 5 : sécurité de la sauvegarde

Rendre la triche difficile sans gâcher le jeu.

- La sauvegarde du navigateur et le code d'export ne sont plus lisibles en clair (brouillage) et portent une empreinte de contrôle. Une sauvegarde modifiée à la main est refusée avec un message clair, sans toucher à la partie en cours.
- Les valeurs impossibles sont repérées (par exemple des gains plus élevés que ce que la production permet).
- Les sauvegardes et codes d'export des étapes précédentes se chargent toujours, grâce aux migrations.
- Limite connue : sans serveur, aucune protection n'est inviolable. Le code du jeu est public et tourne dans le navigateur du joueur, donc un tricheur déterminé pourra toujours modifier sa partie. Le but est de décourager la triche facile, pas de l'empêcher totalement.

Terminé quand : une sauvegarde modifiée à la main (dans le navigateur ou dans un code d'export) est refusée, une sauvegarde d'avant l'étape 5 se charge sans perte, et des tests le vérifient.

### Étape 6 : finition

Sons, animations, installation sur l'écran d'accueil et jeu sans connexion (PWA), image de partage, README avec captures d'écran.

Terminé quand : le jeu s'installe et se relance sans connexion sur téléphone, et une nouvelle version remplace bien l'ancienne.

### Étape 7 : patchs d'équilibrage

Corriger le rythme après les premières parties : aujourd'hui, on atteint plusieurs millions de mini-canards par seconde en quelques heures.

- **Pare-feu plus cher** : nouveau prix de départ, au-dessus des 1 500 actuels.
- **Progression plus longue** : ralentir le milieu et la fin de partie, ainsi que les parties qui suivent une revente, pour que la production grimpe moins vite.
- **Contrats payants** : lancer un contrat coûte des mini-canards. Le prix est affiché avant de signer, le bouton reste inactif tant que le joueur n'a pas la somme, et la récompense reste nettement supérieure au prix.
- Chaque chiffre modifié est d'abord proposé avec le résultat de `npm run simulate` avant et après ; le tableau « Rythme visé » de la section 2 est mis à jour une fois les nouveaux chiffres validés.
- Les sauvegardes existantes se chargent sans perte : un contrat déjà en cours reste acquis, sans rien payer.

Terminé quand : la simulation retrouve le nouveau rythme validé à 15 % près, le premier prestige reste entre 1 h 30 et 2 h 30, la simulation affiche la production atteinte après 1 h, 3 h et 6 h de jeu (sous le plafond validé ensemble), et des tests vérifient le prix d'un contrat, son refus si le joueur n'a pas la somme, et le chargement d'une sauvegarde de l'étape 6 avec un contrat en cours.

## 7. Notre façon de travailler

- Parle-moi en français, simplement, sans jargon inutile.
- Le tout premier envoi se fait sur `main`, puisque le dépôt est vide. Ensuite, une branche et une pull request par étape. C'est moi qui fusionne.
- Commits petits et clairs, en français.
- Avant de dire qu'une étape est terminée, lance les tests et la compilation, puis regarde le jeu avec des captures aux deux formats. Si quelque chose n'a pas pu être vérifié, dis-le.
- Corrige un test en échec à la source : ne le supprime pas et ne l'affaiblis pas pour le faire passer.
- N'ajoute pas de fonctionnalité absente de ce document sans me la proposer d'abord.
- Ne mets jamais de mot de passe, clé ou jeton dans le dépôt : il est public.
- Termine chaque étape par un court résumé : ce qui marche, comment tester, ce que je dois faire, les points à surveiller.
