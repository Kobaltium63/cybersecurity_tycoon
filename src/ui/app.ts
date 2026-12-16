/**
 * Assemble la page, fait tourner la boucle de jeu et branche la sauvegarde.
 * Toute la logique de jeu vient de core/ ; ici, on affiche et on réagit aux actions.
 */
import { clickValue, productionPerSecond } from '../core/economy.ts';
import { formatAmount, formatRate } from '../core/format.ts';
import { advance, buy, click } from '../core/game.ts';
import { createInitialState, type BuyMode, type GameState } from '../core/state.ts';
import { AUTOSAVE_INTERVAL_MS } from '../data/balance.ts';
import type { DefenseId } from '../data/defenses.ts';
import { t } from '../i18n/index.ts';
import { exportGame, importGame } from '../save/exportCode.ts';
import { parseSave, stringifySave } from '../save/serialize.ts';
import { createSaveStorage } from '../save/storage.ts';
import { COIN_SVG, DUCK_SVG, GARAGE_SVG, TAB_ICONS } from './art.ts';
import { DefenseList } from './defenseList.ts';
import { el, setAttr, setText, svgArt } from './dom.ts';
import { Particles, Toasts, floatGain, levelUp, squash } from './effects.ts';
import { MorePanel } from './morePanel.ts';

type TabId = 'defenses' | 'upgrades' | 'contracts' | 'prestige' | 'more';
const TABS: readonly TabId[] = ['defenses', 'upgrades', 'contracts', 'prestige', 'more'];
const DESKTOP_QUERY = '(min-width: 900px)';

declare const __APP_VERSION__: string;

function comingSoon(kind: 'upgrades' | 'contracts' | 'prestige'): HTMLElement {
  const info = t.comingSoon[kind];
  return el(
    'div',
    { class: 'coming-soon' },
    el('div', { class: 'panel-head' }, el('h2', { class: 'panel-title', text: info.title }), el('span', { class: 'badge', text: t.comingSoon.badge })),
    el('div', { class: 'coming-soon-body' }, svgArt(TAB_ICONS[kind]), el('p', { text: info.text })),
  );
}

