import { describe, expect, it } from 'vitest';
import {
  createDdosGame,
  createPasswordGame,
  createPhishingRound,
  createRansomwareGame,
  createTrojanGame,
  hideRansomwareSequence,
  hitDdosBot,
  minigameSeconds,
  pickPassword,
  pickRansomwareSymbol,
  shuffle,
  sortTrojanItem,
  tickDdos,
  tickTrojan,
} from '../../src/core/minigames.ts';
import { ATTACK_KINDS, MINIGAMES } from '../../src/data/events.ts';
import { fr } from '../../src/i18n/fr.ts';
import { nounours } from '../../src/i18n/nounours.ts';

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

describe('cinq attaques', () => {
  it('phishing, DDoS, rançongiciel, force brute et cheval de Troie, nommées et expliquées dans les deux thèmes', () => {
    expect([...ATTACK_KINDS]).toEqual(['phishing', 'ddos', 'ransomware', 'bruteforce', 'trojan']);
    for (const texts of [fr, nounours]) {
      for (const kind of ATTACK_KINDS) {
        expect(texts.attacks.names[kind], kind).toBeTruthy();
        expect(texts.attacks.lessons[kind], kind).toBeTruthy();
      }
    }
  });
});

describe('force brute', () => {
  const strong = fr.passwordRounds.map((round) => round.strong);

  it('a assez de manches valides dans les deux thèmes', () => {
    for (const texts of [fr, nounours]) {
      expect(texts.passwordRounds.length).toBeGreaterThanOrEqual(MINIGAMES.bruteforce.rounds * 2);
      for (const round of texts.passwordRounds) {
        expect(round.passwords).toHaveLength(MINIGAMES.bruteforce.options);
        expect(round.passwords[round.strong]).toBeDefined();
        expect(round.clue).toBeTruthy();
        // Le plus solide est toujours le plus long : c'est la leçon du mini-jeu.
        const longest = Math.max(...round.passwords.map((p) => p.length));
        expect(round.passwords[round.strong]).toHaveLength(longest);
      }
    }
  });

  it('tire 3 manches différentes, chacune avec ses 3 mots de passe mélangés', () => {
    const game = createPasswordGame(strong, cycling);
    expect(game.rounds).toHaveLength(MINIGAMES.bruteforce.rounds);
    expect(new Set(game.rounds.map((r) => r.round)).size).toBe(MINIGAMES.bruteforce.rounds);
    for (const round of game.rounds) expect([...round.order].sort()).toEqual([0, 1, 2]);
  });

  it('réussite : le plus solide choisi à chaque manche', () => {
    const game = createPasswordGame(strong, cycling);
    for (let i = 0; i < MINIGAMES.bruteforce.rounds; i++) {
      expect(game.status).toBe('playing');
      expect(game.current).toBe(i);
      const round = game.rounds[i];
      expect(pickPassword(game, strong, strong[round?.round ?? 0] ?? 0)).toBe(true);
    }
    expect(game.status).toBe('success');
    expect(pickPassword(game, strong, 0)).toBe(false);
  });

  it('échec au premier mauvais choix', () => {
    const game = createPasswordGame(strong, cycling);
    const round = game.rounds[0];
    const wrong = ((strong[round?.round ?? 0] ?? 0) + 1) % MINIGAMES.bruteforce.options;
    expect(pickPassword(game, strong, wrong)).toBe(false);
    expect(game.status).toBe('failure');
    expect(game.wrongPick).toBe(wrong);
  });
});

describe('cheval de Troie', () => {
  const safe = fr.trojanItems.map((item) => item.safe);
  const answerAll = (game: ReturnType<typeof createTrojanGame>) => {
    for (let i = 0; i < game.items.length; i++) sortTrojanItem(game, safe, safe[game.items[game.current] ?? 0] ?? false);
  };

  it('a assez d’éléments de chaque sorte dans les deux thèmes', () => {
    for (const texts of [fr, nounours]) {
      const kinds = texts.trojanItems.map((item) => item.safe);
      // Assez de choix pour que deux parties ne se ressemblent pas.
      expect(kinds.length).toBeGreaterThanOrEqual(MINIGAMES.trojan.items * 2);
      expect(kinds.filter(Boolean).length).toBeGreaterThanOrEqual(MINIGAMES.trojan.minEachKind * 2);
      expect(kinds.filter((k) => !k).length).toBeGreaterThanOrEqual(MINIGAMES.trojan.minEachKind * 2);
      for (const item of texts.trojanItems) expect(item.label && item.detail && item.clue).toBeTruthy();
    }
  });

  it('tire 5 éléments différents, avec au moins 2 sûrs et 2 piégés', () => {
    for (let seed = 0; seed < 20; seed++) {
      let x = seed / 20;
      const random = () => ((x = (x + 0.618) % 1), x);
      const game = createTrojanGame(safe, false, random);
      expect(game.items).toHaveLength(MINIGAMES.trojan.items);
      expect(new Set(game.items).size).toBe(MINIGAMES.trojan.items);
      expect(game.items.filter((i) => safe[i]).length).toBeGreaterThanOrEqual(MINIGAMES.trojan.minEachKind);
      expect(game.items.filter((i) => !safe[i]).length).toBeGreaterThanOrEqual(MINIGAMES.trojan.minEachKind);
    }
  });

  it('réussite : tout trié correctement avant la fin du temps', () => {
    const game = createTrojanGame(safe, false, cycling);
    tickTrojan(game, MINIGAMES.trojan.seconds - 1);
    answerAll(game);
    expect(game.status).toBe('success');
  });

  it('échec : un piège autorisé', () => {
    const game = createTrojanGame(safe, false, cycling);
    while (safe[game.items[game.current] ?? 0]) sortTrojanItem(game, safe, true);
    const trap = game.items[game.current];
    expect(sortTrojanItem(game, safe, true)).toBe(false);
    expect(game.status).toBe('failure');
    expect(game.mistake).toBe(trap);
  });

  it('échec : un élément sûr bloqué', () => {
    const game = createTrojanGame(safe, false, cycling);
    while (!safe[game.items[game.current] ?? 0]) sortTrojanItem(game, safe, false);
    expect(sortTrojanItem(game, safe, false)).toBe(false);
    expect(game.status).toBe('failure');
  });

  it('échec quand le temps est écoulé, 30 s avec « plus de temps »', () => {
    const game = createTrojanGame(safe, false, cycling);
    tickTrojan(game, MINIGAMES.trojan.seconds);
    expect(game.status).toBe('failure');
    expect(game.mistake).toBeNull();
    const slow = createTrojanGame(safe, true, cycling);
    expect(slow.remaining).toBe(30);
    tickTrojan(slow, MINIGAMES.trojan.seconds);
    expect(slow.status).toBe('playing');
  });
});
