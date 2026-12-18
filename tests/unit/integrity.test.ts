import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FULL_SIMULATION, runCampaign } from '../../scripts/simulation.ts';
import { findImpossibleValues, spentThisRun } from '../../src/core/integrity.ts';
import { sellCompany } from '../../src/core/prestige.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { decodeSave } from '../../src/save/serialize.ts';

const T0 = 1_800_000_000_000;
const HOUR = 3600;

/** Une partie honnête d'une heure : 30 Stagiaires et 20 Antivirus achetés avec ce qu'elle a gagné. */
function honestState(): GameState {
  const state = createInitialState(T0);
  state.owned.stagiaire = 30;
  state.owned.antivirus = 20;
  state.upgrades = ['amelioration-stagiaire'];
  state.runEarnings = spentThisRun(state) + 5_000;
  state.totalEarnings = state.runEarnings;
  state.money = 5_000;
  state.stats.playSeconds = HOUR;
  state.stats.bestProduction = 20;
  state.stats.clickEarnings = 1_000;
  return state;
}

const savedAt = T0 + HOUR * 1000;

/** Délai d'un test qui rejoue toute la simulation. */
const SIMULATION_TEST_TIMEOUT_MS = 60_000;

describe('valeurs impossibles', () => {
  it('une partie honnête passe', () => {
    expect(findImpossibleValues(honestState(), savedAt)).toEqual([]);
  });

  it('une partie toute neuve passe', () => {
    expect(findImpossibleValues(createInitialState(T0), T0)).toEqual([]);
  });

  it.each<[string, (s: GameState) => void, string]>([
    ['plus de gains dans la partie que depuis toujours', (s) => (s.runEarnings = s.totalEarnings * 2), 'gains_partie'],
    ['plus de mini-canards que les gains moins les achats', (s) => (s.money += 1e6), 'depenses'],
    ['des défenses jamais payées', (s) => (s.owned.pareFeu = 40), 'depenses'],
    ['des canards de platine sans les gains qui vont avec', (s) => { s.platinum = 10; s.stats.prestiges = 1; }, 'platine'],
    ['des canards de platine sans aucune revente', (s) => { s.totalEarnings = 1e10; s.platinum = 5; }, 'reventes'],
    ['une amélioration de défense sans les 15 exemplaires', (s) => s.upgrades.push('amelioration-pareFeu'), 'amelioration'],
    ['les Stagiaires en CDI sans les 500 Stagiaires', (s) => s.upgrades.push('stagiaires-cdi'), 'amelioration'],
    ['les Stagiaires associés sans les 1 000 Stagiaires', (s) => s.upgrades.push('stagiaires-associes'), 'amelioration'],
    ['un niveau de clic sans le précédent', (s) => s.upgrades.push('clic2'), 'amelioration'],
    ['un contrat pas encore débloqué', (s) => s.contracts.push({ id: 'banque', startedAt: T0 }), 'contrat'],
    ['deux contrats sans l’avantage', (s) => s.contracts.push({ id: 'boulangerie', startedAt: T0 }, { id: 'dentiste', startedAt: T0 }), 'contrat'],
    ['plus de gains au clic que de gains en tout', (s) => (s.stats.clickEarnings = s.totalEarnings * 3), 'statistiques'],
    ['des gains plus élevés que ce que la production permet', (s) => { s.runEarnings += 1e15; s.totalEarnings += 1e15; }, 'rythme'],
  ])('repère %s', (_label, cheat, problem) => {
    const state = honestState();
    cheat(state);
    expect(findImpossibleValues(state, savedAt)).toContain(problem);
  });

  it('les parties de la simulation (joueur parfait, tous les bonus) passent toutes', () => {
    const campaign = runCampaign(FULL_SIMULATION);
    const first = campaign.first;
    expect(findImpossibleValues(first.state, first.duration * 1000)).toEqual([]);
    const sold = structuredClone(first.state);
    sellCompany(sold);
    expect(findImpossibleValues(sold, first.duration * 1000)).toEqual([]);
    const second = campaign.second;
    expect(findImpossibleValues(second.state, second.duration * 1000)).toEqual([]);
    // Deux parties entières simulées : de 3 à plus de 5 s sur les machines de GitHub, d'où un
    // délai plus large que les 5 s par défaut.
  }, SIMULATION_TEST_TIMEOUT_MS);

  it('une partie de l’étape 6 qui a payé ses Pare-feu à l’ancien prix (1 500) passe', () => {
    const state = createInitialState(T0);
    state.owned.pareFeu = 20;
    // Exactement ce que coûtaient 20 Pare-feu avant l'étape 7 : moins qu'au nouveau prix.
    state.runEarnings = 1_500 * (1.15 ** 20 - 1) / 0.15;
    state.totalEarnings = state.runEarnings;
    state.stats.playSeconds = HOUR;
    expect(findImpossibleValues(state, T0 + HOUR * 1000)).toEqual([]);
    // Un exemplaire de plus que ce que l'ancien prix permettait reste refusé.
    state.owned.pareFeu = 21;
    expect(findImpossibleValues(state, T0 + HOUR * 1000)).toContain('depenses');
  });

  it('les sauvegardes des étapes 1 et 3 passent', () => {
    for (const name of ['save-v1-etape1.json', 'save-v3-etape3.json']) {
      const json = readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf-8');
      expect(decodeSave(json, 0).ok, name).toBe(true);
    }
  });
});
