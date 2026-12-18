/**
 * Accès à localStorage. Si le stockage est indisponible (navigation privée stricte,
 * réglages du navigateur…), le jeu continue sans sauvegarde et l'interface prévient le joueur.
 */

export const SAVE_KEY = 'cybersecurity_tycoon.save';
/** Copie d'une sauvegarde illisible, gardée au cas où. */
export const BROKEN_SAVE_KEY = 'cybersecurity_tycoon.save.illisible';

export interface SaveStorage {
  readonly available: boolean;
  read(): string | null;
  write(json: string): boolean;
  keepBroken(json: string): void;
  /** Copie de secours d'une sauvegarde refusée, ou null. */
  readBroken(): string | null;
  clearBroken(): void;
  clear(): void;
}

function detectStorage(): Storage | null {
  try {
    const storage = globalThis.localStorage;
    const probe = 'cybersecurity_tycoon.test';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export function createSaveStorage(): SaveStorage {
  const storage = detectStorage();
  return {
    available: storage !== null,
    read() {
      try {
        return storage?.getItem(SAVE_KEY) ?? null;
      } catch {
        return null;
      }
    },
    write(json) {
      if (!storage) return false;
      try {
        storage.setItem(SAVE_KEY, json);
        return true;
      } catch {
        return false;
      }
    },
    keepBroken(json) {
      try {
        storage?.setItem(BROKEN_SAVE_KEY, json);
      } catch {
        // Rien à faire : on ne bloque pas le jeu pour une copie de secours.
      }
    },
    readBroken() {
      try {
        return storage?.getItem(BROKEN_SAVE_KEY) ?? null;
      } catch {
        return null;
      }
    },
    clearBroken() {
      try {
        storage?.removeItem(BROKEN_SAVE_KEY);
      } catch {
        // Idem.
      }
    },
    clear() {
      try {
        storage?.removeItem(SAVE_KEY);
      } catch {
        // Idem.
      }
    },
  };
}
