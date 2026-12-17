/** Panneau des contrats clients. */
import { canStartContract, contractPrice, contractProgress, contractSlots, isContractUnlocked } from '../core/contracts.ts';
import { baseProductionPerSecond } from '../core/economy.ts';
import { formatAmount, formatPrice, formatRound } from '../core/format.ts';
import type { GameState } from '../core/state.ts';
import { CONTRACTS, type ContractDef, type ContractId } from '../data/contracts.ts';
import { t } from '../i18n/index.ts';
import { LOCK_SVG, TAB_ICONS } from './art.ts';
import { art } from './theme.ts';
import { el, setAttr, setText, svgArt, toggleClass } from './dom.ts';
import { formatDuration } from './progressViews.ts';

type ContractState = 'locked' | 'available' | 'busy' | 'active';

interface ContractCard {
  contract: ContractDef;
  root: HTMLElement;
  status: HTMLElement;
  estimate: HTMLElement;
  button: HTMLButtonElement;
  price: HTMLElement;
  progress: HTMLElement;
  progressFill: HTMLElement;
  state: ContractState | null;
}

export class ContractsPanel {
  readonly element: HTMLElement;
  private readonly cards: ContractCard[];
  private readonly intro: HTMLElement;

  constructor(onStart: (id: ContractId) => void) {
    this.cards = CONTRACTS.map((contract) => {
      const name = t.contracts.names[contract.id];
      const status = el('p', { class: 'contract-status' });
      const estimate = el('p', { class: 'hint num contract-estimate' });
      // Comme pour les défenses : le prix est sur le bouton, qui reste inactif sans la somme.
      const price = el('span', { class: 'buy-price num' });
      const button = el(
        'button',
        { type: 'button', class: 'buy-btn contract-start' },
        el('span', { class: 'buy-label', text: t.contracts.start }),
        el('span', { class: 'buy-cost' }, svgArt(LOCK_SVG), svgArt(art.coin), price),
      );
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-disabled') === 'true') return;
        onStart(contract.id);
      });
      const progressFill = el('span', { class: 'progress-fill' });
      const progress = el('span', { class: 'progress contract-progress', 'aria-hidden': 'true' }, progressFill);
      const root = el(
        'li',
        { class: 'contract', 'data-contract': contract.id },
        el('div', { class: 'defense-icon contract-icon' }, svgArt(TAB_ICONS.contracts)),
        el(
          'div',
          { class: 'defense-body' },
          el('h3', { class: 'defense-name', text: name }),
          el('p', { class: 'defense-description', text: t.contracts.briefs[contract.id] }),
          el(
            'p',
            { class: 'contract-terms num' },
            `${t.contracts.duration(formatDuration(contract.durationSeconds))} · ${t.contracts.reward(formatDuration(contract.rewardSeconds))} · ${t.contracts.price(formatDuration(contract.priceSeconds))}`,
          ),
          estimate,
          status,
          progress,
          button,
        ),
      );
      return { contract, root, status, estimate, button, price, progress, progressFill, state: null };
    });
    this.intro = el('p', { class: 'hint contracts-intro' });
    this.element = el(
      'div',
      { class: 'contracts' },
      el('div', { class: 'panel-head' }, el('h2', { class: 'panel-title', text: t.contracts.title })),
      this.intro,
      el('ul', { class: 'upgrade-list', role: 'list' }, ...this.cards.map((c) => c.root)),
    );
  }

  update(state: GameState, now: number): void {
    const production = baseProductionPerSecond(state);
    const slots = contractSlots(state);
    const full = state.contracts.length >= slots;
    setText(this.intro, `${t.contracts.intro} ${slots > 1 ? t.contracts.twoAtATime : t.contracts.oneAtATime}`);
    for (const card of this.cards) {
      const { contract } = card;
      const progress = contractProgress(state, contract.id, now);
      let cardState: ContractState;
      if (progress) cardState = 'active';
      else if (!isContractUnlocked(state, contract)) cardState = 'locked';
      else if (full) cardState = 'busy';
      else cardState = 'available';
      if (cardState !== card.state) {
        card.state = cardState;
        card.root.dataset['state'] = cardState;
        card.button.hidden = cardState !== 'available';
        card.progress.hidden = cardState !== 'active';
      }
      if (cardState === 'locked') setText(card.status, t.contracts.locked(formatRound(contract.requiredRunEarnings)));
      else if (cardState === 'busy') setText(card.status, t.contracts.busy);
      else if (cardState === 'active' && progress) {
        setText(card.status, `${t.contracts.inProgress} · ${t.contracts.remaining(formatDuration(Math.ceil(progress.remaining)))}`);
        card.progressFill.style.transform = `scaleX(${progress.ratio.toFixed(3)})`;
      } else setText(card.status, '');
      const estimate = cardState === 'locked' ? '' : t.contracts.rewardEstimate(formatAmount(production * contract.rewardSeconds));
      setText(card.estimate, estimate);
      if (cardState === 'available') {
        const name = t.contracts.names[contract.id];
        const price = formatPrice(contractPrice(state, contract));
        const affordable = canStartContract(state, contract);
        setText(card.price, price);
        setAttr(card.button, 'aria-label', t.contracts.startLabel(name, price) + (affordable ? '' : `. ${t.defenses.tooExpensive}`));
        setAttr(card.button, 'aria-disabled', String(!affordable));
        toggleClass(card.root, 'is-affordable', affordable);
      } else toggleClass(card.root, 'is-affordable', false);
      setAttr(card.root, 'aria-busy', String(cardState === 'active'));
    }
  }
}
