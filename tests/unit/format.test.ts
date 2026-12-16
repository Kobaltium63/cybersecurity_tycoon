import { describe, expect, it } from 'vitest';
import { formatAmount, formatNumber, formatPrice, formatRate, formatRound, NBSP } from '../../src/core/format.ts';

const s = (text: string) => text.replaceAll(' ', NBSP);

describe('affichage des nombres', () => {
  it('suit le format français de CLAUDE.md', () => {
    expect(formatAmount(0)).toBe('0');
    expect(formatAmount(999)).toBe('999');
    expect(formatAmount(1234)).toBe(s('1 234'));
    expect(formatAmount(12_345)).toBe(s('12,3 k'));
    expect(formatAmount(123_456)).toBe(s('123 k'));
    expect(formatAmount(4_567_890)).toBe(s('4,56 M'));
    expect(formatAmount(7.891e9)).toBe(s('7,89 Md'));
    expect(formatAmount(1.234e12)).toBe(s('1,23 Bn'));
    expect(formatAmount(5.5e15)).toBe(s('5,50 Bd'));
    expect(formatAmount(2e18)).toBe(s('2,00 Tn'));
    expect(formatAmount(1.234e21)).toBe('1,23e21');
    expect(formatAmount(9.999e25)).toBe('9,99e25');
  });

  it('arrondit un solde vers le bas', () => {
    expect(formatAmount(9.99)).toBe('9');
    expect(formatAmount(999_999)).toBe(s('999 k'));
    expect(formatAmount(4.569e6)).toBe(s('4,56 M'));
  });

  it('arrondit un prix vers le haut', () => {
    expect(formatPrice(10)).toBe('10');
    expect(formatPrice(11.5)).toBe('12');
    expect(formatPrice(203.04)).toBe('204');
    expect(formatPrice(130_038.9)).toBe(s('131 k'));
    expect(formatPrice(999_100)).toBe(s('1,00 M'));
    expect(formatPrice(9_999.5)).toBe(s('10,0 k'));
  });

  it('garde une décimale pour les petites productions', () => {
    expect(formatRate(0.1)).toBe('0,1');
    expect(formatRate(0.05)).toBe('0,05');
    expect(formatRate(0.5)).toBe('0,5');
    expect(formatRate(0.3)).toBe('0,3');
    expect(formatRate(2)).toBe('2');
    expect(formatRate(12.34)).toBe('12,3');
    expect(formatRate(150.7)).toBe('150');
  });

  it('gère les cas limites', () => {
    expect(formatNumber(Number.NaN)).toBe('0');
    expect(formatNumber(Number.POSITIVE_INFINITY)).toBe('∞');
    expect(formatNumber(-1234)).toBe(s('−1 234'));
  });
});

describe('nombres ronds pour les textes', () => {
  it('écrit les objectifs simplement', () => {
    expect(formatRound(1)).toBe('1');
    expect(formatRound(1_000)).toBe(s('1 000'));
    expect(formatRound(10_000)).toBe(s('10 000'));
    expect(formatRound(1_000_000)).toBe(s('1 M'));
    expect(formatRound(100_000_000)).toBe(s('100 M'));
    expect(formatRound(10_000_000_000)).toBe(s('10 Md'));
    expect(formatRound(1e12)).toBe(s('1 Bn'));
    expect(formatRound(2.5e9)).toBe(s('2,5 Md'));
  });
});
