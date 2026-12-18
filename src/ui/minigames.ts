/**
 * Fenêtres des mini-jeux de cyberattaque. Chaque mini-jeu se joue au doigt, à la souris
 * et au clavier (Tab, Entrée, Espace). Les règles viennent de core/minigames.ts.
 */
import type { AttackOutcome, Random } from '../core/events.ts';
import { formatAmount, formatRate } from '../core/format.ts';
import {
  createDdosGame,
  createPhishingRound,
  createRansomwareGame,
  hideRansomwareSequence,
  hitDdosBot,
  minigameSeconds,
  pickRansomwareSymbol,
  tickDdos,
} from '../core/minigames.ts';
import { MINIGAMES, type AttackKind } from '../data/events.ts';
import { t } from '../i18n/index.ts';
import { ALERT_ICON, CHECK_SVG } from './art.ts';
import { art } from './theme.ts';
import { el, setText, svgArt } from './dom.ts';

export interface AttackDialogOptions {
  attack: AttackKind;
  moreTime: boolean;
  /** Avantage « Bouclier de platine » : un échec ne réduit pas la production. */
  shielded?: boolean;
  random: Random;
  /** Applique le résultat au jeu et retourne le gain (réussite). */
  onOutcome(outcome: AttackOutcome): number;
  /** Appelé à chaque robot touché ou symbole choisi (petit son). */
  onTap?: () => void;
}

interface GameView {
  body: HTMLElement;
  /** Se résout quand la partie est finie. */
  result: Promise<{ outcome: 'success' | 'failure'; detail?: Node[] }>;
  /** Arrête les minuteurs (abandon). */
  stop(): void;
}

function phishingView(random: Random): GameView {
  const scenarios = t.phishingScenarios;
  const round = createPhishingRound(scenarios.length, 3, random);
  const scenario = scenarios[round.scenario] ?? scenarios[0];
  if (!scenario) throw new Error('Aucun scénario de phishing');
  let resolve!: (value: { outcome: 'success' | 'failure'; detail?: Node[] }) => void;
  const result = new Promise<{ outcome: 'success' | 'failure'; detail?: Node[] }>((r) => (resolve = r));
  const list = el('div', { class: 'phishing-list' });
  for (const index of round.order) {
    const message = scenario.messages[index];
    if (!message) continue;
    const button = el(
      'button',
      { type: 'button', class: 'phishing-message', 'aria-label': t.attacks.phishing.pick(message.from, message.subject) },
      el('span', { class: 'phishing-from' }, el('strong', { text: message.from }), el('span', { class: 'phishing-address', text: ` <${message.address}>` })),
      el('span', { class: 'phishing-subject', text: message.subject }),
    );
    button.addEventListener('click', () => {
      const right = index === scenario.fraud;
      const fraudMessage = scenario.messages[scenario.fraud];
      resolve({
        outcome: right ? 'success' : 'failure',
        detail: [
          el('p', { class: 'result-verdict', text: right ? t.attacks.phishing.right : t.attacks.phishing.wrong }),
          el(
            'div',
            { class: 'phishing-message is-fraud' },
            el('span', { class: 'fraud-badge', text: t.attacks.phishing.fraudBadge }),
            el('span', { class: 'phishing-from' }, el('strong', { text: fraudMessage?.from ?? '' }), el('span', { class: 'phishing-address', text: ` <${fraudMessage?.address ?? ''}>` })),
            el('span', { class: 'phishing-subject', text: fraudMessage?.subject ?? '' }),
          ),
          el('p', { class: 'result-clue' }, el('strong', { text: `${t.attacks.phishing.clueTitle} ` }), scenario.clue),
        ],
      });
    });
    list.append(button);
  }
  return { body: el('div', {}, el('p', { class: 'minigame-intro', text: t.attacks.phishing.intro }), list), result, stop() {} };
}

