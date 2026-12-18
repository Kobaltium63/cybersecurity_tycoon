/**
 * Code « bonus » de l'adresse (?code=CANARDS-GRATUITS) : en réalité, il fait venir un
 * contrôle de l'URSSOUF quelques secondes après le chargement.
 */
import { describe, expect, it } from 'vitest';
import { productionPerSecond } from '../../src/core/economy.ts';
import { exceptionalPayment, tickEvents, type EventNotice } from '../../src/core/events.ts';
import { createInitialState, type GameState } from '../../src/core/state.ts';
import { URSSAF } from '../../src/data/events.ts';
import { encodeSave, decodeSave } from '../../src/save/serialize.ts';
import { applyBonusCode, bonusCodeFromAddress } from '../../src/ui/bonusCodes.ts';
import { TEN_ANTIVIRUS } from './production.ts';

const T0 = 1_800_000_000_000;
/** Hasard fixe : le canard doré et le prochain contrôle normal tombent loin. */
const late = () => 0.99;

function antivirusOnly(): GameState {
  const state = createInitialState(T0);
  state.owned.antivirus = 10;
  state.runEarnings = state.totalEarnings = 10_000;
  return state;
}

function tick(state: GameState, seconds: number): EventNotice['type'][] {
  const seen: EventNotice['type'][] = [];
  for (let t = 0; t < seconds; t += 0.5) seen.push(...tickEvents(state, 0.5, late).map((notice) => notice.type));
  return seen;
}

describe('lecture du code dans l’adresse', () => {
  it('reconnaît le code, en majuscules ou en minuscules, avec d’autres paramètres', () => {
    expect(bonusCodeFromAddress('?code=CANARDS-GRATUITS')).toBe('CANARDS-GRATUITS');
    expect(bonusCodeFromAddress('?code=canards-gratuits')).toBe('CANARDS-GRATUITS');
    expect(bonusCodeFromAddress('?relance-boulangerie&code=Canards-Gratuits')).toBe('CANARDS-GRATUITS');
  });

  it('sans code, ou avec un code inconnu, rien ne change', () => {
    for (const search of ['', '?code', '?code=', '?code=CANARDS', '?canards', '?CANARDS-GRATUITS']) {
      expect(bonusCodeFromAddress(search)).toBeNull();
      const state = antivirusOnly();
      expect(applyBonusCode(state, search)).toBe(false);
      expect(tick(state, 60)).not.toContain('urssafSpawned');
    }
  });
});

describe('effet du code', () => {
  it('un contrôle de l’URSSOUF arrive après quelques secondes, même sans Pare-feu', () => {
    const state = antivirusOnly();
    const before = productionPerSecond(state);
    expect(before).toBeCloseTo(TEN_ANTIVIRUS);
    expect(applyBonusCode(state, '?code=CANARDS-GRATUITS')).toBe(true);
    expect(tick(state, URSSAF.requestDelaySeconds - 1)).not.toContain('urssafSpawned');
    expect(tick(state, 2)).toContain('urssafSpawned');
    expect(state.events.active?.kind).toBe('urssaf');
    expect(state.urssaf.penaltyLeft).toBeGreaterThan(URSSAF.penaltySeconds - 2);
    expect(productionPerSecond(state)).toBeCloseTo(before * URSSAF.productionMultiplier);
  });

  it('un seul contrôle par chargement', () => {
    const state = antivirusOnly();
    exceptionalPayment(state);
    expect(tick(state, URSSAF.requestDelaySeconds + 1).filter((type) => type === 'urssafSpawned')).toHaveLength(1);
    state.events.active = null;
    // Le malus s'use, puis plus aucun contrôle sans Pare-feu.
    const after = tick(state, URSSAF.penaltySeconds + 60);
    expect(after).toContain('urssafEnded');
    expect(after).not.toContain('urssafSpawned');
  });

  it('attend la fin d’un autre événement', () => {
    const state = antivirusOnly();
    state.events.active = { kind: 'golden', endsAt: 20 };
    exceptionalPayment(state);
    expect(tick(state, 10)).not.toContain('urssafSpawned');
    expect(state.events.active?.kind).toBe('golden');
    expect(tick(state, 20)).toContain('urssafSpawned');
  });

  it('le malus est sauvegardé comme celui d’un contrôle normal, pas la demande', () => {
    const state = antivirusOnly();
    exceptionalPayment(state);
    const pending = decodeSave(encodeSave(state, T0), T0);
    expect(pending.ok && pending.state.events.urssafAt).toBe(-1);
    tick(state, URSSAF.requestDelaySeconds + 1);
    const loaded = decodeSave(encodeSave(state, T0), T0);
    expect(loaded.ok && loaded.state.urssaf.penaltyLeft).toBeGreaterThan(URSSAF.penaltySeconds - 10);
  });
});
