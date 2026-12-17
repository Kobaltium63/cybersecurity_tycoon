import { describe, expect, it } from 'vitest';
import { cacheName, precacheList } from '../../scripts/pwa.ts';

describe('service worker : fichiers gardés pour jouer sans connexion', () => {
  it('garde la page, les scripts, les styles, les icônes et le manifeste', () => {
    const names = ['index.html', 'assets/index-abc.js', 'assets/index-abc.css', 'icons/icon-192.png', 'manifest.webmanifest', 'favicon.svg'];
    expect(precacheList(names)).toEqual([...names].sort());
  });

  it('laisse de côté le service worker lui-même, l’image de partage et les cartes de code', () => {
    expect(precacheList(['index.html', 'sw.js', 'share.png', 'assets/index-abc.js.map'])).toEqual(['index.html']);
  });

  it('change de nom de cache dès qu’un fichier change, et seulement dans ce cas', () => {
    const v1 = [
      { name: 'index.html', content: '<html>v1</html>' },
      { name: 'assets/a.js', content: new Uint8Array([1, 2, 3]) },
    ];
    const same = [...v1].reverse();
    const v2 = [{ ...v1[0]!, content: '<html>v2</html>' }, v1[1]!];
    expect(cacheName(v1)).toMatch(/^cybersecurity_tycoon-[0-9a-f]{16}$/);
    expect(cacheName(same)).toBe(cacheName(v1));
    expect(cacheName(v2)).not.toBe(cacheName(v1));
  });
});
