/** Onglet « Plus » : réglages, sauvegarde, export, import, remise à zéro, à propos. */
import { THEMES, type ThemeId } from '../core/state.ts';
import { t } from '../i18n/index.ts';
import type { ImportResult } from '../save/exportCode.ts';
import { confirmDialog } from './dialog.ts';
import { el, setText } from './dom.ts';

export interface MorePanelHandlers {
  getReduceEffects(): boolean;
  setReduceEffects(on: boolean): void;
  getSound(): boolean;
  setSound(on: boolean): void;
  getMoreTime(): boolean;
  setMoreTime(on: boolean): void;
  getTheme(): ThemeId;
  /** Change de thème (la page se recharge). */
  setTheme(theme: ThemeId): void;
  saveNow(): boolean;
  exportCode(): string;
  /** Vérifie un code sans rien modifier. */
  checkImport(code: string): ImportResult;
  /** Remplace la partie par celle d'un code déjà vérifié. */
  applyImport(code: string): void;
  reset(): void;
  storageAvailable: boolean;
  version: string;
  /** Sections ajoutées en tête du panneau (succès, statistiques). */
  extraSections: HTMLElement[];
  /** Section placée après les réglages (installation du jeu). */
  afterSettings?: HTMLElement;
}

let uid = 0;
const nextId = (prefix: string) => `${prefix}-${++uid}`;

function section(title: string, ...children: Node[]): HTMLElement {
  const id = nextId('more-section');
  return el('section', { class: 'more-section', 'aria-labelledby': id }, el('h3', { id, class: 'more-title', text: title }), ...children);
}

export class MorePanel {
  readonly element: HTMLElement;
  private readonly saveStatus: HTMLElement;
  private readonly reduceCheckbox: HTMLInputElement;
  private readonly moreTimeCheckbox: HTMLInputElement;
  private readonly soundCheckbox: HTMLInputElement;
  private readonly themeRadios = new Map<ThemeId, HTMLInputElement>();
  private readonly handlers: MorePanelHandlers;

