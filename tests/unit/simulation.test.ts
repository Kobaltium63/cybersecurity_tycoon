import { describe, expect, it } from 'vitest';
import { FULL_SIMULATION, compareWithTargets, runCampaign, runLongPlay } from '../../scripts/simulation.ts';
import { PRESTIGE_WINDOW, PRODUCTION_CEILINGS } from '../../src/data/simulation.ts';

describe('simulation d’équilibrage, avec tous les bonus', () => {
  const campaign = runCampaign(FULL_SIMULATION);

  it('retrouve le rythme visé à 15 % près', () => {
    for (const row of compareWithTargets(campaign.first)) {
      expect(row.actual, `${row.id} jamais atteint`).toBeDefined();
      expect(Math.abs(row.gap ?? Infinity), `${row.id} : écart ${row.gap}`).toBeLessThanOrEqual(0.15);
    }
  });

  it('premier prestige entre 1 h 30 et 2 h 30', () => {
    const prestige = campaign.first.milestones.prestige ?? Infinity;
    expect(prestige).toBeGreaterThanOrEqual(PRESTIGE_WINDOW[0]);
    expect(prestige).toBeLessThanOrEqual(PRESTIGE_WINDOW[1]);
  });

  it('la partie suivante est plus courte', () => {
    expect(campaign.platinum).toBeGreaterThanOrEqual(10);
    for (const id of ['pareFeu', 'honeypot', 'datacenter'] as const) {
      expect(campaign.second.milestones[id] ?? Infinity).toBeLessThan(campaign.first.milestones[id] ?? 0);
    }
  });

  it('la production reste sous les plafonds après 1 h, 3 h et 6 h de jeu (étape 7)', () => {
    const long = runLongPlay(PRODUCTION_CEILINGS.map(([time]) => time));
    expect(long.checkpoints).toHaveLength(PRODUCTION_CEILINGS.length);
    PRODUCTION_CEILINGS.forEach(([, ceiling], i) => expect(long.checkpoints[i]?.best).toBeLessThanOrEqual(ceiling));
    // Le joueur revend bien plusieurs fois : la longue session teste aussi les parties suivantes.
    expect(long.prestigeTimes.length).toBeGreaterThanOrEqual(2);
    // Six heures de jeu simulées : plusieurs secondes de calcul, d'où un délai plus large
    // que les 5 s par défaut.
  }, 60_000);
});
