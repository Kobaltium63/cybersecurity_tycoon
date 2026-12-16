/**
 * Protection de la sauvegarde (étape 5) : brouillage et empreinte de contrôle.
 *
 * Format : « CTY2- » puis, en base64 : 4 octets de graine, puis le texte brouillé
 * « empreinte (14 caractères hexadécimaux) + JSON de la sauvegarde ».
 *
 * Limite connue : le code du jeu est public et tourne dans le navigateur. Un tricheur
 * déterminé peut lire ce fichier et refaire une sauvegarde valide. Le but est seulement
 * de décourager la triche facile (modifier un chiffre à la main). Le « sel » ci-dessous
 * n'est donc pas un secret : il sert juste à ce que l'empreinte soit propre à ce jeu.
 */

export const PROTECTED_PREFIX = 'CTY2-';
const SEED_BYTES = 4;
const CHECKSUM_LENGTH = 14;
const SALT = 'cybersecurity_tycoon/mini-canard';

/** Empreinte de 53 bits (deux mélanges de 32 bits), écrite en 14 caractères hexadécimaux. */
export function checksum(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const value = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return value.toString(16).padStart(CHECKSUM_LENGTH, '0');
}

/** Suite d'octets pseudo-aléatoires (xorshift 32 bits) tirée d'une graine. */
function keystream(seed: number): () => number {
  let x = (seed ^ 0x9e3779b9) >>> 0 || 0x6d2b79f5;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x & 0xff;
  };
}

function scramble(bytes: Uint8Array, seed: number): Uint8Array {
  const next = keystream(seed);
  return bytes.map((byte) => byte ^ next());
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array | null {
  try {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

/** Brouille un JSON et y ajoute son empreinte. `random` donne la graine (entre 0 et 1). */
export function protect(json: string, random: () => number): string {
  const seed = Math.floor(random() * 0x100000000) >>> 0;
  const payload = new TextEncoder().encode(checksum(SALT + json) + json);
  const out = new Uint8Array(SEED_BYTES + payload.length);
  new DataView(out.buffer).setUint32(0, seed);
  out.set(scramble(payload, seed), SEED_BYTES);
  return PROTECTED_PREFIX + toBase64(out);
}

export type UnprotectResult = { ok: true; json: string } | { ok: false; error: 'format' | 'modifiee' };

/** Retrouve le JSON d'un texte protégé et vérifie son empreinte. */
export function unprotect(text: string): UnprotectResult {
  if (!text.startsWith(PROTECTED_PREFIX)) return { ok: false, error: 'format' };
  const bytes = fromBase64(text.slice(PROTECTED_PREFIX.length));
  if (bytes === null || bytes.length <= SEED_BYTES + CHECKSUM_LENGTH) return { ok: false, error: 'format' };
  const seed = new DataView(bytes.buffer).getUint32(0);
  let content: string;
  try {
    content = new TextDecoder('utf-8', { fatal: true }).decode(scramble(bytes.subarray(SEED_BYTES), seed));
  } catch {
    return { ok: false, error: 'modifiee' };
  }
  const sum = content.slice(0, CHECKSUM_LENGTH);
  const json = content.slice(CHECKSUM_LENGTH);
  if (sum !== checksum(SALT + json)) return { ok: false, error: 'modifiee' };
  return { ok: true, json };
}
