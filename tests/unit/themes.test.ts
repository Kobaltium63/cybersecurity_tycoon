import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../../src/data/achievements.ts';
import { MINIGAMES } from '../../src/data/events.ts';
import { fr } from '../../src/i18n/fr.ts';
import { nounours } from '../../src/i18n/nounours.ts';

/** Tous les textes d'un thème, avec leur chemin (les fonctions sont appelées avec des exemples). */
function allTexts(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') {
    const out = (value as (...args: unknown[]) => unknown)('1', '2', '3');
    return allTexts(out, path);
  }
  if (Array.isArray(value)) return value.flatMap((item, i) => allTexts(item, `${path}[${i}]`));
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([key, item]) => allTexts(item, path ? `${path}.${key}` : key));
  }
  return [];
}

describe('thème « Pipeau Tycoon »', () => {
  const texts = allTexts(nounours);

  it('ne parle jamais de canards ni de défenses (sauf pour présenter le thème d’origine)', () => {
    const leaks = texts.filter(([path, text]) => !path.startsWith('more.themes') && /canard|défense|cybers/i.test(text));
    expect(leaks).toEqual([]);
  });

  it('a la même forme que le thème d’origine', () => {
    const paths = (texts: [string, string][]) => texts.map(([path]) => path.replace(/\[\d+\]/g, '[]'));
    expect(new Set(paths(texts))).toEqual(new Set(paths(allTexts(fr))));
  });

  it('nomme chaque succès', () => {
    for (const achievement of ACHIEVEMENTS) expect(nounours.achievements.names[achievement.id], achievement.id).toBeTruthy();
  });

  it('a au moins 40 flash infos et autant de symboles que le mini-jeu', () => {
    expect(nounours.tips.list.length).toBeGreaterThanOrEqual(40);
    expect(nounours.attacks.ransomware.symbols).toHaveLength(MINIGAMES.ransomware.symbols);
  });

  it('a des messages de pipeau valides, avec des adresses inventées en .example', () => {
    expect(nounours.phishingScenarios.length).toBeGreaterThanOrEqual(3);
    for (const scenario of nounours.phishingScenarios) {
      expect(scenario.messages).toHaveLength(3);
      expect(scenario.messages[scenario.fraud]).toBeDefined();
      for (const message of scenario.messages) expect(message.address).toMatch(/@[a-z0-9.-]+\.example$/);
    }
  });

  it('garde un ton léger : pas d’insultes sur les mères, d’armes ni de suicide', () => {
    const forbidden = /ta m[eè]re|vos m[eè]res|sa m[eè]re|suicid|mourir|pistolet|fusil|\bpute\b|salope|niqu|encul|bite|chatte/i;
    expect(texts.filter(([, text]) => forbidden.test(text))).toEqual([]);
  });
});
