/**
 * Assemble la page, fait tourner la boucle de jeu et branche la sauvegarde.
 * Toute la logique de jeu vient de core/ ; ici, on affiche et on réagit aux actions.
 */
import { checkAchievements } from '../core/achievements.ts';
import { autoBuy, setAutoBuy } from '../core/autoBuy.ts';
import { decorFor } from '../core/decor.ts';
import { endingSummary, isUniverseComplete, restartGame } from '../core/ending.ts';
import { hasPerk, sellCompany } from '../core/prestige.ts';
import { completeContractsIfDone, relaunchContracts, startContract } from '../core/contracts.ts';
import { catchGoldenDuck, dismissUrssaf, finishAttack, startAttack, tickEvents, type EventNotice } from '../core/events.ts';
import { clickValue, isDefenseUnlocked, productionPerSecond } from '../core/economy.ts';
import { formatAmount, formatRate } from '../core/format.ts';
import { advance, buy, click } from '../core/game.ts';
import { applyAbsence, offlineMaxSeconds, type AbsenceReport } from '../core/offline.ts';
import { buyUpgrade } from '../core/upgrades.ts';
import { createInitialState, type BuyMode, type GameState } from '../core/state.ts';
import { AUTOSAVE_INTERVAL_MS } from '../data/balance.ts';
import type { ContractId } from '../data/contracts.ts';
import { DECOR_IDS, type DecorId } from '../data/decor.ts';
import { getDefense, type DefenseId } from '../data/defenses.ts';
import { FROZEN_PAGE_GAP_SECONDS } from '../data/offline.ts';
import { getUpgrade, type UpgradeId } from '../data/upgrades.ts';
import { t } from '../i18n/index.ts';
import { exportGame, importGame } from '../save/exportCode.ts';
import { findRecoverableSave } from '../save/recovery.ts';
import { decodeSave, encodeSave } from '../save/serialize.ts';
import { createSaveStorage } from '../save/storage.ts';
import { TAB_ICONS } from './art.ts';
import { applyTheme, art } from './theme.ts';
import { ContractsPanel } from './contractsPanel.ts';
import { DefenseList } from './defenseList.ts';
import { infoDialog } from './dialog.ts';
import { el, setAttr, setText, svgArt } from './dom.ts';
import { Particles, Toasts, celebrate, fadeIn, floatGain, levelUp, pop, ringAt, squash } from './effects.ts';
import { SoundBoard } from './sound.ts';
import { installSection, registerServiceWorker } from './pwa.ts';
import { EventsLayer } from './eventsLayer.ts';
import { showEndingScreen } from './endingScreen.ts';
import { calibrationFromAddress } from './addressOptions.ts';
import { applyBonusCode } from './bonusCodes.ts';
import { connectHiddenAutoBuy } from './hiddenAutoBuy.ts';
import { connectHiddenBakeryRelaunch } from './hiddenBakeryRelaunch.ts';
import { runAttackDialog } from './minigames.ts';
import { MorePanel } from './morePanel.ts';
import { PrestigePanel } from './prestigePanel.ts';
import { AchievementsView, StatsView, achievementName, formatDuration } from './progressViews.ts';
import { TipBanner } from './tipBanner.ts';
import { UpgradesPanel, upgradeName } from './upgradesPanel.ts';
import { urssafDialog } from './urssafDialog.ts';

type TabId = 'defenses' | 'upgrades' | 'contracts' | 'prestige' | 'more';
const TABS: readonly TabId[] = ['defenses', 'upgrades', 'contracts', 'prestige', 'more'];
const DESKTOP_QUERY = '(min-width: 900px)';
const DECOR_STEPS_ORDER: readonly DecorId[] = DECOR_IDS;

declare const __APP_VERSION__: string;

