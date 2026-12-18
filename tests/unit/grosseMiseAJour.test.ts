/**
 * Grosse mise à jour : 4 défenses de fin de partie, leurs améliorations et 20 succès de plus,
 * dans les deux thèmes.
 */
import { describe, expect, it } from 'vitest';
import { checkAchievements } from '../../src/core/achievements.ts';
import { achievementMultiplier, isDefenseUnlocked } from '../../src/core/economy.ts';
import { createInitialState } from '../../src/core/state.ts';
import { ACHIEVEMENTS } from '../../src/data/achievements.ts';
import { DEFENSES, DEFENSE_IDS, getDefense } from '../../src/data/defenses.ts';
import { getUpgrade } from '../../src/data/upgrades.ts';
import { fr } from '../../src/i18n/fr.ts';
import { nounours } from '../../src/i18n/nounours.ts';
import { protect } from '../../src/save/protection.ts';
import { decodeSave, encodeSave, toSaveData } from '../../src/save/serialize.ts';
import { DEFENSE_ICONS } from '../../src/ui/art.ts';
import { NOUNOURS_ART } from '../../src/ui/art-nounours.ts';

const NEW_DEFENSES = ['satellite', 'quantique', 'alliance', 'baseLunaire'] as const;

describe('les 4 nouvelles défenses', () => {
  it('arrivent après le Datacenter, de plus en plus chères et productives', () => {
    expect(DEFENSE_IDS).toHaveLength(12);
    expect(DEFENSE_IDS.slice(8)).toEqual(NEW_DEFENSES);
    for (let i = 1; i < DEFENSES.length; i++) {
      const before = DEFENSES[i - 1]!;
      const def = DEFENSES[i]!;
      expect(def.basePrice, def.id).toBeGreaterThan(before.basePrice);
      expect(def.baseProduction, def.id).toBeGreaterThan(before.baseProduction);
    }
  });

  it('rentabilisent un exemplaire de plus en plus lentement, comme les 8 premières', () => {
    const payback = (id: (typeof DEFENSE_IDS)[number]) => getDefense(id).basePrice / getDefense(id).baseProduction;
    for (const [before, after] of [['datacenter', 'satellite'], ['satellite', 'quantique'], ['quantique', 'alliance'], ['alliance', 'baseLunaire']] as const) {
      expect(payback(after), after).toBeGreaterThan(payback(before));
    }
  });

  it('apparaissent quand les gains de la partie atteignent la moitié de leur prix', () => {
    const state = createInitialState(0);
    state.runEarnings = 17_999_999_999;
    expect(isDefenseUnlocked(state, getDefense('satellite'))).toBe(false);
    state.runEarnings = 18_000_000_000;
    expect(isDefenseUnlocked(state, getDefense('satellite'))).toBe(true);
  });

  it('ont chacune une amélioration ×1,5 à 50 fois leur prix de départ', () => {
    for (const id of NEW_DEFENSES) {
      const upgrade = getUpgrade(`amelioration-${id}`);
      expect(upgrade).toMatchObject({ kind: 'defense', defense: id, required: 15, multiplier: 1.5 });
      expect(upgrade.price).toBe(getDefense(id).basePrice * 50);
    }
  });

  it('ont un nom, une description, une amélioration et un dessin dans les deux thèmes', () => {
    for (const id of NEW_DEFENSES) {
      for (const strings of [fr, nounours]) {
        expect(strings.defenseInfo[id].name, id).toBeTruthy();
        expect(strings.defenseInfo[id].description, id).toBeTruthy();
        expect(strings.defenseUpgradeInfo[id].name, id).toBeTruthy();
      }
      expect(nounours.defenseInfo[id].name).not.toBe(fr.defenseInfo[id].name);
      expect(DEFENSE_ICONS[id]).toContain('<svg');
      expect(NOUNOURS_ART.defenseIcons[id]).toContain('<svg');
      expect(NOUNOURS_ART.defenseIcons[id]).not.toBe(DEFENSE_ICONS[id]);
    }
  });
});

