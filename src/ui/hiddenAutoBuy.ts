/**
 * Bouton caché d'achat automatique.
 * Il est en commentaire dans index.html : on le décommente (dans le fichier, ou
 * directement sur la page avec les outils de développement du navigateur) et on règle
 * son attribut data-defense (stagiaire, antivirus, pareFeu…). Chaque appui active ou
 * arrête l'achat automatique de cette défense, sans l'avantage de prestige.
 * Le choix n'est pas sauvegardé : il repart arrêté à chaque chargement.
 *
 * Sur téléphone, sans outils de développement : ajouter « ?achat-auto=antivirus » à
 * l'adresse du jeu fait apparaître le même bouton, réglé sur cette défense. L'adresse
 * reste la même au rechargement, donc le bouton aussi. Sans ce paramètre, rien ne change.
 */
import { DEFENSE_IDS, type DefenseId } from '../data/defenses.ts';
import { t } from '../i18n/index.ts';

export const HIDDEN_AUTO_BUY_ID = 'achat-auto-cache';
/** Paramètre d'adresse qui fait apparaître le bouton : ?achat-auto=antivirus */
export const HIDDEN_AUTO_BUY_PARAM = 'achat-auto';

const isDefenseId = (value: string | undefined): value is DefenseId =>
  (DEFENSE_IDS as readonly string[]).includes(value ?? '');

/**
 * Défense demandée dans l'adresse (?achat-auto=…), majuscules ignorées.
 * Renvoie la valeur telle quelle si elle ne correspond à aucune défense, pour l'afficher comme inconnue.
 */
export function defenseFromAddress(search: string): string | null {
  const value = new URLSearchParams(search).get(HIDDEN_AUTO_BUY_PARAM);
  if (value === null) return null;
  const wanted = value.trim().toLowerCase();
  return DEFENSE_IDS.find((id) => id.toLowerCase() === wanted) ?? wanted;
}

/** Ajoute le bouton à la page si l'adresse le demande et qu'il n'y est pas déjà. */
function addButtonFromAddress(doc: Document): void {
  const defense = defenseFromAddress(doc.location.search);
  if (defense === null || doc.getElementById(HIDDEN_AUTO_BUY_ID)) return;
  const button = doc.createElement('button');
  button.type = 'button';
  button.id = HIDDEN_AUTO_BUY_ID;
  button.className = 'hidden-auto-buy';
  button.dataset.defense = defense;
  button.setAttribute('aria-pressed', 'false');
  doc.body.append(button);
}

/**
 * Surveille la page pour le bouton, même s'il apparaît après le chargement.
 * Renvoie la liste (tenue à jour) des défenses à acheter automatiquement.
 */
export function connectHiddenAutoBuy(doc: Document): readonly DefenseId[] {
  const chosen: DefenseId[] = [];
  addButtonFromAddress(doc);
  const findButton = () => {
    const button = doc.getElementById(HIDDEN_AUTO_BUY_ID);
    return button instanceof HTMLButtonElement ? button : null;
  };
  const show = (button: HTMLButtonElement) => {
    const id = button.dataset.defense;
    if (!isDefenseId(id)) {
      button.textContent = t.defenses.hiddenAutoBuyUnknown;
      button.setAttribute('aria-pressed', 'false');
      return;
    }
    const on = chosen.includes(id);
    const name = t.defenseInfo[id].name;
    button.textContent = on ? t.defenses.hiddenAutoBuyOn(name) : t.defenses.hiddenAutoBuyOff(name);
    button.setAttribute('aria-pressed', String(on));
  };

  doc.addEventListener('click', (event) => {
    const button = findButton();
    if (!button || !(event.target instanceof Node) || !button.contains(event.target)) return;
    const id = button.dataset.defense;
    if (!isDefenseId(id)) return show(button);
    const index = chosen.indexOf(id);
    if (index >= 0) chosen.splice(index, 1);
    else chosen.push(id);
    show(button);
  });

  // Le bouton peut être décommenté sur la page déjà ouverte : on l'étiquette dès qu'il apparaît.
  const label = () => {
    const button = findButton();
    if (button) show(button);
  };
  new MutationObserver(label).observe(doc.body, { childList: true });
  label();
  return chosen;
}
