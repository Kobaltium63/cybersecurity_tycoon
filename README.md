<div align="center">

# Cybersecurity Tycoon

**Du garage à l’empire mondial de la cybersécurité, un mini-canard à la fois.**

Un jeu de gestion incrémental (*tycoon*) gratuit, jouable dans le navigateur sur ordinateur et sur téléphone.

[![Jouer maintenant](https://img.shields.io/badge/Jouer_maintenant-FFD60A?style=for-the-badge)](https://kobaltium63.github.io/cybersecurity_tycoon/)

[![Vérifier et publier](https://github.com/Kobaltium63/cybersecurity_tycoon/actions/workflows/deploy.yml/badge.svg)](https://github.com/Kobaltium63/cybersecurity_tycoon/actions/workflows/deploy.yml)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6)
![Vite](https://img.shields.io/badge/Vite-8-646CFF)
![Sans framework](https://img.shields.io/badge/framework-aucun-8A9BB8)
![Sans traceur](https://img.shields.io/badge/traceurs-0-3DFFA2)

<img src="docs/captures/pc-1440x900.png" alt="Le jeu sur ordinateur : le canard et le compteur à gauche, la liste des défenses au centre, les onglets à droite." width="720">

</div>

---

## Sommaire

- [Le jeu](#le-jeu)
- [Fonctionnalités](#fonctionnalités)
- [Captures d’écran](#captures-décran)
- [Installer le jeu sur son téléphone](#installer-le-jeu-sur-son-téléphone)
- [Feuille de route](#feuille-de-route)
- [Démarrer en local](#démarrer-en-local)
- [Commandes](#commandes)
- [Architecture](#architecture)
- [Qualité et tests](#qualité-et-tests)
- [Équilibrage](#équilibrage)
- [Mise en ligne](#mise-en-ligne)
- [Accessibilité](#accessibilité)
- [Vie privée](#vie-privée)
- [Contribuer](#contribuer)

## Le jeu

Tout commence dans un garage, avec un vieux PC et un petit canard jaune en plastique. Chaque clic sur le canard rapporte des **mini-canards**, la monnaie du jeu, en clin d’œil au *rubber duck debugging* des développeurs.

Avec ces mini-canards, le joueur recrute et installe des **défenses** qui travaillent pour lui : du stagiaire dont le mot de passe est `1234` jusqu’au trou noir de quarantaine. Plus l’entreprise grandit, plus elle produit, et plus de nouvelles défenses se dévoilent.

Le ton est humoristique et bienveillant. Chaque défense glisse au passage une vraie notion de sécurité, expliquée simplement, pour des joueurs qui n’y connaissent rien.

**Boucle de jeu** : cliquer sur le canard → gagner des mini-canards → acheter des défenses qui produisent seules → débloquer le palier suivant → revendre l’entreprise et repartir plus fort.

## Fonctionnalités

**Progresser**

- **Seize défenses** à débloquer au fil de la partie, chacune avec sa petite leçon de sécurité. La suivante apparaît en silhouette « ??? » pour garder le suspense.
- **Achat ×1, ×10 ou Max**, avec un prix qui augmente de 15 % à chaque exemplaire, et des **bonus de quantité** gratuits : la production d’une défense double à 10, 25, 50 et 100 exemplaires, puis tous les 50.
- **Améliorations** pour chaque défense, pour toute la production en fin de partie (jusqu’à 2 × 10²⁴ mini-canards) et pour le clic, qui rapporte 1 mini-canard plus une part de la production par seconde.
- **Gains hors ligne** : l’entreprise continue de tourner à 50 % quand le jeu est fermé (jusqu’à 8 h), avec un résumé au retour.
- **60 succès** (+1 % de production chacun), des **statistiques** et plus de 40 **mini-infos** de cybersécurité, vraies et à jour.

**Événements**

- **Canard doré** qui traverse l’écran : l’attraper multiplie les gains par 5 pendant 30 secondes.
- **Cyberattaques** à repousser par un mini-jeu : repérer le message de phishing, toucher les robots d’un DDoS, mémoriser une suite contre un rançongiciel. Tout est inventé et purement défensif.
- **Contrats clients**, de la boulangerie du coin à l’agence spatiale : on paie un peu pour signer, ils rapportent bien plus et avancent même jeu fermé.

**Longue durée**

- **Revendre l’entreprise** (prestige) contre des canards de platine : +5 % de production et de clic chacun, pour toujours, et des avantages permanents (gains hors ligne plus longs, deuxième contrat, achat automatique, canard doré plus fréquent).
- **Un décor qui grandit** avec l’entreprise : garage, bureau, tour, puis centre mondial.

**Confort**

- **Sauvegarde automatique** dans le navigateur, brouillée et munie d’une empreinte de contrôle pour décourager la triche facile. **Export et import** par un code texte pour changer d’appareil ; les sauvegardes des anciennes versions se chargent toujours.
- **Installable sur l’écran d’accueil** et **jouable sans connexion** une fois chargé (application web progressive). Quand une nouvelle version est publiée, le jeu propose « Mettre à jour » ; la partie est sauvegardée juste avant.
- **Sons** discrets, fabriqués à la volée (aucun fichier audio), coupables dans « Plus » et jamais lancés avant le premier clic.
- **Animations** courtes et douces (canard qui s’écrase, gains qui s’envolent, défense qui se dévoile, canard doré attrapé, revente), toutes désactivables.
- **Deux thèmes au choix** dans « Plus » : Cybersecurity Tycoon (par défaut) ou **Pipeau Tycoon**, une parodie de la parodie « Bonne nuit les tipeu » où Nounours et son équipe gagnent des pipeaux. Même jeu et mêmes chiffres, avec d’autres textes, dessins et bruitages.
- **Style néon** pensé pour une salle de contrôle de nuit, avec des illustrations SVG originales, et **deux mises en page** : trois colonnes sur ordinateur, onglets en bas de l’écran sur téléphone (jouable d’une main dès 360 px de large).

## Captures d’écran

<table>
  <tr>
    <td align="center" width="68%">
      <img src="docs/captures/pc-1440x900.png" alt="Version ordinateur en 1440 × 900 : le canard devant le décor de la tour, les défenses au centre, les améliorations à droite." width="100%"><br>
      <sub>Ordinateur, 1440 × 900</sub>
    </td>
    <td align="center" width="32%">
      <img src="docs/captures/telephone-360x640.png" alt="Version téléphone en 360 × 640 : compteur en haut, canard au centre, défenses et onglets en bas." width="100%"><br>
      <sub>Téléphone, 360 × 640</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/captures/telephone-installer.png" alt="Onglet Plus sur téléphone : réglages des sons et des effets, puis la section Installer le jeu." width="60%"><br>
      <sub>Réglages et installation sur l’écran d’accueil</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/captures/telephone-mise-a-jour.png" alt="Bandeau en haut de l’écran : une nouvelle version du jeu est prête, avec un bouton Mettre à jour." width="100%"><br>
      <sub>Nouvelle version prête</sub>
    </td>
  </tr>
</table>

## Installer le jeu sur son téléphone

Ouvrez [le jeu](https://kobaltium63.github.io/cybersecurity_tycoon/) une fois avec une connexion, puis :

- **iPhone ou iPad (Safari)** : bouton Partager, puis « Sur l’écran d’accueil » ;
- **Android (Chrome)** : menu ⋮, puis « Installer l’application » (ou le bouton « Installer sur cet appareil » dans l’onglet Plus du jeu) ;
- **Ordinateur (Chrome, Edge)** : icône d’installation à droite de la barre d’adresse.

Le jeu se lance ensuite depuis son icône, même sans connexion. La partie reste enregistrée sur l’appareil.

## Feuille de route

Le jeu se construit en sept étapes, chacune livrée et vérifiée avant la suivante.

| Étape | Contenu | État |
| --- | --- | --- |
| 1. Version jouable | Clic, 8 défenses, achat ×1 / ×10 / Max, bonus de quantité, sauvegarde, export et import, style néon, PC et téléphone, simulation, mise en ligne | ✅ Terminée |
| 2. Profondeur | Améliorations, gains hors ligne, succès, mini-infos de cybersécurité, statistiques | ✅ Terminée |
| 3. Événements | Canard doré, cyberattaques avec mini-jeux (phishing, DDoS, ransomware), contrats clients | ✅ Terminée |
| 4. Longue durée | Prestige avec canards de platine, avantages permanents, décor qui évolue, équilibrage complet | ✅ Terminée |
| 5. Sécurité de la sauvegarde | Sauvegarde et code d’export brouillés, empreinte de contrôle, valeurs impossibles repérées, anciennes sauvegardes toujours acceptées | ✅ Terminée |
| 6. Finition | Sons, animations, installation sur l’écran d’accueil et jeu sans connexion (PWA), image de partage | ✅ Terminée |
| 7. Patchs d’équilibrage | Pare-feu plus cher, progression plus longue, contrats payants | ✅ Terminée |

Le détail des règles, des chiffres et des critères de fin de chaque étape se trouve dans [`CLAUDE.md`](CLAUDE.md), la référence du projet.

## Démarrer en local

**Prérequis** : [Node.js](https://nodejs.org/) 22.18 ou plus récent (le script de simulation est exécuté directement en TypeScript par Node).

```bash
git clone https://github.com/Kobaltium63/cybersecurity_tycoon.git
cd cybersecurity_tycoon
npm ci
npm run dev
```

Le jeu s’ouvre alors à l’adresse indiquée dans le terminal, sous le chemin `/cybersecurity_tycoon/`.

Pour les tests de parcours, installez une fois le navigateur de test :

```bash
npx playwright install chromium
```

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Lance le serveur de développement avec rechargement automatique |
| `npm run build` | Compile la version de production dans `dist/` |
| `npm run preview` | Sert localement la version compilée |
| `npm run typecheck` | Vérifie les types TypeScript |
| `npm test` | Lance les tests de logique (Vitest) |
| `npm run test:e2e` | Lance le parcours de jeu aux formats PC et téléphone (Playwright) |
| `npm run simulate` | Rejoue la simulation d’équilibrage avec le vrai code du jeu |
| `npm run check` | Types, tests et compilation en une seule commande |
| `npm run images` | Refait les icônes d’installation et l’image de partage à partir des dessins du jeu |

## Architecture

TypeScript en mode strict et Vite, **sans framework d’interface ni aucune dépendance au moment du jeu** : les seuls paquets installés servent au développement et aux tests.

```
src/
  core/      logique pure, sans accès à la page : économie, événements, prestige, hors ligne
  data/      chiffres d’équilibrage : défenses, améliorations, contrats, succès
  i18n/      tous les textes du jeu (fr.ts, et nounours.ts pour le thème Pipeau Tycoon)
  save/      sauvegarde, export, import et migrations entre versions
  pwa/       service worker (jeu sans connexion et mises à jour)
  ui/        affichage, interactions, sons et animations
  styles/    couleurs et mise en page
public/      icônes, manifeste d’installation, image de partage
scripts/     simulation d’équilibrage, fabrication du service worker et des images
tests/
  unit/      tests de logique
  e2e/       parcours de jeu dans un vrai navigateur
```

Quelques principes qui guident le code :

- **`core/` ne dépend jamais de `ui/`.** Le temps et le hasard y sont passés en paramètres, ce qui rend toute la logique testable sans navigateur.
- **Les chiffres d’équilibrage vivent uniquement dans `data/`**, jamais dans l’interface.
- **La progression se calcule sur le temps réellement écoulé**, pas sur le nombre d’images affichées : le jeu tourne à la même vitesse sur tous les appareils.
- **L’affichage ne met à jour que ce qui change**, pour rester fluide sur un téléphone de milieu de gamme.
- **Les calculs gardent toutes les décimales**, seul l’affichage arrondit, au format français : `1 234`, `12,3 k`, `4,56 M`, `7,89 Md`…

## Qualité et tests

- **Tests de logique (Vitest)** : prix, bonus de quantité, valeur du clic, format des nombres, sauvegarde, migrations, import de codes invalides et simulation. Ils vérifient notamment les valeurs de contrôle du projet, par exemple le prix du 51e Antivirus (environ 130 039 mini-canards) ou celui des 10 premiers Stagiaires achetés ensemble (environ 203,04).
- **Parcours de jeu (Playwright)** : cliquer, acheter, recharger la page et retrouver sa partie, en 1440 × 900 et en 360 × 640, sans défilement horizontal ; mini-jeux, revente, sauvegardes modifiées refusées ; installation, relance sans connexion et remplacement par une nouvelle version.
- **Intégration continue** : chaque pull request et chaque mise à jour de `main` passent par la vérification des types, les tests, la simulation, la compilation et le parcours de jeu.

## Équilibrage

`npm run simulate` rejoue une partie complète avec le vrai code du jeu : un joueur qui achète toujours au mieux, avec 3 clics par seconde pendant 30 minutes, puis un clic toutes les 2 secondes. Le rythme obtenu est comparé au rythme visé, avec une tolérance de 15 %.

Depuis l’étape 4, la simulation compte aussi les améliorations, les succès, le canard doré, les attaques repoussées et les contrats.

| Moment | Visé | Simulé |
| --- | ---: | ---: |
| Antivirus | 1 min | 59 s |
| Pare-feu | 9 min | 8 min 48 s |
| Analyste SOC | 17 min | 16 min 57 s |
| Pentester | 34 min | 33 min 57 s |
| Honeypot | 58 min | 57 min 39 s |
| IA de détection | 1 h 37 | 1 h 37 |
| Premier prestige disponible | 2 h | 2 h 01 |
| Datacenter sous-marin | 2 h 45 | 2 h 44 |

Elle joue aussi une longue session de 6 heures, en revendant l’entreprise dès que c’est intéressant, et vérifie que la production ne s’emballe pas :

| Temps de jeu | Meilleure production simulée | Plafond |
| --- | ---: | ---: |
| 1 h | 14,1 k/s | 20 k/s |
| 3 h | 351 k/s | 500 k/s |
| 6 h | 5,84 M/s | 10 M/s |

Toute modification d’équilibrage passe d’abord par cette simulation.

## Mise en ligne

Le jeu est publié automatiquement sur **GitHub Pages** par le workflow [`deploy.yml`](.github/workflows/deploy.yml) à chaque mise à jour de `main`, une fois toutes les vérifications réussies.

👉 **[kobaltium63.github.io/cybersecurity_tycoon](https://kobaltium63.github.io/cybersecurity_tycoon/)**

## Accessibilité

Le jeu vise à être agréable pour tout le monde :

- jouable entièrement au clavier, avec un focus toujours visible ;
- contraste du texte d’au moins 4,5:1, et aucune information portée par la couleur seule ;
- zones tactiles d’au moins 44 × 44 px, sans zoom accidentel lors des touchers rapides ;
- respect du réglage système « réduire les animations », plus une option dans le jeu pour réduire les effets visuels ;
- sons désactivables, jamais lancés avant une première action, et option « plus de temps » pour les mini-jeux ;
- aucun clignotement rapide.

## Vie privée

Pas de compte, pas de serveur, pas de publicité, pas d’achat, pas de traceur. La partie est enregistrée uniquement dans le navigateur du joueur (`localStorage`), et la copie du jeu gardée pour jouer sans connexion reste sur l’appareil. Si ce stockage est indisponible, le jeu fonctionne quand même et prévient le joueur.

## Contribuer

Le projet avance étape par étape : une branche et une pull request par étape, avec des commits courts rédigés en français. Avant de proposer une modification :

1. lancer `npm run check` et `npm run test:e2e` ;
2. lancer `npm run simulate` si la modification touche à l’équilibrage ;
3. ne jamais ajouter de mot de passe, de clé ou de jeton : le dépôt est public.

Les idées et les signalements de bugs sont les bienvenus dans les [issues](https://github.com/Kobaltium63/cybersecurity_tycoon/issues).

---

<div align="center">
<sub>Fait avec un canard en plastique, beaucoup de café et une phrase de passe bien plus longue que <code>1234</code>.</sub>
</div>
