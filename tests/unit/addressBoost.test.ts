import { describe, expect, it } from 'vitest';
import { contractPrice } from '../../src/core/contracts.ts';
import { baseProductionPerSecond, clickValue, productionPerSecond } from '../../src/core/economy.ts';
import { advance } from '../../src/core/game.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { ADDRESS_BOOST_MULTIPLIER } from '../../src/data/balance.ts';
import { getContract } from '../../src/data/contracts.ts';
import { decodeSave, encodeSave, toSaveData } from '../../src/save/serialize.ts';
import { boostFromAddress } from '../../src/ui/addressBoost.ts';
import { TEN_ANTIVIRUS } from './production.ts';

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

  it('avec ?canards, seul ou avec d’autres paramètres : production ×2', () => {
    expect(ADDRESS_BOOST_MULTIPLIER).toBe(2);
    expect(boostFromAddress('?canards')).toBe(2);
    expect(boostFromAddress('?canards=1')).toBe(2);
    expect(boostFromAddress('?relance-boulangerie&canards')).toBe(2);
    expect(boostFromAddress('?canard')).toBe(2);
  });
});

describe('patch « canards » : effet sur la production', () => {
  it('double la production totale et celle sans bonus temporaires', () => {
    const normal = withAntivirus(1);
    const boosted = withAntivirus(2);
    expect(productionPerSecond(normal)).toBeCloseTo(TEN_ANTIVIRUS);
    expect(productionPerSecond(boosted)).toBeCloseTo(2 * TEN_ANTIVIRUS);
    expect(baseProductionPerSecond(boosted)).toBeCloseTo(2 * baseProductionPerSecond(normal));
  });

  it('se cumule avec le canard doré', () => {
    const boosted = withAntivirus(2);
    boosted.events.effects.push({ kind: 'golden', endsAt: 1e9, productionMultiplier: 5, clickMultiplier: 5 });
    expect(productionPerSecond(boosted)).toBeCloseTo(10 * TEN_ANTIVIRUS);
  });

  it('les gains du temps qui passe doublent, la partie fixe du clic ne change pas', () => {
    const normal = withAntivirus(1);
    const boosted = withAntivirus(2);
    expect(advance(boosted, 60)).toBeCloseTo(2 * advance(normal, 60));
    const empty = createInitialState(0);
    empty.addressBoost = 2;
    expect(clickValue(empty)).toBe(1);
  });

  it('les contrats suivent la production doublée (prix et récompense)', () => {
    const bakery = getContract('boulangerie');
    const normal = withAntivirus(1);
    const boosted = withAntivirus(2);
    normal.owned.antivirus = boosted.owned.antivirus = 100;
    expect(contractPrice(boosted, bakery)).toBeCloseTo(2 * contractPrice(normal, bakery));
  });

  it('n’est jamais sauvegardé : la partie rechargée repart sans bonus', () => {
    const boosted = withAntivirus(2);
    // Des gains qui couvrent les 10 Antivirus, pour une partie plausible.
    boosted.runEarnings = boosted.totalEarnings = 10_000;
    expect(toSaveData(boosted, 1_700_000_000_000)).not.toHaveProperty('addressBoost');
    const loaded = decodeSave(encodeSave(boosted, 1_700_000_000_000), 1_700_000_000_000);
    expect(loaded.ok && loaded.state.addressBoost).toBe(1);
  });
});
