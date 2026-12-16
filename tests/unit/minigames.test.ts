import { describe, expect, it } from 'vitest';
import {
  createDdosGame,
  createPhishingRound,
  createRansomwareGame,
  hideRansomwareSequence,
  hitDdosBot,
  minigameSeconds,
  pickRansomwareSymbol,
  shuffle,
  tickDdos,
} from '../../src/core/minigames.ts';
import { MINIGAMES } from '../../src/data/events.ts';
import { fr } from '../../src/i18n/fr.ts';

let n = 0;
const cycling = () => ((n = (n + 0.37) % 1), n);

describe('option « plus de temps »', () => {
  it('allonge les durées de 50 %', () => {
    expect(minigameSeconds(10, false)).toBe(10);
    expect(minigameSeconds(10, true)).toBe(15);
  });
});

describe('phishing', () => {
  it('mélange les trois messages sans en perdre', () => {
    const round = createPhishingRound(6, 3, cycling);
    expect([...round.order].sort()).toEqual([0, 1, 2]);
    expect(round.scenario).toBeGreaterThanOrEqual(0);
    expect(round.scenario).toBeLessThan(6);
    expect(shuffle([1, 2, 3, 4], () => 0.999).sort()).toEqual([1, 2, 3, 4]);
  });

  it('chaque scénario a exactement une arnaque, un indice, et seulement des adresses en .example', () => {
    expect(fr.phishingScenarios.length).toBeGreaterThanOrEqual(6);
    for (const scenario of fr.phishingScenarios) {
      expect(scenario.messages).toHaveLength(3);
      expect(scenario.messages[scenario.fraud]).toBeDefined();
      expect(scenario.clue.length).toBeGreaterThan(20);
      for (const message of scenario.messages) {
        expect(message.address).toMatch(/^[a-z0-9.-]+@[a-z0-9-]+\.example$/);
        // Aucun lien ni domaine réel dans le texte.
        for (const domain of message.subject.match(/[a-z0-9-]+\.[a-z]{2,}/gi) ?? []) expect(domain).toMatch(/\.example$/);
      }
    }
  });
});

describe('DDoS', () => {
  it('réussite : 15 robots touchés avant la fin du temps', () => {
    const game = createDdosGame(false, cycling);
    expect(game.bots).toHaveLength(MINIGAMES.ddos.visible);
    expect(new Set(game.bots).size).toBe(MINIGAMES.ddos.visible);
    for (let i = 0; i < 15; i++) {
      const bot = game.bots[0];
      if (bot === undefined) throw new Error('aucun robot');
      expect(hitDdosBot(game, bot, cycling)).toBe(true);
      expect(new Set(game.bots).size).toBe(game.bots.length);
      tickDdos(game, 0.5);
    }
    expect(game.hits).toBe(15);
    expect(game.status).toBe('success');
    // La partie est finie : le temps ne la fait plus échouer.
    tickDdos(game, 60);
    expect(game.status).toBe('success');
  });

  it('toucher une case vide ne compte pas', () => {
    const game = createDdosGame(false, cycling);
    const empty = [...Array(MINIGAMES.ddos.cells).keys()].find((c) => !game.bots.includes(c));
    expect(hitDdosBot(game, empty ?? 0, cycling)).toBe(false);
    expect(game.hits).toBe(0);
  });

  it('échec quand le temps est écoulé, 15 s avec « plus de temps »', () => {
    const game = createDdosGame(false, cycling);
    tickDdos(game, 9.9);
    expect(game.status).toBe('playing');
    tickDdos(game, 0.2);
    expect(game.status).toBe('failure');
    expect(hitDdosBot(game, game.bots[0] ?? 0, cycling)).toBe(false);

    const slow = createDdosGame(true, cycling);
    tickDdos(slow, 14.9);
    expect(slow.status).toBe('playing');
  });
});

describe('rançongiciel', () => {
  it('réussite : la suite de 4 symboles reproduite dans l’ordre', () => {
    const game = createRansomwareGame(cycling);
    expect(game.sequence).toHaveLength(4);
    for (const symbol of game.sequence) expect(symbol).toBeLessThan(MINIGAMES.ransomware.symbols);
    // Pas de saisie pendant la mémorisation.
    pickRansomwareSymbol(game, game.sequence[0] ?? 0);
    expect(game.input).toHaveLength(0);
    hideRansomwareSequence(game);
    for (const symbol of game.sequence) pickRansomwareSymbol(game, symbol);
    expect(game.status).toBe('success');
  });

  it('échec au premier symbole faux', () => {
    const game = createRansomwareGame(cycling);
    hideRansomwareSequence(game);
    const first = game.sequence[0] ?? 0;
    pickRansomwareSymbol(game, (first + 1) % MINIGAMES.ransomware.symbols);
    expect(game.status).toBe('failure');
    pickRansomwareSymbol(game, first);
    expect(game.input).toHaveLength(1);
  });
});
