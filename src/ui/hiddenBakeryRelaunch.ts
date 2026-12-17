/**
 * Bouton caché de relance automatique de la Boulangerie du coin.
 * Comme le bouton caché d'achat automatique, il est en commentaire dans index.html : on le
 * décommente (dans le fichier, ou sur la page avec les outils de développement du navigateur).
 * Chaque appui active ou arrête la relance : le contrat est signé à nouveau, au prix normal,
 * dès qu'il se termine. Le choix n'est pas sauvegardé : il repart arrêté à chaque chargement.
 *
 * Sur téléphone, sans outils de développement : ajouter « ?relance-boulangerie » à l'adresse
 * du jeu fait apparaître le même bouton. Sans ce paramètre, rien ne change.
 */
import type { ContractId } from '../data/contracts.ts';
import { t } from '../i18n/index.ts';

export const HIDDEN_RELAUNCH_ID = 'relance-boulangerie-cachee';
/** Paramètre d'adresse qui fait apparaître le bouton : ?relance-boulangerie */
export const HIDDEN_RELAUNCH_PARAM = 'relance-boulangerie';
const BAKERY: ContractId = 'boulangerie';

/** L'adresse demande le bouton (?relance-boulangerie, avec ou sans valeur). */
export function relaunchFromAddress(search: string): boolean {
  return new URLSearchParams(search).has(HIDDEN_RELAUNCH_PARAM);
}

function addButtonFromAddress(doc: Document): void {
  if (!relaunchFromAddress(doc.location.search) || doc.getElementById(HIDDEN_RELAUNCH_ID)) return;
  const button = doc.createElement('button');
  button.type = 'button';
  button.id = HIDDEN_RELAUNCH_ID;
  button.className = 'hidden-auto-buy hidden-relaunch';
  button.setAttribute('aria-pressed', 'false');
  doc.body.append(button);
}

/**
 * Surveille la page pour le bouton, même s'il apparaît après le chargement.
 * Renvoie la liste (tenue à jour) des contrats à relancer : vide, ou la Boulangerie.
 */
export function connectHiddenBakeryRelaunch(doc: Document): readonly ContractId[] {
  const chosen: ContractId[] = [];
  addButtonFromAddress(doc);
  const findButton = () => {
    const button = doc.getElementById(HIDDEN_RELAUNCH_ID);
    return button instanceof HTMLButtonElement ? button : null;
  };
  const show = (button: HTMLButtonElement) => {
    const on = chosen.length > 0;
    const name = t.contracts.names[BAKERY];
    button.textContent = on ? t.contracts.hiddenRelaunchOn(name) : t.contracts.hiddenRelaunchOff(name);
    button.setAttribute('aria-pressed', String(on));
  };

  doc.addEventListener('click', (event) => {
    const button = findButton();
    if (!button || !(event.target instanceof Node) || !button.contains(event.target)) return;
    if (chosen.length > 0) chosen.length = 0;
    else chosen.push(BAKERY);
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