function ddosView(moreTime: boolean, random: Random, onTap?: () => void): GameView {
  const game = createDdosGame(moreTime, random);
  const { target, cells } = MINIGAMES.ddos;
  const total = minigameSeconds(MINIGAMES.ddos.seconds, moreTime);
  let resolve!: (value: { outcome: 'success' | 'failure' }) => void;
  const result = new Promise<{ outcome: 'success' | 'failure' }>((r) => (resolve = r));
  const progress = el('p', { class: 'minigame-progress num', 'aria-live': 'polite' });
  const timer = el('span', { class: 'minigame-timer num' });
  const timerBar = el('span', { class: 'timer-fill' });
  const buttons: HTMLButtonElement[] = [];
  const grid = el('div', { class: 'ddos-grid' });
  for (let cell = 0; cell < cells; cell++) {
    const button = el('button', { type: 'button', class: 'ddos-cell' }, svgArt(art.robot));
    button.addEventListener('click', () => {
      if (!hitDdosBot(game, cell, random)) return;
      onTap?.();
      render();
      // Au clavier, le focus passe directement au robot suivant.
      buttons.find((b, i) => game.bots.includes(i) && b !== button)?.focus();
      if (game.status === 'success') finish();
    });
    buttons.push(button);
    grid.append(button);
  }
  const render = () => {
    buttons.forEach((button, i) => {
      const active = game.bots.includes(i);
      button.disabled = !active;
      button.dataset['bot'] = String(active);
      button.setAttribute('aria-label', active ? t.attacks.ddos.robot : t.attacks.ddos.empty);
    });
    setText(progress, t.attacks.ddos.progress(formatAmount(game.hits), formatAmount(target)));
    setText(timer, t.attacks.ddos.time(formatRate(game.remaining)));
    timerBar.style.transform = `scaleX(${(game.remaining / total).toFixed(3)})`;
  };
  let raf = 0;
  let last = performance.now();
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    resolve({ outcome: game.status === 'success' ? 'success' : 'failure' });
  };
  const loop = (now: number) => {
    // Un onglet caché ne fait pas perdre de temps : au plus un quart de seconde par image.
    tickDdos(game, Math.min(0.25, (now - last) / 1000));
    last = now;
    render();
    if (game.status === 'playing') raf = requestAnimationFrame(loop);
    else finish();
  };
  render();
  raf = requestAnimationFrame((now) => {
    last = now;
    loop(now);
  });
  const body = el(
    'div',
    {},
    el('p', { class: 'minigame-intro', text: t.attacks.ddos.intro(formatAmount(target), formatAmount(total)) }),
    el('div', { class: 'minigame-status' }, progress, timer),
    el('span', { class: 'timer', 'aria-hidden': 'true' }, timerBar),
    grid,
  );
  return {
    body,
    result,
    stop() {
      done = true;
      cancelAnimationFrame(raf);
    },
  };
}

function ransomwareView(moreTime: boolean, random: Random, onTap?: () => void): GameView {
  const game = createRansomwareGame(random);
  const names = t.attacks.ransomware.symbols;
  let resolve!: (value: { outcome: 'success' | 'failure' }) => void;
  const result = new Promise<{ outcome: 'success' | 'failure' }>((r) => (resolve = r));
  const instruction = el('p', { class: 'minigame-intro', 'aria-live': 'polite', text: t.attacks.ransomware.memorize });
  const slots = el('ol', { class: 'ransom-slots' });
  const timerBar = el('span', { class: 'timer-fill' });
  const timerTrack = el('span', { class: 'timer', 'aria-hidden': 'true' }, timerBar);
  const readyButton = el('button', { type: 'button', class: 'btn btn-primary', text: t.attacks.ransomware.ready });
  const pad = el('div', { class: 'ransom-pad', hidden: true });
  const showSlots = () => {
    const reveal = game.status === 'memorize';
    slots.replaceChildren(
      ...game.sequence.map((symbol, i) => {
        const shown = reveal ? symbol : game.input[i];
        const name = shown === undefined ? '?' : names[shown] ?? '';
        return el('li', { class: `ransom-slot${shown === undefined ? '' : ' is-filled'}`, 'aria-label': name }, shown === undefined ? '?' : svgArt(art.ransomSymbols[shown] ?? ''));
      }),
    );
  };
  names.forEach((name, symbol) => {
    const button = el('button', { type: 'button', class: 'ransom-symbol', 'aria-label': name }, svgArt(art.ransomSymbols[symbol] ?? ''), el('span', { class: 'ransom-name', text: name }));
    button.addEventListener('click', () => {
      pickRansomwareSymbol(game, symbol);
      onTap?.();
      showSlots();
      if (game.status === 'success' || game.status === 'failure') resolve({ outcome: game.status });
    });
    pad.append(button);
  });
  const memorizeSeconds = minigameSeconds(MINIGAMES.ransomware.memorizeSeconds, moreTime);
  let raf = 0;
  let elapsed = 0;
  let last = performance.now();
  const toInput = () => {
    if (game.status !== 'memorize') return;
    cancelAnimationFrame(raf);
    hideRansomwareSequence(game);
    readyButton.hidden = true;
    timerTrack.hidden = true;
    pad.hidden = false;
    setText(instruction, t.attacks.ransomware.reproduce);
    showSlots();
    (pad.querySelector('button') as HTMLButtonElement | null)?.focus();
  };
  const animate = (now: number) => {
    // Comme pour le DDoS, le temps passé onglet caché ne compte pas.
    elapsed += Math.min(0.25, (now - last) / 1000);
    last = now;
    const ratio = Math.max(0, 1 - elapsed / memorizeSeconds);
    timerBar.style.transform = `scaleX(${ratio.toFixed(3)})`;
    if (ratio === 0) toInput();
    else if (game.status === 'memorize') raf = requestAnimationFrame(animate);
  };
  readyButton.addEventListener('click', toInput);
  raf = requestAnimationFrame(animate);
  showSlots();
  return {
    body: el('div', {}, instruction, timerTrack, slots, readyButton, pad),
    result,
    stop() {
      cancelAnimationFrame(raf);
    },
  };
}

