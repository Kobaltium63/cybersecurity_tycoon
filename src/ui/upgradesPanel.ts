/** Panneau des améliorations : à acheter, puis acquises. */
import { isDefenseUnlocked } from '../core/economy.ts';
import { formatAmount, formatNumber, formatPrice } from '../core/format.ts';
import type { GameState } from '../core/state.ts';
import { UPGRADES_BY_PRICE, upgradeStatus, type UpgradeStatus } from '../core/upgrades.ts';
import { getDefense, type DefenseId } from '../data/defenses.ts';
import { isSecretUpgradeId, type UpgradeDef, type UpgradeId } from '../data/upgrades.ts';
import { t } from '../i18n/index.ts';
import { CHECK_SVG, CLICK_ICON, GLOBAL_ICON, LOCK_SVG } from './art.ts';
import { art } from './theme.ts';
import { el, setAttr, setText, svgArt, toggleClass } from './dom.ts';

interface UpgradeCard {
  upgrade: UpgradeDef;
  root: HTMLElement;
  condition: HTMLElement;
  button: HTMLButtonElement;
  price: HTMLElement;
  status: UpgradeStatus | null;
}

function upgradeInfo(upgrade: UpgradeDef): { name: string; text: string } {
  if (upgrade.kind === 'click') return t.clickUpgradeInfo[upgrade.id];
  if (upgrade.kind === 'global') return t.globalUpgradeInfo[upgrade.id];
  if (isSecretUpgradeId(upgrade.id)) return t.secretUpgradeInfo[upgrade.id];
  return t.defenseUpgradeInfo[upgrade.defense];
}

export function upgradeName(upgrade: UpgradeDef): string {
  return upgradeInfo(upgrade).name;
}

function upgradeText(upgrade: UpgradeDef): string {
  return upgradeInfo(upgrade).text;
}

function upgradeEffect(upgrade: UpgradeDef): string {
  if (upgrade.kind === 'defense') {
    return t.upgrades.defenseEffect(t.defenseInfo[upgrade.defense].name, formatNumber(upgrade.multiplier, { rounding: 'nearest', decimals: 1 }));
  }
  if (upgrade.kind === 'global') return t.upgrades.globalEffect(formatNumber(upgrade.multiplier, { rounding: 'nearest', decimals: 2 }));
  return t.upgrades.clickEffect(String(Math.round(upgrade.share * 100)));
}

export class UpgradesPanel {
  readonly element: HTMLElement;
  private readonly cards: UpgradeCard[];
  private readonly availableList: HTMLElement;
  private readonly ownedList: HTMLElement;
  private readonly ownedSection: HTMLElement;
  private readonly empty: HTMLElement;

  constructor(onBuy: (id: UpgradeId) => void) {
    this.availableList = el('ul', { class: 'upgrade-list', role: 'list' });
    this.ownedList = el('ul', { class: 'upgrade-list upgrade-list-owned', role: 'list' });
    this.empty = el('p', { class: 'hint empty-hint', text: t.upgrades.none });
    this.ownedSection = el('section', { class: 'upgrade-owned-section' }, el('h3', { class: 'subtitle', text: t.upgrades.owned }), this.ownedList);
    this.cards = UPGRADES_BY_PRICE.map((upgrade) => this.createCard(upgrade, onBuy));
    this.element = el(
      'div',
      { class: 'upgrades' },
      el('div', { class: 'panel-head' }, el('h2', { class: 'panel-title', text: t.upgrades.title })),
      el('h3', { class: 'subtitle', text: t.upgrades.available }),
      this.empty,
      this.availableList,
      this.ownedSection,
    );
  }

  private createCard(upgrade: UpgradeDef, onBuy: (id: UpgradeId) => void): UpgradeCard {
    const iconMarkup = upgrade.kind === 'defense' ? art.defenseIcons[upgrade.defense] : upgrade.kind === 'global' ? GLOBAL_ICON : CLICK_ICON;
    const condition = el('p', { class: 'upgrade-condition' });
    const price = el('span', { class: 'buy-price num' });
    const button = el(
      'button',
      { type: 'button', class: 'buy-btn' },
      el('span', { class: 'buy-label', text: t.upgrades.buy }),
      el('span', { class: 'buy-cost' }, svgArt(LOCK_SVG), svgArt(art.coin), price),
    );
    const root = el(
      'li',
      { class: 'upgrade', 'data-upgrade': upgrade.id },
      el('div', { class: 'defense-icon upgrade-icon' }, svgArt(iconMarkup)),
      el(
        'div',
        { class: 'defense-body' },
        el('div', { class: 'defense-title-row' }, el('h4', { class: 'defense-name', text: upgradeName(upgrade) }), el('span', { class: 'owned-badge' }, svgArt(CHECK_SVG), t.upgrades.ownedBadge)),
        el('p', { class: 'upgrade-effect', text: upgradeEffect(upgrade) }),
        el('p', { class: 'defense-description', text: upgradeText(upgrade) }),
        condition,
      ),
      button,
    );
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      onBuy(upgrade.id);
    });
    return { upgrade, root, condition, button, price, status: null };
  }

  update(state: GameState): void {
    const unlocked = (id: DefenseId) => isDefenseUnlocked(state, getDefense(id));
    let layoutChanged = false;
    for (const card of this.cards) {
      const status = upgradeStatus(state, card.upgrade, unlocked);
      if (status !== card.status) {
        card.status = status;
        card.root.dataset['state'] = status;
        layoutChanged = true;
      }
      if (status === 'available' || status === 'locked') this.updateBuyable(card, state);
    }
    if (layoutChanged) this.relayout();
  }

  private relayout(): void {
    const available = this.cards.filter((c) => c.status === 'available' || c.status === 'locked');
    const owned = this.cards.filter((c) => c.status === 'owned');
    this.availableList.replaceChildren(...available.map((c) => c.root));
    this.ownedList.replaceChildren(...owned.map((c) => c.root));
    this.ownedSection.hidden = owned.length === 0;
    this.empty.hidden = available.length > 0;
  }

  private updateBuyable(card: UpgradeCard, state: GameState): void {
    const { upgrade } = card;
    const name = upgradeName(upgrade);
    const price = formatPrice(upgrade.price);
    const affordable = card.status === 'available' && state.money >= upgrade.price;
    setText(card.price, price);
    let reason = '';
    if (card.status === 'locked' && upgrade.kind === 'defense') {
      reason = t.upgrades.requires(formatAmount(upgrade.required), t.defenseInfo[upgrade.defense].name, formatAmount(state.owned[upgrade.defense]));
    }
    setText(card.condition, reason);
    const label = card.status === 'locked' ? t.upgrades.lockedLabel(name, reason) : t.upgrades.buyLabel(name, price) + (affordable ? '' : `. ${t.defenses.tooExpensive}`);
    setAttr(card.button, 'aria-label', label);
    setAttr(card.button, 'aria-disabled', String(!affordable));
    toggleClass(card.root, 'is-affordable', affordable);
  }
}
