/** Panneau des contrats clients. */
import { contractProgress, isContractUnlocked } from '../core/contracts.ts';
import { baseProductionPerSecond } from '../core/economy.ts';
import { formatAmount, formatRound } from '../core/format.ts';
import type { GameState } from '../core/state.ts';
import { CONTRACTS, type ContractDef, type ContractId } from '../data/contracts.ts';
import { t } from '../i18n/index.ts';
import { TAB_ICONS } from './art.ts';
import { el, setAttr, setText, svgArt } from './dom.ts';
import { formatDuration } from './progressViews.ts';

type ContractState = 'locked' | 'available' | 'busy' | 'active';

interface ContractCard {
  contract: ContractDef;
  root: HTMLElement;
  status: HTMLElement;
  estimate: HTMLElement;
  button: HTMLButtonElement;
  progress: HTMLElement;
  progressFill: HTMLElement;
  state: ContractState | null;
}

export class ContractsPanel {
  readonly element: HTMLElement;
  private readonly cards: ContractCard[];

  constructor(onStart: (id: ContractId) => void) {
    this.cards = CONTRACTS.map((contract) => {
      const name = t.contracts.names[contract.id];
      const status = el('p', { class: 'contract-status' });
      const estimate = el('p', { class: 'hint num contract-estimate' });
      const button = el('button', { type: 'button', class: 'btn btn-primary contract-start', text: t.contracts.start, 'aria-label': t.contracts.startLabel(name) });
      button.addEventListener('click', () => onStart(contract.id));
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
          el('p', { class: 'contract-terms num' }, `${t.contracts.duration(formatDuration(contract.durationSeconds))} · ${t.contracts.reward(formatDuration(contract.rewardSeconds))}`),
          estimate,
          status,
          progress,
          button,
        ),
      );
      return { contract, root, status, estimate, button, progress, progressFill, state: null };
    });
    this.element = el(
      'div',
      { class: 'contracts' },
      el('div', { class: 'panel-head' }, el('h2', { class: 'panel-title', text: t.contracts.title })),
      el('p', { class: 'hint contracts-intro', text: `${t.contracts.intro} ${t.contracts.oneAtATime}` }),
      el('ul', { class: 'upgrade-list', role: 'list' }, ...this.cards.map((c) => c.root)),
    );
  }

  update(state: GameState, now: number): void {
    const progress = contractProgress(state, now);
    const production = baseProductionPerSecond(state);
    for (const card of this.cards) {
      const { contract } = card;
      let cardState: ContractState;
      if (progress?.contract.id === contract.id) cardState = 'active';
      else if (!isContractUnlocked(state, contract)) cardState = 'locked';
      else if (state.contract) cardState = 'busy';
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
      setAttr(card.root, 'aria-busy', String(cardState === 'active'));
    }
  }
}
