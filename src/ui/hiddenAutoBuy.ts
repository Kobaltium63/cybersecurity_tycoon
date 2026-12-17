/**
 * Bouton caché d'achat automatique.
 * Il est en commentaire dans index.html : on le décommente (dans le fichier, ou
 * directement sur la page avec les outils de développement du navigateur) et on règle
 * son attribut data-defense (stagiaire, antivirus, pareFeu…). Chaque appui active ou
 * arrête l'achat automatique de cette défense, sans l'avantage de prestige.
 * Le choix n'est pas sauvegardé : il repart arrêté à chaque chargement.
 */
import { DEFENSE_IDS, type DefenseId } from '../data/defenses.ts';
import { t } from '../i18n/index.ts';

export const HIDDEN_AUTO_BUY_ID = 'achat-auto-cache';

const isDefenseId = (value: string | undefined): value is DefenseId =>
  (DEFENSE_IDS as readonly string[]).includes(value ?? '');

/**
 * Surveille la page pour le bouton, même s'il apparaît après le chargement.
 * Renvoie la liste (tenue à jour) des défenses à acheter automatiquement.
 */
export function connectHiddenAutoBuy(doc: Document): readonly DefenseId[] {
  const chosen: DefenseId[] = [];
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