describe('les 20 nouveaux succès', () => {
  it('ont une condition lisible dans les deux thèmes', () => {
    for (const achievement of ACHIEVEMENTS) {
      const c = achievement.condition;
      for (const strings of [fr, nounours]) {
        const conditions = strings.achievements.conditions;
        const text =
          c.kind === 'stat'
            ? conditions[c.stat]('2')
            : c.kind === 'owned'
              ? conditions.owned(strings.defenseInfo[c.defense].name)
              : conditions[c.kind]('2');
        expect(text, achievement.id).toBeTruthy();
      }
    }
  });

  it('se débloquent avec les événements, les contrats et les reventes', () => {
    const state = createInitialState(0);
    state.stats.goldenDucks = 1;
    state.stats.attacksWon = 1;
    state.stats.attacksLost = 1;
    state.stats.contractsCompleted = 1;
    state.stats.prestiges = 1;
    const unlocked = checkAchievements(state).map((a) => a.id);
    expect(unlocked).toEqual(expect.arrayContaining(['coinCoinDore', 'premiereVictoire', 'leconRetenue', 'premierClient', 'affaireConclue']));
    expect(unlocked).not.toContain('chasseurDOr');
    state.stats.goldenDucks = 50;
    state.stats.attacksWon = 50;
    state.stats.contractsCompleted = 25;
    expect(checkAchievements(state).map((a) => a.id)).toEqual(['chasseurDOr', 'forteresse', 'carnetDAdresses']);
  });

  it('comptent les canards de platine possédés et les nouvelles défenses', () => {
    const state = createInitialState(0);
    state.platinum = 99;
    state.owned.satellite = 1;
    const first = checkAchievements(state).map((a) => a.id);
    expect(first).toContain('premierSatellite');
    expect(first).not.toContain('collectionPlatine');
    state.platinum = 100;
    expect(checkAchievements(state).map((a) => a.id)).toEqual(['collectionPlatine']);
  });

  it('donnent +1 % de production chacun, comme les autres', () => {
    const state = createInitialState(0);
    state.achievements = ACHIEVEMENTS.map((a) => a.id);
    expect(achievementMultiplier(state)).toBeCloseTo(1.5);
  });
});

describe('sauvegardes', () => {
  it('une partie d’avant la mise à jour se charge sans perte, nouvelles défenses à zéro', () => {
    const state = createInitialState(0);
    state.runEarnings = state.totalEarnings = 1_000;
    state.money = 500;
    state.owned.stagiaire = 5;
    state.achievements = ['premierStagiaire'];
    const data = toSaveData(state, 1_000);
    const owned: Record<string, number> = { ...data.owned };
    for (const id of NEW_DEFENSES) delete owned[id];
    const loaded = decodeSave(protect(JSON.stringify({ ...data, owned }), () => 0.42), 2_000);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.owned).toEqual(state.owned);
    for (const id of NEW_DEFENSES) expect(loaded.state.owned[id]).toBe(0);
    expect(loaded.state.achievements).toEqual(['premierStagiaire']);
    expect(loaded.state.money).toBe(500);
  });

  it('les nouvelles défenses et les nouveaux succès sont sauvegardés', () => {
    const state = createInitialState(0);
    state.runEarnings = state.totalEarnings = 1e15;
    state.owned.satellite = 3;
    state.owned.baseLunaire = 1;
    state.achievements = ['premierSatellite', 'premiereBaseLunaire', 'collectionPlatine'];
    state.platinum = 100;
    state.stats.prestiges = 1;
    const loaded = decodeSave(encodeSave(state, 1_000, () => 0.42), 2_000);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.owned.satellite).toBe(3);
    expect(loaded.state.owned.baseLunaire).toBe(1);
    expect(loaded.state.achievements).toEqual(state.achievements);
  });
});
