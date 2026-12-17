/**
 * Onglet « Prestige » : revendre l'entreprise contre des canards de platine, et la liste
 * des avantages permanents.
 */
import { formatAmount } from '../core/format.ts';
import { earningsForPlatinum, isPrestigeVisible, platinumForEarnings, prestigePreview, type PrestigePreview } from '../core/prestige.ts';
import type { GameState } from '../core/state.ts';
import { PRESTIGE_UNLOCK_EARNINGS } from '../data/balance.ts';
import { PERKS, type PerkId } from '../data/prestige.ts';
import { t } from '../i18n/index.ts';
import { CHECK_SVG, LOCK_SVG } from './art.ts';
import { art } from './theme.ts';
import { confirmDialog } from './dialog.ts';
import { el, setAttr, setText, svgArt } from './dom.ts';

/** Bonus du prestige en pourcentage : ×1,5 → « 50 ». */
const percent = (multiplier: number) => formatAmount(Math.round((multiplier - 1) * 100));

interface PerkRow {
  id: PerkId;
  root: HTMLElement;
  status: HTMLElement;
}

export class PrestigePanel {
  readonly element: HTMLElement;
  private readonly count: HTMLElement;
  private readonly bonus: HTMLElement;
  private readonly lockedBox: HTMLElement;
  private readonly lockedText: HTMLElement;
  private readonly lockedFill: HTMLElement;
  private readonly sellBox: HTMLElement;
  private readonly gainText: HTMLElement;
  private readonly nextText: HTMLElement;
  private readonly sellButton: HTMLButtonElement;
  private readonly perks: PerkRow[];
  private preview: PrestigePreview | null = null;

  constructor(onSell: () => void) {
    this.count = el('span', { class: 'platinum-count num' });
    this.bonus = el('span', { class: 'platinum-bonus num' });
    const summary = el('div', { class: 'platinum-summary' }, svgArt(art.platinum), el('p', {}, this.count, this.bonus));

    this.lockedText = el('p', { class: 'hint num' });
    this.lockedFill = el('span', { class: 'progress-fill' });
    this.lockedBox = el('div', { class: 'prestige-locked' }, this.lockedText, el('span', { class: 'progress', 'aria-hidden': 'true' }, this.lockedFill));

    this.gainText = el('p', { class: 'prestige-gain num' });
    this.nextText = el('p', { class: 'hint num' });
    this.sellButton = el('button', { type: 'button', class: 'btn btn-prestige', text: t.prestige.sell });
    this.sellButton.addEventListener('click', async () => {
      if (!this.preview || this.preview.gain <= 0) return;
      if (await this.confirm(this.preview)) onSell();
    });
    this.sellBox = el('div', { class: 'prestige-sell' }, this.gainText, this.sellButton, this.nextText);

    this.perks = PERKS.map((perk) => {
      const status = el('span', { class: 'perk-status' });
      const info = t.prestige.perks[perk.id];
      const root = el(
        'li',
        { class: 'perk', 'data-perk': perk.id },
        el('span', { class: 'perk-mark' }, svgArt(CHECK_SVG), svgArt(LOCK_SVG)),
        el('div', {}, el('h4', { class: 'perk-name', text: info.name }), el('p', { class: 'perk-text', text: info.text }), status),
      );
      return { id: perk.id, root, status };
    });

    this.element = el(
      'div',
      { class: 'prestige' },
      el('div', { class: 'panel-head' }, el('h2', { class: 'panel-title', text: t.prestige.title })),
      el('p', { class: 'hint prestige-intro', text: t.prestige.intro }),
      summary,
      this.lockedBox,
      this.sellBox,
      el('h3', { class: 'subtitle', text: t.prestige.perksTitle }),
      el('ul', { class: 'perk-list', role: 'list' }, ...this.perks.map((p) => p.root)),
    );
  }

  update(state: GameState): void {
    setText(this.count, t.prestige.platinum(formatAmount(state.platinum)));
    const current = prestigePreview(state);
    setText(this.bonus, state.platinum > 0 ? t.prestige.bonus(percent(current.currentMultiplier)) : t.prestige.noBonus);

    const visible = isPrestigeVisible(state);
    this.lockedBox.hidden = visible;
    this.sellBox.hidden = !visible;
    if (!visible) {
      this.preview = null;
      setText(this.lockedText, t.prestige.locked(formatAmount(Math.ceil(PRESTIGE_UNLOCK_EARNINGS - state.totalEarnings))));
      this.lockedFill.style.transform = `scaleX(${(state.totalEarnings / PRESTIGE_UNLOCK_EARNINGS).toFixed(3)})`;
    } else {
      this.preview = current;
      setText(this.gainText, current.gain > 0 ? t.prestige.gain(formatAmount(current.gain)) : t.prestige.noGain);
      const next = earningsForPlatinum(platinumForEarnings(state.totalEarnings) + 1);
      setText(this.nextText, t.prestige.nextAt(formatAmount(next)));
      this.sellButton.disabled = current.gain <= 0;
      this.sellBox.dataset['ready'] = String(current.gain > 0);
    }

    for (const row of this.perks) {
      const perk = PERKS.find((p) => p.id === row.id);
      if (!perk) continue;
      const unlocked = state.platinum >= perk.platinum;
      row.root.dataset['state'] = unlocked ? 'unlocked' : 'locked';
      setText(row.status, unlocked ? t.prestige.perkUnlocked : t.prestige.perkLocked(formatAmount(perk.platinum)));
      setAttr(row.root, 'aria-label', `${t.prestige.perks[row.id].name} : ${unlocked ? t.prestige.perkUnlocked : t.prestige.perkLocked(formatAmount(perk.platinum))}`);
    }
  }

  /** Écran de confirmation : le gain, le nouveau bonus, ce qui sera perdu et ce qui est gardé. */
  private confirm(preview: PrestigePreview): Promise<boolean> {
    const p = t.prestige;
    const lost = [
      p.lostMoney(formatAmount(preview.lost.money)),
      p.lostDefenses(formatAmount(preview.lost.defenses)),
      p.lostUpgrades(formatAmount(preview.lost.upgrades)),
    ];
    if (preview.lost.contracts > 0) lost.push(p.lostContracts(formatAmount(preview.lost.contracts)));
    const body: Node[] = [
      el('p', { class: 'dialog-text prestige-confirm-bonus num', text: p.confirmBonus(percent(preview.currentMultiplier), percent(preview.newMultiplier)) }),
      ...preview.newPerks.map((id) => el('p', { class: 'dialog-text prestige-confirm-perk', text: p.confirmPerk(p.perks[id].name) })),
      el('p', { class: 'dialog-subtitle', text: p.lostTitle }),
      el('ul', { class: 'dialog-list num' }, ...lost.map((line) => el('li', { text: line }))),
      el('p', { class: 'dialog-subtitle', text: p.keptTitle }),
      el('p', { class: 'dialog-text', text: p.kept }),
    ];
    return confirmDialog({
      title: p.confirmTitle,
      text: p.confirmGain(formatAmount(preview.gain), formatAmount(preview.total)),
      body,
      confirm: p.confirm,
      cancel: p.cancel,
      className: 'prestige-dialog',
    });
  }
}
