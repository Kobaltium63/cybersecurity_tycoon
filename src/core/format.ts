/**
 * Affichage des nombres au format français : 1 234, 12,3 k, 4,56 M, 7,89 Md, 1,23 Bn,
 * Bd, Tn, puis notation scientifique. Les calculs gardent les décimales : seul
 * l'affichage arrondit.
 */

export type RoundingMode = 'floor' | 'ceil' | 'nearest';

/** Espace fine insécable, utilisée en français entre les milliers et avant les unités. */
export const NBSP = ' ';

const SUFFIXES: readonly { value: number; suffix: string }[] = [
  { value: 1e18, suffix: 'Tn' },
  { value: 1e15, suffix: 'Bd' },
  { value: 1e12, suffix: 'Bn' },
  { value: 1e9, suffix: 'Md' },
  { value: 1e6, suffix: 'M' },
  { value: 1e3, suffix: 'k' },
];

const EPSILON = 1e-9;

function roundTo(value: number, decimals: number, mode: RoundingMode): number {
  const factor = 10 ** decimals;
  const scaled = value * factor;
  let rounded: number;
  if (mode === 'floor') rounded = Math.floor(scaled + EPSILON);
  else if (mode === 'ceil') rounded = Math.ceil(scaled - EPSILON);
  else rounded = Math.round(scaled);
  return rounded / factor;
}

function groupThousands(integerPart: string): string {
  return integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

function withComma(value: number, decimals: number): string {
  const [intPart = '0', decPart] = value.toFixed(decimals).split('.');
  const grouped = groupThousands(intPart);
  return decPart ? `${grouped},${decPart}` : grouped;
}

export interface FormatOptions {
  /** Sens de l'arrondi : vers le bas pour un solde, vers le haut pour un prix. */
  rounding?: RoundingMode;
  /** Décimales affichées sous 10 000 (par exemple 1 pour « 0,1/s »). */
  decimals?: number;
}

export function formatNumber(value: number, options: FormatOptions = {}): string {
  const rounding = options.rounding ?? 'floor';
  const decimals = options.decimals ?? 0;
  if (Number.isNaN(value)) return '0';
  if (value < 0) {
    const opposite: RoundingMode = rounding === 'floor' ? 'ceil' : rounding === 'ceil' ? 'floor' : 'nearest';
    return `−${formatNumber(-value, { rounding: opposite, decimals })}`;
  }
  if (!Number.isFinite(value)) return '∞';

  if (value < 10_000) {
    const rounded = roundTo(value, decimals, rounding);
    if (rounded < 10_000) {
      const text = withComma(rounded, decimals);
      // On retire les zéros inutiles des décimales (« 2,0 » devient « 2 »).
      return decimals > 0 ? text.replace(/,?0+$/, '') : text;
    }
    // L'arrondi atteint 10 000 : on passe à l'affichage en milliers.
    return `10,0${NBSP}k`;
  }

  if (value < 1e21) {
    for (let i = 0; i < SUFFIXES.length; i++) {
      const tier = SUFFIXES[i];
      if (!tier || value < tier.value * (tier.suffix === 'k' ? 10 : 1)) continue;
      const scaled = value / tier.value;
      const digits = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
      const rounded = roundTo(scaled, digits, rounding);
      if (rounded >= 1000) {
        // L'arrondi fait passer au palier suivant (999,6 k → 1,00 M).
        const higher = SUFFIXES[i - 1];
        if (higher) return `${withComma(roundTo(value / higher.value, 2, rounding), 2)}${NBSP}${higher.suffix}`;
        break;
      }
      return `${withComma(rounded, digits)}${NBSP}${tier.suffix}`;
    }
  }

  // Notation scientifique : 1,23e21.
  let exponent = Math.floor(Math.log10(value));
  let mantissa = roundTo(value / 10 ** exponent, 2, rounding);
  if (mantissa >= 10) {
    mantissa = roundTo(mantissa / 10, 2, rounding);
    exponent += 1;
  }
  return `${withComma(mantissa, 2)}e${exponent}`;
}

/** Solde : arrondi vers le bas, pour ne jamais afficher plus que ce que le joueur possède. */
export function formatAmount(value: number): string {
  return formatNumber(value, { rounding: 'floor' });
}

/** Prix : arrondi vers le haut. */
export function formatPrice(value: number): string {
  return formatNumber(value, { rounding: 'ceil' });
}

/** Production par seconde ou gain d'un clic : deux décimales sous 1, une sous 100. */
export function formatRate(value: number): string {
  return formatNumber(value, { rounding: 'floor', decimals: value < 1 ? 2 : value < 100 ? 1 : 0 });
}

/**
 * Nombre rond pour un texte (objectif d'un succès) : « 10 000 », « 1 M », « 10 Md ».
 * Les zéros inutiles après la virgule sont retirés.
 */
export function formatRound(value: number): string {
  if (value < 1_000_000) return withComma(Math.round(value), 0);
  return formatNumber(value, { rounding: 'nearest' })
    .replace(/(,\d*?)0+(?=\u202F)/, '$1')
    .replace(/,(?=\u202F)/, '');
}
