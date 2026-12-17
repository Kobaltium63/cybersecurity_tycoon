/**
 * Liste des défenses : cartes construites une seule fois, puis mises à jour seulement
 * quand une valeur affichée change.
 */
import {
  defenseOutput,
  isDefenseUnlocked,
  nextQuantityThreshold,
  previousQuantityThreshold,
  productionMultiplier,
  quantityMultiplier,
} from '../core/economy.ts';
import { formatAmount, formatPrice, formatRate } from '../core/format.ts';
import { nextLockedDefense, purchaseQuote } from '../core/game.ts';
import { hasPerk } from '../core/prestige.ts';
import { defenseUpgradeMultiplier } from '../core/upgrades.ts';
import { BUY_MODES, type BuyMode, type GameState } from '../core/state.ts';
import { DEFENSES, type DefenseDef, type DefenseId } from '../data/defenses.ts';
import { t } from '../i18n/index.ts';
import { LOCK_SVG } from './art.ts';
import { art } from './theme.ts';
import { el, setAttr, setText, svgArt, toggleClass } from './dom.ts';

type CardMode = 'hidden' | 'locked' | 'unlocked';

interface Card {
  def: DefenseDef;
  root: HTMLElement;
  name: HTMLElement;
  detail: HTMLElement;
  description: HTMLElement;
  owned: HTMLElement;
  production: HTMLElement;
  bonus: HTMLElement;
  next: HTMLElement;
  progress: HTMLElement;
  buyButton: HTMLButtonElement;
  buyLabel: HTMLElement;
  buyPrice: HTMLElement;
  autoBuyRow: HTMLElement;
  autoBuyBox: HTMLInputElement;
  mode: CardMode | null;
}

export interface DefenseListHandlers {
  onBuy(id: DefenseId, card: HTMLElement): void;
  onBuyModeChange(mode: BuyMode): void;
  onAutoBuyChange(id: DefenseId, on: boolean): void;
}

export class DefenseList {
  readonly element: HTMLElement;
  private readonly cards: Card[];
  private readonly modeButtons = new Map<BuyMode, HTMLButtonElement>();

  constructor(handlers: DefenseListHandlers) {
    const modeGroup = el('div', { class: 'buy-modes', role: 'group', 'aria-label': t.buyMode.label });
    for (const mode of BUY_MODES) {
      const button = el('button', { type: 'button', class: 'buy-mode', 'aria-pressed': 'false', text: t.buyMode[mode] });
      button.addEventListener('click', () => handlers.onBuyModeChange(mode));
      this.modeButtons.set(mode, button);
      modeGroup.append(button);
    }

    this.cards = DEFENSES.map((def) => this.createCard(def, handlers));
    this.element = el(
      'div',
      { class: 'defenses' },
      el('div', { class: 'panel-head' }, el('h2', { class: 'panel-title', text: t.defenses.title }), modeGroup),
      el('ul', { class: 'defense-list', role: 'list' }, ...this.cards.map((card) => card.root)),
    );
  }

  private createCard(def: DefenseDef, handlers: DefenseListHandlers): Card {
    const info = t.defenseInfo[def.id];
    const name = el('h3', { class: 'defense-name', text: info.name });
    const detail = el('p', { class: 'defense-detail', text: info.detail });
    const description = el('p', { class: 'defense-description', text: info.description });
    const owned = el('span', { class: 'defense-owned num' });
    const production = el('span', { class: 'defense-production num' });
    const bonus = el('span', { class: 'defense-bonus num' });
    const next = el('span', { class: 'defense-next num' });
    const progress = el('span', { class: 'progress-fill' });
    const buyLabel = el('span', { class: 'buy-label' });
    const buyPrice = el('span', { class: 'buy-price num' });
    const buyButton = el(
      'button',
      { type: 'button', class: 'buy-btn' },
      buyLabel,
      el('span', { class: 'buy-cost' }, svgArt(LOCK_SVG), svgArt(art.coin), buyPrice),
    );
    // Achat automatique : visible seulement avec l'avantage de prestige.
    const autoBuyBox = el('input', { type: 'checkbox', class: 'checkbox', 'aria-label': t.defenses.autoBuyLabel(info.name) });
    autoBuyBox.addEventListener('change', () => handlers.onAutoBuyChange(def.id, autoBuyBox.checked));
    const autoBuyRow = el('label', { class: 'auto-buy', hidden: true }, autoBuyBox, el('span', { text: t.defenses.autoBuy }));
    const root = el(
      'li',
      { class: 'defense', 'data-defense': def.id },
      el('div', { class: 'defense-icon' }, svgArt(art.defenseIcons[def.id])),
      el(
        'div',
        { class: 'defense-body' },
        el('div', { class: 'defense-title-row' }, name, owned),
        detail,
        description,
        el('div', { class: 'defense-stats' }, production, bonus, next),
        el('span', { class: 'progress', 'aria-hidden': 'true' }, progress),
        autoBuyRow,
      ),
      buyButton,
    );
    buyButton.addEventListener('click', () => {
      if (buyButton.getAttribute('aria-disabled') === 'true') return;
      handlers.onBuy(def.id, root);
    });
    return { def, root, name, detail, description, owned, production, bonus, next, progress, buyButton, buyLabel, buyPrice, autoBuyRow, autoBuyBox, mode: null };
  }

