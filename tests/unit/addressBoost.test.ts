import { describe, expect, it } from 'vitest';
import { contractPrice } from '../../src/core/contracts.ts';
import { baseProductionPerSecond, clickValue, productionPerSecond } from '../../src/core/economy.ts';
import { advance } from '../../src/core/game.ts';
import { findImpossibleValues } from '../../src/core/integrity.ts';
import { platinumForEarnings, prestigePreview, sellCompany } from '../../src/core/prestige.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { ADDRESS_BOOST_MULTIPLIER } from '../../src/data/balance.ts';
import { getContract } from '../../src/data/contracts.ts';
import { decodeSave, encodeSave, toSaveData } from '../../src/save/serialize.ts';
import { boostFromAddress } from '../../src/ui/addressBoost.ts';
import { TEN_ANTIVIRUS } from './production.ts';

const B = ADDRESS_BOOST_MULTIPLIER;

function withAntivirus(boost: number): GameState {
  const state = createInitialState(0);
  state.owned.antivirus = 10;
  state.addressBoost = boost;
  return state;
}

describe('patch « canards » : demandé dans l’adresse', () => {
  it('sans le paramètre, aucun bonus', () => {
    expect(boostFromAddress('')).toBe(1);
    expect(boostFromAddress('?relance-boulangerie')).toBe(1);
    expect(boostFromAddress('?achat-auto=canards')).toBe(1);
  });

  it('avec ?canards, seul ou avec d’autres paramètres : ×10', () => {
    expect(ADDRESS_BOOST_MULTIPLIER).toBe(10);
    expect(boostFromAddress('?canards')).toBe(B);
    expect(boostFromAddress('?canards=1')).toBe(B);
    expect(boostFromAddress('?relance-boulangerie&canards')).toBe(B);
    expect(boostFromAddress('?canard')).toBe(B);
  });
});

describe('patch « canards » : effet sur la production', () => {
  it('multiplie la production totale et celle sans bonus temporaires', () => {
    const normal = withAntivirus(1);
    const boosted = withAntivirus(B);
    expect(productionPerSecond(normal)).toBeCloseTo(TEN_ANTIVIRUS);
    expect(productionPerSecond(boosted)).toBeCloseTo(B * TEN_ANTIVIRUS);
    expect(baseProductionPerSecond(boosted)).toBeCloseTo(B * baseProductionPerSecond(normal));
  });

  it('se cumule avec le canard doré', () => {
    const boosted = withAntivirus(B);
    boosted.events.effects.push({ kind: 'golden', endsAt: 1e9, productionMultiplier: 5, clickMultiplier: 5 });
    expect(productionPerSecond(boosted)).toBeCloseTo(5 * B * TEN_ANTIVIRUS);
  });

  it('les gains du temps qui passe suivent, la partie fixe du clic ne change pas', () => {
    const normal = withAntivirus(1);
    const boosted = withAntivirus(B);
    expect(advance(boosted, 60)).toBeCloseTo(B * advance(normal, 60));
    const empty = createInitialState(0);
    empty.addressBoost = B;
    expect(clickValue(empty)).toBe(1);
  });

  it('les contrats suivent la production multipliée (prix et récompense)', () => {
    const bakery = getContract('boulangerie');
    const normal = withAntivirus(1);
    const boosted = withAntivirus(B);
    normal.owned.antivirus = boosted.owned.antivirus = 100;
    expect(contractPrice(boosted, bakery)).toBeCloseTo(B * contractPrice(normal, bakery));
  });

  it('n’est jamais sauvegardé : la partie rechargée repart sans bonus', () => {
    const boosted = withAntivirus(B);
    // Des gains qui couvrent les 10 Antivirus, pour une partie plausible.
    boosted.runEarnings = boosted.totalEarnings = 10_000;
    expect(toSaveData(boosted, 1_700_000_000_000)).not.toHaveProperty('addressBoost');
    const loaded = decodeSave(encodeSave(boosted, 1_700_000_000_000), 1_700_000_000_000);
    expect(loaded.ok && loaded.state.addressBoost).toBe(1);
  });
});

describe('patch « canards » : canards de platine', () => {
  /** Une partie à 4 milliards de gains cumulés : 20 canards de platine sans le patch. */
  function rich(boost: number, platinum = 0): GameState {
    const state = createInitialState(0);
    state.runEarnings = state.totalEarnings = 4e9;
    state.platinum = platinum;
    state.stats.prestiges = platinum > 0 ? 1 : 0;
    state.addressBoost = boost;
    return state;
  }

  it('la revente rapporte ×10 canards de platine', () => {
    expect(platinumForEarnings(4e9)).toBe(20);
    expect(prestigePreview(rich(1)).gain).toBe(20);
    expect(prestigePreview(rich(B)).gain).toBe(20 * B);
    const state = rich(B);
    expect(sellCompany(state)).toBe(20 * B);
    expect(state.platinum).toBe(20 * B);
  });

  it('compte ceux déjà possédés : on reçoit seulement la différence', () => {
    expect(prestigePreview(rich(B, 50)).gain).toBe(20 * B - 50);
    // Sans le patch, 200 canards de platine dépassent déjà les 20 du calcul normal.
    expect(prestigePreview(rich(1, 20 * B)).gain).toBe(0);
  });

  it('une partie revendue avec le patch se recharge sans être refusée', () => {
    const state = rich(B);
    sellCompany(state);
    state.addressBoost = 1;
    expect(findImpossibleValues(state, 1_700_000_000_000)).not.toContain('platine');
    const loaded = decodeSave(encodeSave(state, 1_700_000_000_000), 1_700_000_000_000);
    expect(loaded.ok && loaded.state.platinum).toBe(20 * B);
  });

  it('au-delà de ×10, les canards de platine restent impossibles', () => {
    const state = rich(1, 20 * B + 1);
    expect(findImpossibleValues(state, 1_700_000_000_000)).toContain('platine');
  });
});
