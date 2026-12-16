import { describe, expect, it } from 'vitest';
import { compareWithTargets, runSimulation } from '../../scripts/simulation.ts';

describe('simulation d’équilibrage', () => {
  it('retrouve le rythme visé à 15 % près', () => {
    const rows = compareWithTargets(runSimulation());
    for (const row of rows) {
      expect(row.actual, `${row.id} jamais atteint`).toBeDefined();
      expect(Math.abs(row.gap ?? Infinity), `${row.id} : écart ${row.gap}`).toBeLessThanOrEqual(0.15);
    }
  });
});
