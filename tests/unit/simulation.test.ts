import { describe, expect, it } from 'vitest';
import { FULL_SIMULATION, compareWithTargets, runCampaign } from '../../scripts/simulation.ts';
import { PRESTIGE_WINDOW } from '../../src/data/simulation.ts';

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
});