  cardElement(id: DefenseId): HTMLElement | undefined {
    return this.cards.find((card) => card.def.id === id)?.root;
  }

  update(state: GameState): void {
    const mode = state.settings.buyMode;
    for (const [buttonMode, button] of this.modeButtons) setAttr(button, 'aria-pressed', String(buttonMode === mode));

    const locked = nextLockedDefense(state);
    const multiplier = productionMultiplier(state);
    const autoBuyAvailable = hasPerk(state, 'autoBuy');
    for (const card of this.cards) {
      const cardMode: CardMode = isDefenseUnlocked(state, card.def) ? 'unlocked' : card.def === locked ? 'locked' : 'hidden';
      if (cardMode !== card.mode) this.applyMode(card, cardMode);
      if (cardMode === 'unlocked') this.updateUnlocked(card, state, mode, multiplier);
      card.autoBuyRow.hidden = !autoBuyAvailable || cardMode !== 'unlocked';
      const auto = state.settings.autoBuy.includes(card.def.id);
      if (card.autoBuyBox.checked !== auto) card.autoBuyBox.checked = auto;
    }
  }

  private applyMode(card: Card, mode: CardMode): void {
    // Une défense qui se dévoile en cours de partie (pas au chargement) a sa petite animation.
    const revealed = card.mode !== null && card.mode !== mode && mode !== 'hidden';
    card.mode = mode;
    if (revealed) {
      card.root.classList.remove('is-revealed');
      void card.root.offsetWidth;
      card.root.classList.add('is-revealed');
      card.root.addEventListener('animationend', () => card.root.classList.remove('is-revealed'), { once: true });
    }
    card.root.dataset['state'] = mode;
    card.root.hidden = mode === 'hidden';
    const info = t.defenseInfo[card.def.id];
    if (mode === 'locked') {
      setText(card.name, t.defenses.lockedName);
      setText(card.detail, '');
      setText(card.description, t.defenses.lockedHint);
    } else {
      setText(card.name, info.name);
      setText(card.detail, info.detail);
      setText(card.description, info.description);
    }
  }

  private updateUnlocked(card: Card, state: GameState, mode: BuyMode, multiplier: number): void {
    const { def } = card;
    const owned = state.owned[def.id];
    const info = t.defenseInfo[def.id];
    const quote = purchaseQuote(state, def, mode);

    setText(card.owned, formatAmount(owned));
    setAttr(card.owned, 'aria-label', t.defenses.owned(formatAmount(owned)));

    // Les améliorations de la défense comptent dans la production affichée.
    const total = defenseOutput(state, def) * multiplier;
    const unit = def.baseProduction * quantityMultiplier(owned) * defenseUpgradeMultiplier(state, def.id) * multiplier;
    const productionText = owned > 0 ? t.defenses.production(formatRate(total)) : t.defenses.perUnit(formatRate(unit));
    setText(card.production, productionText);

    const qty = quantityMultiplier(owned);
    setText(card.bonus, qty > 1 ? t.defenses.bonusActive(formatAmount(qty)) : '');
    toggleClass(card.bonus, 'is-empty', qty <= 1);

    const next = nextQuantityThreshold(owned);
    setText(card.next, t.defenses.nextBonus(formatAmount(next)));
    const previous = previousQuantityThreshold(owned);
    const ratio = Math.max(0, Math.min(1, (owned - previous) / (next - previous)));
    card.progress.style.transform = `scaleX(${ratio.toFixed(3)})`;

    const count = formatAmount(quote.count);
    const price = formatPrice(quote.price);
    setText(card.buyLabel, t.defenses.buy(count));
    setText(card.buyPrice, price);
    const label = quote.affordable
      ? t.defenses.buyLabel(count, info.name, price)
      : `${t.defenses.buyLabel(count, info.name, price)}. ${t.defenses.tooExpensive}`;
    setAttr(card.buyButton, 'aria-label', label);
    setAttr(card.buyButton, 'aria-disabled', String(!quote.affordable));
    toggleClass(card.root, 'is-affordable', quote.affordable);
  }
}
