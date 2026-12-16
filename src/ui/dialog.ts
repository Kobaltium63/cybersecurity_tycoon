/** Fenêtre de confirmation accessible, basée sur l'élément <dialog> natif. */
import { el } from './dom.ts';

export interface ConfirmOptions {
  title: string;
  text: string;
  /** Contenu supplémentaire, construit avec el() (jamais du HTML). */
  body?: Node[];
  confirm: string;
  cancel: string;
  danger?: boolean;
  /** Classe en plus pour la fenêtre (par exemple « prestige »). */
  className?: string;
}

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const titleId = `dialog-title-${Math.random().toString(36).slice(2)}`;
    const cancelButton = el('button', { type: 'button', class: 'btn', text: options.cancel });
    const confirmButton = el('button', {
      type: 'button',
      class: options.danger ? 'btn btn-danger' : 'btn btn-primary',
      text: options.confirm,
    });
    const dialog = el(
      'dialog',
      { class: options.className ? `dialog ${options.className}` : 'dialog', 'aria-labelledby': titleId },
      el('h2', { id: titleId, class: 'dialog-title', text: options.title }),
      el('p', { class: 'dialog-text', text: options.text }),
      ...(options.body ?? []),
      el('div', { class: 'dialog-actions' }, cancelButton, confirmButton),
    );
    let answered = false;
    const finish = (value: boolean) => {
      if (answered) return;
      answered = true;
      dialog.close();
      dialog.remove();
      resolve(value);
    };
    cancelButton.addEventListener('click', () => finish(false));
    confirmButton.addEventListener('click', () => finish(true));
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      finish(false);
    });
    document.body.append(dialog);
    dialog.showModal();
    // Le bouton sans risque reçoit le focus en premier.
    cancelButton.focus();
  });
}

export interface InfoOptions {
  title: string;
  lines: string[];
  button: string;
}

/** Fenêtre d'information avec un seul bouton (par exemple, le résumé des gains hors ligne). */
export function infoDialog(options: InfoOptions): Promise<void> {
  return new Promise((resolve) => {
    const titleId = `dialog-title-${Math.random().toString(36).slice(2)}`;
    const button = el('button', { type: 'button', class: 'btn btn-primary', text: options.button });
    const dialog = el(
      'dialog',
      { class: 'dialog', 'aria-labelledby': titleId },
      el('h2', { id: titleId, class: 'dialog-title', text: options.title }),
      ...options.lines.map((line) => el('p', { class: 'dialog-text', text: line })),
      el('div', { class: 'dialog-actions' }, button),
    );
    const finish = () => {
      if (!dialog.isConnected) return;
      dialog.close();
      dialog.remove();
      resolve();
    };
    button.addEventListener('click', finish);
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      finish();
    });
    document.body.append(dialog);
    dialog.showModal();
    button.focus();
  });
}
