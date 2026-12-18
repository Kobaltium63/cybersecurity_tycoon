/**
 * Avis de contrôle de l'URSSOUF (parodie de l'Urssaf), affiché au milieu de l'écran.
 * Le malus a déjà commencé quand l'avis s'ouvre : le fermer ne l'annule pas.
 */
import { t } from '../i18n/index.ts';
import { art } from './theme.ts';
import { el, svgArt } from './dom.ts';

/** Ouvre l'avis ; la promesse se termine quand le joueur le ferme. */
export function urssafDialog(): Promise<void> {
  return new Promise((resolve) => {
    const titleId = `dialog-title-${Math.random().toString(36).slice(2)}`;
    const textId = `${titleId}-text`;
    const button = el('button', { type: 'button', class: 'btn btn-danger-solid', text: t.urssaf.pay });
    const dialog = el(
      'dialog',
      { class: 'dialog urssaf-dialog', role: 'alertdialog', 'aria-labelledby': titleId, 'aria-describedby': textId },
      el('div', { class: 'urssaf-art' }, svgArt(art.urssaf)),
      el('h2', { id: titleId, class: 'dialog-title urssaf-title', text: t.urssaf.title }),
      el('p', { class: 'urssaf-acronym', text: t.urssaf.acronym }),
      el('p', { id: textId, class: 'dialog-text urssaf-text', text: t.urssaf.text }),
      el('p', { class: 'dialog-text', text: t.urssaf.note }),
      el('p', { class: 'urssaf-tip' }, el('strong', { text: `${t.urssaf.tipLabel} : ` }), t.urssaf.tip),
      el('div', { class: 'dialog-actions' }, button),
    );
    const finish = () => {
      if (!dialog.isConnected) return;
      dialog.close();
      dialog.remove();
      resolve();
    };
    button.addEventListener('click', finish);
    // Échap ferme l'avis, comme le bouton : le malus continue dans les deux cas.
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      finish();
    });
    document.body.append(dialog);
    dialog.showModal();
    button.focus();
  });
}
