/**
 * npm run simulate : affiche le rythme de la simulation comparé au rythme visé.
 * Sort avec une erreur si une étape s'écarte de plus de 15 %.
 */
import { formatAmount, formatRate } from '../src/core/format.ts';
import { productionPerSecond } from '../src/core/economy.ts';
import { PRESTIGE_WINDOW, SIMULATION_TOLERANCE } from '../src/data/simulation.ts';
import { BASE_SIMULATION, FULL_SIMULATION, compareWithTargets, runCampaign, runSimulation } from './simulation.ts';

const LABELS: Record<string, string> = {
  antivirus: 'Antivirus',
  pareFeu: 'Pare-feu',
  analysteSoc: 'Analyste SOC',
  pentester: 'Pentester',
  honeypot: 'Honeypot',
  iaDetection: 'IA de détection',
  prestige: 'Premier prestige disponible',
  datacenter: 'Datacenter sous-marin',
};

function duration(seconds: number | undefined): string {
  if (seconds === undefined) return 'jamais';
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min ${String(s).padStart(2, '0')} s`;
}

const started = performance.now();
const result = runSimulation(BASE_SIMULATION);
const rows = compareWithTargets(result);

console.log('Simulation : 3 clics/s pendant 30 min, puis 1 clic toutes les 2 s, achats au mieux.');
console.log('Mode de base, comme le rythme visé : sans améliorations ni succès.\n');
console.log(`${'Moment'.padEnd(30)}${'Visé'.padEnd(16)}${'Simulé'.padEnd(16)}Écart`);
for (const row of rows) {
  const gap = row.gap === undefined ? '—' : `${row.gap >= 0 ? '+' : ''}${(row.gap * 100).toFixed(1).replace('.', ',')} %`;
  const mark = row.withinTolerance ? 'ok' : 'HORS TOLÉRANCE';
  console.log(`${(LABELS[row.id] ?? row.id).padEnd(30)}${duration(row.target).padEnd(16)}${duration(row.actual).padEnd(16)}${gap.padEnd(10)}${mark}`);
}
const owned = Object.entries(result.state.owned).map(([id, n]) => `${id} ${n}`).join(', ');
console.log(`\nFin à ${duration(result.duration)} : ${formatAmount(result.state.totalEarnings)} gagnés, ${formatRate(productionPerSecond(result.state))}/s.`);
console.log(`Défenses : ${owned}.`);

// Avec tous les bonus : améliorations, succès, canard doré, attaques et contrats.
const campaign = runCampaign(FULL_SIMULATION);
console.log('\nAvec tous les bonus (améliorations, succès, canard doré attrapé, attaques repoussées, contrats) :');
console.log(`${'Moment'.padEnd(30)}${'Partie 1'.padEnd(16)}Partie 2 (après revente)`);
for (const row of compareWithTargets(campaign.first)) {
  const second = row.id === 'prestige' ? '—' : duration(campaign.second.milestones[row.id]);
  console.log(`${(LABELS[row.id] ?? row.id).padEnd(30)}${duration(row.actual).padEnd(16)}${second}`);
}
console.log(`Revente à la fin de la partie 1 : ${campaign.platinum} canards de platine.`);
console.log(`Succès débloqués : ${campaign.first.state.achievements.length}, améliorations : ${campaign.first.state.upgrades.length}.`);
const firstPrestige = campaign.first.milestones.prestige;
const prestigeOk = firstPrestige !== undefined && firstPrestige >= PRESTIGE_WINDOW[0] && firstPrestige <= PRESTIGE_WINDOW[1];
console.log(`Premier prestige avec tous les bonus : ${duration(firstPrestige)} (objectif : entre 1 h 30 et 2 h 30) ${prestigeOk ? 'ok' : 'HORS OBJECTIF'}`);
const shorter = (campaign.second.milestones.datacenter ?? Infinity) < (campaign.first.milestones.datacenter ?? Infinity);
console.log(`Partie 2 plus courte que la partie 1 : ${shorter ? 'oui' : 'NON'}`);
console.log(`\nCalculé en ${Math.round(performance.now() - started)} ms.`);

const failed = rows.filter((row) => !row.withinTolerance);
if (failed.length > 0) {
  console.error(`\n${failed.length} étape(s) à plus de ${SIMULATION_TOLERANCE * 100} % du rythme visé.`);
  process.exitCode = 1;
}
