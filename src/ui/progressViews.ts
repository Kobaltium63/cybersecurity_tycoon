/** Succès et statistiques, affichés dans l'onglet « Plus ». */
import { hasAchievement } from '../core/achievements.ts';
import { achievementMultiplier } from '../core/economy.ts';
import { formatAmount, formatRate, formatRound } from '../core/format.ts';
import type { GameState } from '../core/state.ts';
import { ACHIEVEMENTS, type AchievementDef } from '../data/achievements.ts';
import { t } from '../i18n/index.ts';
import { CHECK_SVG, LOCK_SVG } from './art.ts';
import { el, setText, svgArt } from './dom.ts';

export function achievementName(achievement: AchievementDef): string {
  return t.achievements.names[achievement.id] ?? achievement.id;
}

export function achievementCondition(achievement: AchievementDef): string {
  const c = achievement.condition;
  const n = (value: number) => formatRound(value);
  switch (c.kind) {
    case 'stat':
      return c.stat === 'clicks'
        ? t.achievements.conditions.clicks(n(c.value))
        : c.stat === 'upgradesBought'
          ? t.achievements.conditions.upgradesBought(n(c.value))
          : c.stat === 'offlineReturns'
            ? t.achievements.conditions.offlineReturns()
            : t.achievements.conditions.exports();
    case 'totalEarnings':
      return t.achievements.conditions.totalEarnings(n(c.value));
    case 'production':
      return t.achievements.conditions.production(n(c.value));
    case 'owned':
      return t.achievements.conditions.owned(t.defenseInfo[c.defense].name);
    case 'ownedEach':
      return t.achievements.conditions.ownedEach(n(c.value));
    case 'ownedAny':
      return t.achievements.conditions.ownedAny(n(c.value));
  }
}

/** Durée lisible : 45 s, 12 min 3 s, 2 h 5 min, 3 j 4 h. */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  if (s < 60) return t.duration.seconds(s);
  if (s < 3600) return t.duration.minutes(Math.floor(s / 60), s % 60);
  if (s < 86_400) return t.duration.hours(Math.floor(s / 3600), Math.floor((s % 3600) / 60));
  return t.duration.days(Math.floor(s / 86_400), Math.floor((s % 86_400) / 3600));
}

export class AchievementsView {
  readonly element: HTMLElement;
  private readonly summary: HTMLElement;
  private readonly bonus: HTMLElement;
  private readonly items = new Map<string, { root: HTMLElement; status: HTMLElement }>();
  private lastCount = -1;

  constructor() {
    this.summary = el('p', { class: 'num achievements-count' });
    this.bonus = el('p', { class: 'hint num' });
    const list = el('ul', { class: 'achievement-list', role: 'list' });
    for (const achievement of ACHIEVEMENTS) {
      const status = el('span', { class: 'visually-hidden' });
      const root = el(
        'li',
        { class: 'achievement', 'data-achievement': achievement.id },
        el('span', { class: 'achievement-mark' }, svgArt(CHECK_SVG), svgArt(LOCK_SVG)),
        el('span', { class: 'achievement-text' }, el('span', { class: 'achievement-name', text: achievementName(achievement) }), el('span', { class: 'achievement-condition', text: achievementCondition(achievement) })),
        status,
      );
      this.items.set(achievement.id, { root, status });
      list.append(root);
    }
    const titleId = 'achievements-title';
    this.element = el('section', { class: 'more-section', 'aria-labelledby': titleId }, el('h3', { id: titleId, class: 'more-title', text: t.achievements.title }), this.summary, this.bonus, list);
  }

  update(state: GameState): void {
    if (state.achievements.length === this.lastCount) return;
    this.lastCount = state.achievements.length;
    setText(this.summary, t.achievements.count(formatAmount(state.achievements.length), formatAmount(ACHIEVEMENTS.length)));
    setText(this.bonus, t.achievements.bonus(formatAmount(Math.round((achievementMultiplier(state) - 1) * 100))));
    for (const achievement of ACHIEVEMENTS) {
      const item = this.items.get(achievement.id);
      if (!item) continue;
      const done = hasAchievement(state, achievement.id);
      item.root.dataset['state'] = done ? 'unlocked' : 'locked';
      setText(item.status, done ? t.achievements.unlocked : t.achievements.locked);
    }
  }
}

export class StatsView {
  readonly element: HTMLElement;
  private readonly values = new Map<string, HTMLElement>();

  constructor() {
    const list = el('dl', { class: 'stats-list' });
    const rows: [string, string][] = [
      ['playTime', t.stats.playTime],
      ['clicks', t.stats.clicks],
      ['clickEarnings', t.stats.clickEarnings],
      ['runEarnings', t.stats.runEarnings],
      ['totalEarnings', t.stats.totalEarnings],
      ['offlineEarnings', t.stats.offlineEarnings],
      ['bestProduction', t.stats.bestProduction],
      ['defensesBought', t.stats.defensesBought],
      ['upgradesBought', t.stats.upgradesBought],
      ['goldenDucks', t.stats.goldenDucks],
      ['attacksWon', t.stats.attacksWon],
      ['attacksLost', t.stats.attacksLost],
      ['contractsCompleted', t.stats.contractsCompleted],
      ['prestiges', t.stats.prestiges],
      ['achievements', t.stats.achievements],
      ['startedOn', t.stats.startedOn],
    ];
    for (const [key, label] of rows) {
      const value = el('dd', { class: 'num' });
      this.values.set(key, value);
      list.append(el('div', { class: 'stats-row' }, el('dt', { text: label }), value));
    }
    const titleId = 'stats-title';
    this.element = el('section', { class: 'more-section', 'aria-labelledby': titleId }, el('h3', { id: titleId, class: 'more-title', text: t.stats.title }), list);
  }

  update(state: GameState): void {
    const set = (key: string, text: string) => {
      const node = this.values.get(key);
      if (node) setText(node, text);
    };
    const s = state.stats;
    set('playTime', formatDuration(s.playSeconds));
    set('clicks', formatAmount(s.clicks));
    set('clickEarnings', formatAmount(s.clickEarnings));
    set('runEarnings', formatAmount(state.runEarnings));
    set('totalEarnings', formatAmount(state.totalEarnings));
    set('offlineEarnings', formatAmount(s.offlineEarnings));
    set('bestProduction', t.stats.perSecond(formatRate(s.bestProduction)));
    set('defensesBought', formatAmount(s.defensesBought));
    set('upgradesBought', formatAmount(s.upgradesBought));
    set('goldenDucks', formatAmount(s.goldenDucks));
    set('attacksWon', formatAmount(s.attacksWon));
    set('attacksLost', formatAmount(s.attacksLost));
    set('contractsCompleted', formatAmount(s.contractsCompleted));
    set('prestiges', formatAmount(s.prestiges));
    set('achievements', t.achievements.count(formatAmount(state.achievements.length), formatAmount(ACHIEVEMENTS.length)));
    set('startedOn', new Date(s.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }));
  }
}