export function startApp(root: HTMLElement): void {
  const storage = createSaveStorage();
  const now = () => Date.now();
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopQuery = window.matchMedia(DESKTOP_QUERY);
  const notices: string[] = [];

  // --- Chargement de la partie ---
  let state: GameState = createInitialState(now());
  const saved = storage.read();
  if (saved !== null) {
    const loaded = parseSave(saved, now());
    if (loaded.ok) state = loaded.state;
    else {
      storage.keepBroken(saved);
      notices.push(t.storage.brokenSave);
    }
  }
  if (!storage.available) notices.push(t.storage.unavailable);

  const effectsReduced = () => state.settings.reduceEffects || reducedMotionQuery.matches;
  const effects = { reduced: effectsReduced };

  // --- Construction de la page ---
  const moneyValue = el('span', { class: 'money-value num' });
  const rateValue = el('span', { class: 'rate num' });
  const clickInfo = el('span', { class: 'click-info num' });
  const counter = el(
    'div',
    { class: 'counter' },
    el('p', { class: 'money' }, svgArt(COIN_SVG), moneyValue, el('span', { class: 'visually-hidden', text: ` ${t.currency.many}` })),
    el('p', { class: 'counter-sub' }, rateValue, el('span', { class: 'sep', 'aria-hidden': 'true', text: '·' }), clickInfo),
  );

  const duckButton = el('button', { type: 'button', class: 'duck-button' }, svgArt(DUCK_SVG));
  const floaterLayer = el('div', { class: 'floater-layer', 'aria-hidden': 'true' });
  const canvas = el('canvas', { class: 'particles', 'aria-hidden': 'true' });
  const particles = new Particles(canvas);
  const stage = el(
    'div',
    { class: 'duck-stage' },
    el('div', { class: 'decor', 'aria-hidden': 'true' }, svgArt(GARAGE_SVG)),
    el('div', { class: 'duck-glow', 'aria-hidden': 'true' }),
    duckButton,
    canvas,
    floaterLayer,
  );
  const hero = el(
    'section',
    { class: 'hero', 'aria-label': t.gameTitle },
    el('h1', { class: 'game-title', text: t.gameTitle }),
    counter,
    stage,
  );

  const toasts = new Toasts();

  const defenseList = new DefenseList({
    onBuy(id: DefenseId, card: HTMLElement) {
      const result = buy(state, id, state.settings.buyMode);
      if (result.bought === 0) return;
      for (const threshold of result.thresholds) {
        toasts.show(t.defenses.thresholdToast(t.defenseInfo[id].name, formatAmount(threshold)), 'success');
      }
      if (result.thresholds.length > 0) levelUp(card, effects);
      render();
    },
    onBuyModeChange(mode: BuyMode) {
      state.settings.buyMode = mode;
      render();
    },
  });

  let lastSave: Date | null = null;
  const saveGame = (): boolean => {
    if (!storage.available) return false;
    const ok = storage.write(stringifySave(state, now()));
    if (ok) {
      lastSave = new Date();
      morePanel.showSavedAt(lastSave);
    }
    return ok;
  };

  const applyEffectsSetting = () => {
    document.documentElement.classList.toggle('reduce-effects', effectsReduced());
  };

  const morePanel = new MorePanel({
    getReduceEffects: () => state.settings.reduceEffects,
    setReduceEffects(on) {
      state.settings.reduceEffects = on;
      applyEffectsSetting();
      saveGame();
    },
    saveNow: saveGame,
    exportCode: () => exportGame(state, now()),
    checkImport: (code) => importGame(code, now()),
    applyImport(code) {
      const result = importGame(code, now());
      if (!result.ok) return;
      state = result.state;
      afterStateReplaced();
      toasts.show(t.more.importSuccess, 'success');
    },
    reset() {
      const settings = { ...state.settings };
      state = createInitialState(now());
      state.settings = settings;
      afterStateReplaced();
      toasts.show(t.more.resetDone, 'success');
    },
    storageAvailable: storage.available,
    version: __APP_VERSION__,
  });

  // Onglets : sur téléphone, un seul panneau visible ; sur PC, les défenses restent
  // au centre et les onglets pilotent la colonne de droite.
  const panels: Record<TabId, HTMLElement> = {
    defenses: defenseList.element,
    upgrades: comingSoon('upgrades'),
    contracts: comingSoon('contracts'),
    prestige: comingSoon('prestige'),
    more: morePanel.element,
  };
  const tabButtons = new Map<TabId, HTMLButtonElement>();
  const tabList = el('nav', { class: 'tabbar', role: 'tablist', 'aria-label': t.tabs.label });
  const panelElements: HTMLElement[] = [];
  for (const id of TABS) {
    const button = el(
      'button',
      { type: 'button', role: 'tab', id: `tab-${id}`, class: 'tab', 'data-tab': id, 'aria-controls': `panel-${id}` },
      svgArt(TAB_ICONS[id]),
      el('span', { class: 'tab-label', text: t.tabs[id] }),
    );
    button.addEventListener('click', () => selectTab(id));
    tabButtons.set(id, button);
    tabList.append(button);
    panelElements.push(
      el('section', { class: 'panel', id: `panel-${id}`, role: 'tabpanel', 'aria-labelledby': `tab-${id}`, 'data-panel': id, tabindex: '-1' }, panels[id]),
    );
  }
  tabList.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const visible = TABS.filter((id) => !(desktopQuery.matches && id === 'defenses'));
    const current = visible.indexOf(activeVisibleTab());
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = visible[(current + delta + visible.length) % visible.length];
    if (next) {
      selectTab(next);
      tabButtons.get(next)?.focus();
    }
    event.preventDefault();
  });

  let activeTab: TabId = 'defenses';
  /** Onglet affiché : sur PC, « Défenses » est toujours au centre, la droite montre les améliorations. */
  const activeVisibleTab = (): TabId => (desktopQuery.matches && activeTab === 'defenses' ? 'upgrades' : activeTab);
  const syncTabs = () => {
    const visibleTab = activeVisibleTab();
    root.dataset['tab'] = activeTab;
    root.dataset['side'] = visibleTab;
    for (const [id, button] of tabButtons) {
      const selected = id === visibleTab;
      setAttr(button, 'aria-selected', String(selected));
      setAttr(button, 'tabindex', selected ? '0' : '-1');
    }
  };
  function selectTab(id: TabId): void {
    activeTab = id;
    syncTabs();
  }
  desktopQuery.addEventListener('change', syncTabs);

  const banners = el('div', { class: 'banners' });
  for (const notice of notices) {
    const close = el('button', { type: 'button', class: 'banner-close', 'aria-label': t.storage.close, text: '×' });
    const banner = el('div', { class: 'banner', role: 'alert' }, el('p', { text: notice }), close);
    close.addEventListener('click', () => banner.remove());
    banners.append(banner);
  }

  root.replaceChildren(
    banners,
    el('div', { class: 'layout' }, hero, el('main', { class: 'panels' }, ...panelElements), tabList),
    toasts.element,
  );
  syncTabs();
  applyEffectsSetting();
  reducedMotionQuery.addEventListener('change', applyEffectsSetting);

  // --- Clic sur le canard ---
  duckButton.addEventListener('click', (event) => {
    const gained = click(state);
    const box = stage.getBoundingClientRect();
    // detail vaut 0 pour un clic au clavier : le gain part alors du centre du canard.
    const fromPointer = event.detail > 0 && event.clientX !== 0;
    const x = fromPointer ? event.clientX - box.left : box.width / 2;
    const y = fromPointer ? event.clientY - box.top : box.height / 2;
    squash(duckButton, effects);
    floatGain(floaterLayer, `+${formatRate(gained)}`, x, y);
    if (!effectsReduced()) particles.burst(x, y);
    render();
  });

  // --- Affichage ---
  function render(): void {
    const production = productionPerSecond(state);
    setText(moneyValue, formatAmount(state.money));
    setText(rateValue, t.counter.perSecond(formatRate(production)));
    const value = formatRate(clickValue(state));
    setText(clickInfo, t.counter.perClick(value));
    setAttr(duckButton, 'aria-label', t.duck.label(value));
    defenseList.update(state);
  }

  function afterStateReplaced(): void {
    morePanel.sync();
    applyEffectsSetting();
    saveGame();
    render();
  }

  // --- Boucle de jeu : la progression suit le temps réellement écoulé ---
  let lastTick = performance.now();
  const tick = () => {
    const current = performance.now();
    advance(state, (current - lastTick) / 1000);
    lastTick = current;
  };
  let looping = false;
  const frame = () => {
    tick();
    render();
    if (document.hidden) looping = false;
    else requestAnimationFrame(frame);
  };
  const startLoop = () => {
    if (looping) return;
    looping = true;
    requestAnimationFrame(frame);
  };
  startLoop();
  // Quand l'onglet est caché, les images ne sont plus dessinées : on continue le calcul
  // à intervalle régulier, sans rien afficher.
  window.setInterval(() => {
    if (document.hidden) tick();
  }, 1000);

  // --- Sauvegarde : toutes les 10 s, et quand la page est masquée ou fermée ---
  window.setInterval(saveGame, AUTOSAVE_INTERVAL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      tick();
      saveGame();
    } else {
      tick();
      startLoop();
    }
  });
  window.addEventListener('pagehide', () => {
    tick();
    saveGame();
  });

  render();
}