export function startApp(root: HTMLElement): void {
  const storage = createSaveStorage();
  const now = () => Date.now();
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopQuery = window.matchMedia(DESKTOP_QUERY);
  const notices: string[] = [];

  // --- Chargement de la partie ---
  /** Étalonnage lu dans l'adresse, appliqué à toute partie chargée. */
  const calibration = calibrationFromAddress(window.location.search);
  let state: GameState = createInitialState(now());
  state.calibration = calibration;
  /** Résumé de l'absence depuis la dernière sauvegarde, affiché une fois la page prête. */
  let absenceOnLoad: AbsenceReport | null = null;
  const saved = storage.read();
  const loaded = saved === null ? null : decodeSave(saved, now());
  // Partie refusée par une version précédente (copie de secours) qui se charge maintenant :
  // si elle est plus avancée que la partie actuelle, on la reprend.
  const recovered = findRecoverableSave(storage.readBroken(), loaded?.ok ? loaded.state : null, now());
  if (recovered) {
    state = recovered.state;
    state.calibration = calibration;
    absenceOnLoad = applyAbsence(state, recovered.savedAt, now(), 'closed');
    if (storage.write(encodeSave(state, now()))) storage.clearBroken();
    // Une sauvegarde actuelle refusée devient à son tour la copie de secours.
    if (saved !== null && loaded && !loaded.ok) storage.keepBroken(saved);
    notices.push(t.storage.recoveredSave);
  } else if (loaded?.ok) {
    state = loaded.state;
    state.calibration = calibration;
    absenceOnLoad = applyAbsence(state, loaded.savedAt, now(), 'closed');
  } else if (saved !== null && loaded) {
    // La sauvegarde refusée est gardée de côté, puis une nouvelle partie commence.
    storage.keepBroken(saved);
    notices.push(
      loaded.error === 'modifiee' ? t.storage.tamperedSave : loaded.error === 'incoherente' ? t.storage.impossibleSave : t.storage.brokenSave,
    );
  }
  // Le thème choisi s'applique avant de construire la page (textes, dessins, sons).
  const appliedTheme = state.settings.theme;
  applyTheme(appliedTheme);
  if (!storage.available) notices.push(t.storage.unavailable);

  const effectsReduced = () => state.settings.reduceEffects || reducedMotionQuery.matches;
  const effects = { reduced: effectsReduced };
  const toasts = new Toasts();
  // Les sons suivent le réglage de la partie en cours, et attendent une première action.
  const sounds = new SoundBoard(() => state.settings.sound, state.settings.theme);

  // --- Construction de la page ---
  const moneyValue = el('span', { class: 'money-value num' });
  const rateValue = el('span', { class: 'rate num' });
  const clickInfo = el('span', { class: 'click-info num' });
  // Canards de platine, affichés sous le compteur dès la première revente.
  const platinumValue = el('span', { class: 'num' });
  const platinumChip = el('p', { class: 'platinum-chip', hidden: true }, svgArt(art.platinum), platinumValue);
  const counter = el(
    'div',
    { class: 'counter' },
    el('p', { class: 'money' }, svgArt(art.coin), moneyValue, el('span', { class: 'visually-hidden', text: ` ${t.currency.many}` })),
    el('p', { class: 'counter-sub' }, rateValue, el('span', { class: 'sep', 'aria-hidden': 'true', text: '·' }), clickInfo),
    platinumChip,
  );

  const eventsLayer = new EventsLayer({
    reduced: effectsReduced,
    onCatchGolden() {
      const box = eventsLayer.golden.getBoundingClientRect();
      if (!catchGoldenDuck(state)) return;
      sounds.play('goldenCatch');
      ringAt(box.left + box.width / 2, box.top + box.height / 2, effects);
      celebrate('golden', effects);
      toasts.show(t.golden.caught, 'success');
      unlockAchievements();
      render();
    },
    onDefend: () => void defend(),
  });

  // Décor : garage, bureau, tour, centre mondial.
  let decor: DecorId = decorFor(state);
  const decorBox = el('div', { class: 'decor', 'aria-hidden': 'true', 'data-decor': decor }, svgArt(art.decor[decor]));

  const duckButton = el('button', { type: 'button', class: 'duck-button' }, svgArt(art.duck));
  const floaterLayer = el('div', { class: 'floater-layer', 'aria-hidden': 'true' });
  const canvas = el('canvas', { class: 'particles', 'aria-hidden': 'true' });
  const particles = new Particles(canvas);
  const stage = el(
    'div',
    { class: 'duck-stage' },
    decorBox,
    el('div', { class: 'duck-glow', 'aria-hidden': 'true' }),
    duckButton,
    canvas,
    floaterLayer,
  );
  const tipBanner = new TipBanner();
  const hero = el(
    'section',
    { class: 'hero', 'aria-label': t.gameTitle },
    el('h1', { class: 'game-title', text: t.gameTitle }),
    counter,
    eventsLayer.effects,
    eventsLayer.warning,
    stage,
    tipBanner.element,
  );

  /** Débloque les succès mérités et les annonce. */
  const unlockAchievements = () => {
    const unlocked = checkAchievements(state);
    if (unlocked.length > 0) sounds.play('achievement');
    const [only] = unlocked;
    if (unlocked.length === 1 && only) toasts.show(t.achievements.toast(achievementName(only)), 'success');
    // Plusieurs d'un coup (par exemple au chargement d'une ancienne partie) : un seul message.
    else if (unlocked.length > 1) toasts.show(t.achievements.toastMany(formatAmount(unlocked.length)), 'success');
  };

  const defenseList = new DefenseList({
    onBuy(id: DefenseId, card: HTMLElement) {
      const result = buy(state, id, state.settings.buyMode);
      if (result.bought === 0) return;
      for (const threshold of result.thresholds) {
        toasts.show(t.defenses.thresholdToast(t.defenseInfo[id].name, formatAmount(threshold)), 'success');
      }
      if (result.thresholds.length > 0) {
        levelUp(card, effects);
        sounds.play('bonus');
      } else {
        pop(card, effects);
        sounds.play('buy');
      }
      unlockAchievements();
      render();
    },
    onBuyModeChange(mode: BuyMode) {
      state.settings.buyMode = mode;
      render();
    },
    onAutoBuyChange(id: DefenseId, on: boolean) {
      setAutoBuy(state, id, on);
      saveGame();
      render();
    },
  });

  const upgradesPanel = new UpgradesPanel((id: UpgradeId) => {
    const unlocked = (defense: DefenseId) => isDefenseUnlocked(state, getDefense(defense));
    if (!buyUpgrade(state, id, unlocked)) return;
    sounds.play('upgrade');
    toasts.show(t.upgrades.bought(upgradeName(getUpgrade(id))), 'success');
    unlockAchievements();
    render();
  });
  const contractsPanel = new ContractsPanel((id: ContractId) => {
    if (!startContract(state, id, now())) return;
    sounds.play('buy');
    toasts.show(t.contracts.started(t.contracts.names[id]), 'success');
    saveGame();
    render();
  });
  const prestigePanel = new PrestigePanel(() => {
    const gain = sellCompany(state);
    if (gain <= 0) return;
    sounds.play('prestige');
    celebrate('prestige', effects, svgArt(art.platinum));
    toasts.show(t.prestige.done(formatAmount(gain)), 'success');
    // Sauvegarde juste après la revente, comme le demande CLAUDE.md.
    saveGame();
    unlockAchievements();
    render();
    statsView.update(state);
  });
  const achievementsView = new AchievementsView();
  const statsView = new StatsView();

  let lastSave: Date | null = null;
  const saveGame = (): boolean => {
    if (!storage.available) return false;
    const ok = storage.write(encodeSave(state, now()));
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
    getSound: () => state.settings.sound,
    setSound(on) {
      state.settings.sound = on;
      saveGame();
      // Petit son de confirmation quand on les réactive.
      if (on) sounds.play('tap');
    },
    getMoreTime: () => state.settings.moreTime,
    setMoreTime(on) {
      state.settings.moreTime = on;
      saveGame();
    },
    getTheme: () => state.settings.theme,
    setTheme(theme) {
      if (theme === state.settings.theme) return;
      state.settings.theme = theme;
      if (!reloadWithTheme()) {
        // Sauvegarde impossible : on garde le thème affiché plutôt que de perdre la partie.
        state.settings.theme = appliedTheme;
        morePanel.sync();
      }
    },
    saveNow: saveGame,
    exportCode() {
      state.stats.exports += 1;
      unlockAchievements();
      return exportGame(state, now());
    },
    checkImport: (code) => importGame(code, now()),
    applyImport(code) {
      const result = importGame(code, now());
      if (!result.ok) return;
      // Un ancien code n'efface pas un contrôle de l'URSSOUF en cours.
      const urssafPenalty = state.urssaf.penaltyLeft;
      state = result.state;
      state.calibration = calibration;
      state.urssaf.penaltyLeft = Math.max(state.urssaf.penaltyLeft, urssafPenalty);
      afterStateReplaced();
      toasts.show(t.more.importSuccess, 'success');
    },
    reset() {
      state = restartGame(state, now());
      afterStateReplaced();
      toasts.show(t.more.resetDone, 'success');
    },
    storageAvailable: storage.available,
    version: __APP_VERSION__,
    extraSections: [achievementsView.element, statsView.element],
    afterSettings: installSection(),
  });

  // Onglets : sur téléphone, un seul panneau visible ; sur PC, les défenses restent
  // au centre et les onglets pilotent la colonne de droite.
  const panels: Record<TabId, HTMLElement> = {
    defenses: defenseList.element,
    upgrades: upgradesPanel.element,
    contracts: contractsPanel.element,
    prestige: prestigePanel.element,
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
    const before = activeVisibleTab();
    activeTab = id;
    syncTabs();
    const after = activeVisibleTab();
    if (after !== before) {
      const panel = panelElements[TABS.indexOf(after)];
      if (panel) fadeIn(panel, effects);
    }
  }
  desktopQuery.addEventListener('change', syncTabs);

  const banners = el('div', { class: 'banners' });
  for (const notice of notices) {
    const close = el('button', { type: 'button', class: 'banner-close', 'aria-label': t.storage.close, text: '×' });
    const banner = el('div', { class: 'banner', role: 'alert' }, el('p', { text: notice }), close);
    close.addEventListener('click', () => banner.remove());
    banners.append(banner);
  }

  // Nouvelle version du jeu : le joueur choisit le moment de recharger (la partie est
  // sauvegardée juste avant). Sinon, elle s'installe à la prochaine ouverture du jeu.
  registerServiceWorker({
    onUpdateReady(apply) {
      const button = el('button', { type: 'button', class: 'btn btn-primary banner-action', text: t.update.button });
      const close = el('button', { type: 'button', class: 'banner-close', 'aria-label': t.storage.close, text: '×' });
      const banner = el('div', { class: 'banner banner-update', role: 'status' }, el('p', { text: t.update.ready }), button, close);
      button.addEventListener('click', () => {
        button.disabled = true;
        apply();
      });
      close.addEventListener('click', () => banner.remove());
      banners.append(banner);
    },
    beforeReload() {
      tick();
      saveGame();
    },
  });

  root.replaceChildren(
    eventsLayer.golden,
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
    sounds.play('click');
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
    platinumChip.hidden = state.platinum <= 0;
    if (state.platinum > 0) setText(platinumValue, t.prestige.platinum(formatAmount(state.platinum)));
    updateDecor();
    defenseList.update(state);
    upgradesPanel.update(state);
    prestigePanel.update(state);
    contractsPanel.update(state, now());
    eventsLayer.update(state);
    achievementsView.update(state);
  }

  /** L'entreprise déménage quand elle recrute sa première défense d'un nouveau palier. */
  function updateDecor(): void {
    const next = decorFor(state);
    if (next === decor) return;
    const moved = DECOR_STEPS_ORDER.indexOf(next) > DECOR_STEPS_ORDER.indexOf(decor);
    decor = next;
    decorBox.dataset['decor'] = next;
    decorBox.replaceChildren(svgArt(art.decor[next]));
    if (moved) {
      toasts.show(t.decor.moved(t.decor.names[next]), 'success');
      levelUp(decorBox, effects);
    }
  }

  // --- Événements : canard doré et cyberattaques (suspendus quand l'onglet est caché) ---
  const announce = (notices: EventNotice[]) => {
    for (const notice of notices) {
      if (notice.type === 'goldenSpawned') {
        toasts.show(t.golden.spawned);
        sounds.play('golden');
      } else if (notice.type === 'attackSpawned') sounds.play('alert');
      else if (notice.type === 'urssafSpawned') showUrssaf();
      else if (notice.type === 'urssafEnded') toasts.show(t.urssaf.ended, 'success');
    }
  };

  /**
   * Contrôle de l'URSSOUF : le malus est sauvegardé tout de suite, pour qu'un rechargement
   * de la page ne l'efface pas, puis l'avis s'ouvre au milieu de l'écran.
   */
  function showUrssaf(): void {
    saveGame();
    sounds.play('lose');
    void urssafDialog().then(() => {
      dismissUrssaf(state);
      render();
    });
  }

  /** Le joueur lance le mini-jeu de l'attaque affichée. */
  let defending = false;
  async function defend(): Promise<void> {
    if (defending) return;
    const attack = startAttack(state);
    if (!attack) return;
    defending = true;
    render();
    await runAttackDialog({
      attack,
      moreTime: state.settings.moreTime,
      shielded: hasPerk(state, 'attackShield'),
      random: Math.random,
      onTap: () => sounds.play('tap'),
      onOutcome(outcome) {
        const gain = finishAttack(state, outcome);
        if (outcome === 'success') sounds.play('win');
        else if (outcome === 'failure') sounds.play('lose');
        unlockAchievements();
        render();
        return gain;
      },
    });
    defending = false;
    render();
  }

  /** Défenses choisies avec le bouton caché de index.html (vide s'il reste en commentaire). */
  const hiddenAutoBuy = connectHiddenAutoBuy(document);

  /** Achat automatique (avantage de prestige ou bouton caché), deux fois par seconde. */
  const runAutoBuy = () => {
    const result = autoBuy(state, hiddenAutoBuy);
    if (result.thresholds.length > 0) sounds.play('bonus');
    for (const { id, threshold } of result.thresholds) {
      toasts.show(t.defenses.thresholdToast(t.defenseInfo[id].name, formatAmount(threshold)), 'success');
      const card = defenseList.cardElement(id);
      if (card) levelUp(card, effects);
    }
  };

  /** Contrats à relancer dès leur fin, choisis avec le bouton caché de index.html. */
  const hiddenRelaunch = connectHiddenBakeryRelaunch(document);

  /**
   * Contrat terminé (y compris pendant que le jeu était fermé), puis relance automatique
   * si le bouton caché est actif. Jeu fermé, le contrat ne se relance qu'au retour.
   */
  const checkContract = () => {
    const done = completeContractsIfDone(state, now());
    const relaunched = relaunchContracts(state, hiddenRelaunch, now());
    if (done.length === 0 && relaunched.length === 0) return;
    if (done.length > 0) sounds.play('contract');
    for (const result of done) toasts.show(t.contracts.done(t.contracts.names[result.contract.id], formatAmount(result.reward)), 'success');
    unlockAchievements();
    saveGame();
  };

  /**
   * Nouveau thème : la partie est sauvegardée, puis la page se recharge pour tout
   * reconstruire avec les textes, les dessins et les sons du thème.
   */
  function reloadWithTheme(): boolean {
    tick();
    if (!saveGame()) return false;
    window.location.reload();
    return true;
  }

  function afterStateReplaced(): void {
    // Une partie importée peut venir avec un autre thème : on recharge pour l'afficher.
    if (state.settings.theme !== appliedTheme && reloadWithTheme()) return;
    morePanel.sync();
    applyEffectsSetting();
    saveGame();
    render();
  }

  // --- Fin du jeu : 10¹⁰⁰ mini-canards créés depuis toujours ---
  /**
   * Vrai pendant que la page de fin est affichée : le temps ne compte plus, rien ne se
   * produit. La partie reste sauvegardée telle quelle jusqu'au bouton « Recommencer » :
   * si le joueur ferme le jeu avant, la page de fin revient à la prochaine ouverture.
   */
  let ended = false;
  function checkEnding(): void {
    if (ended || !isUniverseComplete(state)) return;
    ended = true;
    saveGame();
    sounds.play('prestige');
    void showEndingScreen(endingSummary(state)).then(() => {
      state = restartGame(state, now());
      ended = false;
      lastTick = performance.now();
      afterStateReplaced();
      statsView.update(state);
      toasts.show(t.ending.done, 'success');
    });
  }

  // --- Boucle de jeu : la progression suit le temps réellement écoulé ---
  let lastTick = performance.now();
  /** Heure (horloge de l'appareil) de la dernière image affichée. */
  let lastFrameAt = now();
  let lastSlowUpdate = 0;
  const tick = () => {
    const current = performance.now();
    if (ended) {
      lastTick = current;
      return;
    }
    const seconds = (current - lastTick) / 1000;
    advance(state, seconds);
    announce(tickEvents(state, seconds, Math.random));
    lastTick = current;
  };
  let looping = false;
  const frame = (time: number) => {
    if (document.hidden) {
      looping = false;
      return;
    }
    // Page figée sans avoir été cachée (veille de l'appareil) : c'est une absence.
    if (now() - lastFrameAt > FROZEN_PAGE_GAP_SECONDS * 1000) {
      comeBack(lastFrameAt);
      saveGame();
    }
    lastFrameAt = now();
    tick();
    checkEnding();
    render();
    tipBanner.tick(time);
    // Succès et statistiques : deux fois par seconde suffisent.
    if (!ended && time - lastSlowUpdate >= 500) {
      lastSlowUpdate = time;
      checkContract();
      runAutoBuy();
      unlockAchievements();
      statsView.update(state);
    }
    requestAnimationFrame(frame);
  };
  const startLoop = () => {
    if (looping) return;
    looping = true;
    lastTick = performance.now();
    lastFrameAt = now();
    requestAnimationFrame(frame);
  };

  /** Fenêtre « Bon retour ! » quand une absence a rapporté des gains hors ligne. */
  const showAbsence = (report: AbsenceReport) => {
    if (report.offlineGain <= 0) return;
    const lines = [
      t.offline.away(formatDuration(report.elapsedSeconds)),
      t.offline.gain(formatAmount(report.fullRateGain + report.offlineGain)),
      hasPerk(state, 'offlineFull')
        ? t.offline.perkFullRate
        : report.fullRateSeconds > 0
          ? t.offline.fullRate(formatDuration(report.fullRateSeconds))
          : t.offline.halfRate,
    ];
    if (report.ignoredSeconds > 0) lines.push(t.offline.capped(formatDuration(offlineMaxSeconds(state))));
    unlockAchievements();
    // Après « Récupérer », tout l'affichage est remis à jour avec les gains.
    void infoDialog({ title: t.offline.title, lines, button: t.offline.collect }).then(() => {
      render();
      statsView.update(state);
    });
  };

  /**
   * Retour après une absence commencée à `leftAt` : les gains sont ajoutés, l'affichage est
   * remis à jour tout de suite, puis le résumé s'affiche. Le temps de l'absence ne compte
   * qu'une fois : la boucle de jeu repart de maintenant.
   */
  const comeBack = (leftAt: number) => {
    if (ended) {
      lastTick = performance.now();
      lastFrameAt = now();
      return;
    }
    const report = applyAbsence(state, leftAt, now(), 'hidden');
    lastTick = performance.now();
    lastFrameAt = now();
    checkContract();
    render();
    statsView.update(state);
    showAbsence(report);
  };

  // --- Onglet caché : on arrête le calcul et on note l'heure ; au retour, les règles
  // d'absence s'appliquent (100 % pendant 5 minutes, puis 50 % comme hors ligne). ---
  let hiddenAt: number | null = null;
  const onHide = () => {
    if (hiddenAt !== null) return;
    tick();
    hiddenAt = now();
    saveGame();
    sounds.suspend();
  };
  const onShow = () => {
    sounds.resume();
    if (hiddenAt !== null) {
      const leftAt = hiddenAt;
      hiddenAt = null;
      comeBack(leftAt);
    } else checkContract();
    startLoop();
    saveGame();
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? onHide() : onShow()));

  // --- Sauvegarde : toutes les 10 s, et quand la page est masquée ou fermée ---
  window.setInterval(() => {
    // Onglet caché : la sauvegarde faite au moment de le cacher garde la bonne heure de départ.
    if (!document.hidden) saveGame();
  }, AUTOSAVE_INTERVAL_MS);
  window.addEventListener('pagehide', () => {
    if (hiddenAt === null) {
      tick();
      saveGame();
    }
  });

  if (!isUniverseComplete(state)) applyBonusCode(state, window.location.search);
  checkContract();
  unlockAchievements();
  render();
  statsView.update(state);
  if (document.hidden) onHide();
  else startLoop();
  if (absenceOnLoad && !isUniverseComplete(state)) showAbsence(absenceOnLoad);
  checkEnding();
  if (calibration > 1) toasts.show(t.calibration.active(formatAmount(calibration)), 'success');
}