/** Ouvre la fenêtre du mini-jeu, puis affiche le résultat et la leçon. */
export function runAttackDialog(options: AttackDialogOptions): Promise<AttackOutcome> {
  return new Promise((resolveDialog) => {
    const name = t.attacks.names[options.attack];
    const titleId = `attack-title-${Math.random().toString(36).slice(2)}`;
    const title = el('h2', { id: titleId, class: 'dialog-title' }, svgArt(ALERT_ICON), el('span', { text: name }));
    const content = el('div', { class: 'minigame-body' });
    const abandon = el('button', { type: 'button', class: 'btn', text: t.attacks.abandon });
    const actions = el('div', { class: 'dialog-actions' }, abandon);
    const dialog = el('dialog', { class: 'dialog minigame', 'aria-labelledby': titleId, 'data-attack': options.attack }, title, content, actions);

    const view =
      options.attack === 'phishing'
        ? phishingView(options.random)
        : options.attack === 'ddos'
          ? ddosView(options.moreTime, options.random, options.onTap)
          : ransomwareView(options.moreTime, options.random, options.onTap);
    content.append(view.body);

    let settled = false;
    let outcome: AttackOutcome = 'abandon';
    const close = () => {
      view.stop();
      dialog.close();
      dialog.remove();
      resolveDialog(outcome);
    };
    const giveUp = () => {
      if (settled) return close();
      settled = true;
      outcome = 'abandon';
      options.onOutcome('abandon');
      close();
    };
    abandon.addEventListener('click', giveUp);
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      giveUp();
    });

    void view.result.then(({ outcome: result, detail }) => {
      if (settled) return;
      settled = true;
      outcome = result;
      const gain = options.onOutcome(result);
      dialog.dataset['outcome'] = result;
      setText(title.lastChild ?? title, result === 'success' ? t.attacks.successTitle : t.attacks.failureTitle);
      if (result === 'success') title.firstElementChild?.replaceWith(svgArt(CHECK_SVG));
      const summary =
        result === 'success' ? t.attacks.successGain(formatAmount(gain)) : options.shielded ? t.attacks.failureShielded : t.attacks.failurePenalty;
      const next = el('button', { type: 'button', class: 'btn btn-primary', text: t.attacks.continue });
      next.addEventListener('click', close);
      content.replaceChildren(
        el('p', { class: `result-summary result-${result}`, text: summary }),
        ...(detail ?? []),
        el('p', { class: 'result-lesson', text: t.attacks.lessons[options.attack] }),
      );
      actions.replaceChildren(next);
      next.focus();
    });

    document.body.append(dialog);
    dialog.showModal();
    (content.querySelector('button:not([disabled])') as HTMLButtonElement | null)?.focus();
  });
}
