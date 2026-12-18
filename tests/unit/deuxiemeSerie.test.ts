/**
 * Deuxième série : défenses 13 à 16 après la Base lunaire, leurs améliorations et 10 objectifs
 * de plus, dans les deux thèmes.
 */
import { describe, expect, it } from 'vitest';
import { checkAchievements } from '../../src/core/achievements.ts';
import { isDefenseUnlocked } from '../../src/core/economy.ts';
import { createInitialState } from '../../src/core/state.ts';
import { ACHIEVEMENTS } from '../../src/data/achievements.ts';
import { DEFENSE_IDS, getDefense } from '../../src/data/defenses.ts';
import { getUpgrade } from '../../src/data/upgrades.ts';
import { fr } from '../../src/i18n/fr.ts';
import { nounours } from '../../src/i18n/nounours.ts';
import { decodeSave, encodeSave } from '../../src/save/serialize.ts';
import { DEFENSE_ICONS } from '../../src/ui/art.ts';
import { NOUNOURS_ART } from '../../src/ui/art-nounours.ts';

const SERIES_2 = ['stationMartienne', 'bouclierSolaire', 'sphereDyson', 'trouNoir'] as const;
const NEW_ACHIEVEMENTS = [
  'premiereStationMartienne',
  'premierBouclierSolaire',
  'premiereSphereDyson',
  'premierTrouNoir',
  'coffreCosmique',
  'deluge',
  'collectionneurUltime',
  'armeeDeClones',
  'accroAuxAmeliorations',
  'serialEntrepreneur',
];

describe('défenses 13 à 16', () => {
  it('arrivent après la Base lunaire : 16 défenses en tout', () => {
    expect(DEFENSE_IDS).toHaveLength(16);
    expect(DEFENSE_IDS.slice(12)).toEqual(SERIES_2);
  });

  it('gardent les mêmes écarts que la série précédente', () => {
    let before = getDefense('baseLunaire');
    for (const id of SERIES_2) {
      const def = getDefense(id);
      const priceRatio = def.basePrice / before.basePrice;
      const productionRatio = def.baseProduction / before.baseProduction;
      expect(priceRatio, id).toBeGreaterThanOrEqual(20);
      expect(priceRatio, id).toBeLessThanOrEqual(25);
      expect(productionRatio, id).toBeGreaterThanOrEqual(12);
      expect(productionRatio, id).toBeLessThanOrEqual(14);
      // Chaque défense met plus longtemps à se rembourser que la précédente.
      expect(def.basePrice / def.baseProduction, id).toBeGreaterThan(before.basePrice / before.baseProduction);
      before = def;
    }
  });

  it('la Station martienne apparaît à la moitié de son prix en gains de la partie', () => {
    const state = createInitialState(0);
    state.runEarnings = 3.99e15;
    expect(isDefenseUnlocked(state, getDefense('stationMartienne'))).toBe(false);
    state.runEarnings = 4e15;
    expect(isDefenseUnlocked(state, getDefense('stationMartienne'))).toBe(true);
  });

  it('ont leur amélioration ×1,5 à 15 exemplaires, au prix de 50 fois le prix de départ', () => {
    for (const id of SERIES_2) {
      expect(getUpgrade(`amelioration-${id}`)).toMatchObject({ kind: 'defense', defense: id, required: 15, multiplier: 1.5, price: getDefense(id).basePrice * 50 });
    }
  });

  it('ont un nom, une description, une amélioration et un dessin dans les deux thèmes', () => {
    for (const id of SERIES_2) {
      for (const strings of [fr, nounours]) {
        expect(strings.defenseInfo[id].name, id).toBeTruthy();
        expect(strings.defenseInfo[id].description, id).toBeTruthy();
        expect(strings.defenseUpgradeInfo[id].name, id).toBeTruthy();
      }
      expect(nounours.defenseInfo[id].name).not.toBe(fr.defenseInfo[id].name);
      expect(DEFENSE_ICONS[id]).toContain('<svg');
      expect(NOUNOURS_ART.defenseIcons[id]).toContain('<svg');
    }
  });
});

describe('10 nouveaux objectifs', () => {
  it('60 succès en tout, les 10 nouveaux nommés dans les deux thèmes', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(ids).toHaveLength(60);
    expect(ids.slice(50)).toEqual(NEW_ACHIEVEMENTS);
    for (const id of NEW_ACHIEVEMENTS) {
      expect(fr.achievements.names[id], id).toBeTruthy();
      expect(nounours.achievements.names[id], id).toBeTruthy();
    }
  });

  it('se débloquent aux bons seuils', () => {
    const state = createInitialState(0);
    state.owned.trouNoir = 1;
    state.stats.upgradesBought = 49;
    state.stats.prestiges = 9;
    let unlocked = checkAchievements(state).map((a) => a.id);
    expect(unlocked).toContain('premierTrouNoir');
    expect(unlocked).not.toContain('accroAuxAmeliorations');
    expect(unlocked).not.toContain('serialEntrepreneur');
    state.stats.upgradesBought = 50;
    state.stats.prestiges = 10;
    state.owned.stagiaire = 500;
    state.totalEarnings = 1e21;
    unlocked = checkAchievements(state).map((a) => a.id);
    expect(unlocked).toEqual(expect.arrayContaining(['accroAuxAmeliorations', 'serialEntrepreneur', 'armeeDeClones', 'coffreCosmique']));
  });
});

describe('sauvegarde', () => {
  it('les défenses 13 à 16 sont sauvegardées et rechargées', () => {
    const state = createInitialState(0);
    state.runEarnings = state.totalEarnings = 1e21;
    state.owned.stationMartienne = 4;
    state.owned.trouNoir = 1;
    state.achievements = ['premiereStationMartienne', 'premierTrouNoir'];
    // Une très longue partie : sinon, 10²¹ gains en une seconde seraient refusés comme impossibles.
    state.stats.playSeconds = 1_000 * 3600;
    const loaded = decodeSave(encodeSave(state, 1_000, () => 0.42), 2_000);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.owned.stationMartienne).toBe(4);
    expect(loaded.state.owned.trouNoir).toBe(1);
    expect(loaded.state.achievements).toEqual(state.achievements);
  });
});
