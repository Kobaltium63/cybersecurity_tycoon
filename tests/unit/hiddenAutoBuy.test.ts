import { describe, expect, it } from 'vitest';
import { defenseFromAddress } from '../../src/ui/hiddenAutoBuy.ts';
import { relaunchFromAddress } from '../../src/ui/hiddenBakeryRelaunch.ts';

describe('bouton caché : défense demandée dans l’adresse', () => {
  it('sans paramètre, pas de bouton', () => {
    expect(defenseFromAddress('')).toBeNull();
    expect(defenseFromAddress('?autre=1')).toBeNull();
  });

  it('retrouve la défense, majuscules ignorées', () => {
    expect(defenseFromAddress('?achat-auto=antivirus')).toBe('antivirus');
    expect(defenseFromAddress('?achat-auto=parefeu')).toBe('pareFeu');
    expect(defenseFromAddress('?achat-auto=IADETECTION')).toBe('iaDetection');
  });

  it('garde une valeur inconnue pour l’afficher comme telle', () => {
    expect(defenseFromAddress('?achat-auto=licorne')).toBe('licorne');
  });
});

describe('bouton caché de relance de la Boulangerie : demandé dans l’adresse', () => {
  it('sans paramètre, pas de bouton', () => {
    expect(relaunchFromAddress('')).toBe(false);
    expect(relaunchFromAddress('?achat-auto=antivirus')).toBe(false);
  });

  it('avec ?relance-boulangerie, seul ou avec d’autres paramètres', () => {
    expect(relaunchFromAddress('?relance-boulangerie')).toBe(true);
    expect(relaunchFromAddress('?relance-boulangerie=1')).toBe(true);
    expect(relaunchFromAddress('?achat-auto=antivirus&relance-boulangerie')).toBe(true);
  });
});