  constructor(handlers: MorePanelHandlers) {
    this.handlers = handlers;
    // Réglages
    const soundId = nextId('sound');
    this.soundCheckbox = el('input', { type: 'checkbox', id: soundId, class: 'checkbox' });
    this.soundCheckbox.addEventListener('change', () => handlers.setSound(this.soundCheckbox.checked));
    const reduceId = nextId('reduce');
    this.reduceCheckbox = el('input', { type: 'checkbox', id: reduceId, class: 'checkbox' });
    this.reduceCheckbox.addEventListener('change', () => handlers.setReduceEffects(this.reduceCheckbox.checked));
    const moreTimeId = nextId('more-time');
    this.moreTimeCheckbox = el('input', { type: 'checkbox', id: moreTimeId, class: 'checkbox' });
    this.moreTimeCheckbox.addEventListener('change', () => handlers.setMoreTime(this.moreTimeCheckbox.checked));
    const settings = section(
      t.more.settingsTitle,
      el(
        'label',
        { class: 'check-row', for: soundId },
        this.soundCheckbox,
        el('span', {}, el('span', { class: 'check-label', text: t.more.sound }), el('span', { class: 'hint', text: t.more.soundHint })),
      ),
      el(
        'label',
        { class: 'check-row', for: reduceId },
        this.reduceCheckbox,
        el('span', {}, el('span', { class: 'check-label', text: t.more.reduceEffects }), el('span', { class: 'hint', text: t.more.reduceEffectsHint })),
      ),
      el(
        'label',
        { class: 'check-row', for: moreTimeId },
        this.moreTimeCheckbox,
        el('span', {}, el('span', { class: 'check-label', text: t.more.moreTime }), el('span', { class: 'hint', text: t.more.moreTimeHint })),
      ),
    );

    // Thème : Cybersecurity Tycoon ou la parodie Pipeau Tycoon. Il faut pouvoir
    // sauvegarder, puisque la page se recharge pour changer de thème.
    const themeName = nextId('theme');
    const themeRows = THEMES.map((theme) => {
      const id = nextId(`theme-${theme}`);
      const radio = el('input', { type: 'radio', id, name: themeName, value: theme, class: 'checkbox', disabled: !handlers.storageAvailable });
      radio.addEventListener('change', () => {
        if (radio.checked) handlers.setTheme(theme);
      });
      this.themeRadios.set(theme, radio);
      return el(
        'label',
        { class: 'check-row', for: id },
        radio,
        el('span', {}, el('span', { class: 'check-label', text: t.more.themes[theme].name }), el('span', { class: 'hint', text: t.more.themes[theme].hint })),
      );
    });
    const themeLegendId = nextId('theme-legend');
    const themeSection = el(
      'section',
      { class: 'more-section theme-section', 'aria-labelledby': themeLegendId },
      el('h3', { id: themeLegendId, class: 'more-title', text: t.more.themeTitle }),
      el('div', { role: 'radiogroup', 'aria-labelledby': themeLegendId, class: 'theme-choices' }, ...themeRows),
      el('p', { class: 'hint', text: handlers.storageAvailable ? t.more.themeHelp : t.more.themeNeedsStorage }),
    );

    // Sauvegarde
    this.saveStatus = el('p', { class: 'hint', role: 'status', text: t.more.notSavedYet });
    const saveButton = el('button', { type: 'button', class: 'btn', text: t.more.saveNow, disabled: !handlers.storageAvailable });
    saveButton.addEventListener('click', () => {
      if (!handlers.saveNow()) setText(this.saveStatus, t.more.saveFailed);
    });
    const save = section(t.more.saveTitle, saveButton, this.saveStatus);

    // Export
    const exportId = nextId('export');
    const exportArea = el('textarea', { id: exportId, class: 'code-area', readonly: true, rows: 3, spellcheck: 'false', 'aria-label': t.more.exportCodeLabel });
    const exportMessage = el('p', { class: 'hint', role: 'status' });
    const copyButton = el('button', { type: 'button', class: 'btn', text: t.more.copyButton });
    const exportBox = el('div', { class: 'export-box', hidden: true }, exportArea, el('div', { class: 'row' }, copyButton), exportMessage);
    const exportButton = el('button', { type: 'button', class: 'btn btn-primary', text: t.more.exportButton });
    exportButton.addEventListener('click', () => {
      exportArea.value = handlers.exportCode();
      exportBox.hidden = false;
      setText(exportMessage, '');
      exportArea.focus();
      exportArea.select();
    });
    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(exportArea.value);
        setText(exportMessage, t.more.copied);
      } catch {
        exportArea.select();
        setText(exportMessage, t.more.copyFailed);
      }
    });
    const exportSection = section(t.more.exportTitle, el('p', { class: 'hint', text: t.more.exportHelp }), exportButton, exportBox);

    // Import
    const importId = nextId('import');
    const importArea = el('textarea', { id: importId, class: 'code-area', rows: 3, spellcheck: 'false', autocomplete: 'off' });
    const importMessage = el('p', { class: 'form-message', role: 'alert' });
    const importButton = el('button', { type: 'button', class: 'btn btn-primary', text: t.more.importButton });
    importButton.addEventListener('click', async () => {
      const code = importArea.value;
      const check = handlers.checkImport(code);
      if (!check.ok) {
        importMessage.dataset['kind'] = 'error';
        setText(importMessage, t.more.importErrors[check.error]);
        return;
      }
      setText(importMessage, '');
      const confirmed = await confirmDialog({
        title: t.more.importConfirmTitle,
        text: t.more.importConfirmText,
        confirm: t.more.importConfirm,
        cancel: t.more.cancel,
      });
      if (!confirmed) return;
      handlers.applyImport(code);
      importArea.value = '';
      importMessage.dataset['kind'] = 'success';
      setText(importMessage, t.more.importSuccess);
    });
    const importSection = section(
      t.more.importTitle,
      el('p', { class: 'hint', text: t.more.importHelp }),
      el('label', { class: 'field-label', for: importId, text: t.more.importLabel }),
      importArea,
      el('div', { class: 'row' }, importButton),
      importMessage,
    );

    // Remise à zéro
    const resetButton = el('button', { type: 'button', class: 'btn btn-danger', text: t.more.resetButton });
    resetButton.addEventListener('click', async () => {
      const confirmed = await confirmDialog({
        title: t.more.resetConfirmTitle,
        text: t.more.resetConfirmText,
        confirm: t.more.resetConfirm,
        cancel: t.more.cancel,
        danger: true,
      });
      if (confirmed) handlers.reset();
    });
    const reset = section(t.more.resetTitle, el('p', { class: 'hint', text: t.more.resetHelp }), resetButton);

    // À propos
    const about = section(
      t.more.aboutTitle,
      el('p', { class: 'about-title', text: t.gameTitle }),
      el('p', { class: 'hint', text: t.tagline }),
      el('p', { class: 'hint', text: t.more.about }),
      el('p', { class: 'hint num', text: t.more.version(handlers.version) }),
    );

    this.element = el(
      'div',
      { class: 'more' },
      el('div', { class: 'panel-head' }, el('h2', { class: 'panel-title', text: t.more.title })),
      themeSection,
      ...handlers.extraSections,
      settings,
      ...(handlers.afterSettings ? [handlers.afterSettings] : []),
      save,
      exportSection,
      importSection,
      reset,
      about,
    );
    this.sync();
  }

  sync(): void {
    this.reduceCheckbox.checked = this.handlers.getReduceEffects();
    this.moreTimeCheckbox.checked = this.handlers.getMoreTime();
    this.soundCheckbox.checked = this.handlers.getSound();
    for (const [theme, radio] of this.themeRadios) radio.checked = theme === this.handlers.getTheme();
  }

  showSavedAt(date: Date): void {
    const time = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setText(this.saveStatus, t.more.savedAt(time));
  }
}
