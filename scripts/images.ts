/**
 * Fabrique les images de l'application à partir des dessins SVG du jeu :
 * - les icônes d'installation (écran d'accueil du téléphone, ordinateur) ;
 * - l'image de partage affichée par les réseaux sociaux et messageries.
 *
 * Les images produites sont enregistrées dans public/ et versionnées : ce script ne sert
 * qu'à les refaire si le dessin change. Il utilise le navigateur de Playwright.
 *
 *   npm run images
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { DEFENSE_ICONS, DUCK_SVG } from '../src/ui/art.ts';
import { DEFENSE_IDS } from '../src/data/defenses.ts';

const publicDir = new URL('../public/', import.meta.url);
const iconsDir = new URL('icons/', publicDir);

const BG = '#0A0E1A';
const PANEL = '#121A2E';
const DUCK = '#FFD60A';
const CYAN = '#22E6FF';
const TEXT = '#E6F1FF';
const TEXT_2 = '#8A9BB8';

/** Le canard du jeu, placé dans un carré de côté `size` en (x, y). */
function duck(x: number, y: number, size: number): string {
  return DUCK_SVG.replace(
    '<svg class="duck-svg" viewBox="0 0 200 180"',
    `<svg x="${x}" y="${y}" width="${size}" height="${size * 0.9}" viewBox="0 0 200 180"`,
  );
}

/**
 * Icône carrée de 512 × 512 : un bouclier néon et le canard devant.
 * `maskable` : fond plein jusqu'aux bords, dessin réduit pour rester dans la zone sûre
 * (cercle de 80 % au centre) que les téléphones gardent après découpe.
 */
function iconSvg(maskable: boolean): string {
  const scale = maskable ? 0.74 : 1;
  const offset = (512 - 512 * scale) / 2;
  const background = maskable
    ? `<rect width="512" height="512" fill="${BG}"/>`
    : `<rect width="512" height="512" rx="112" fill="${BG}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="halo" cx="50%" cy="54%" r="50%">
      <stop offset="0" stop-color="${DUCK}" stop-opacity="0.42"/>
      <stop offset="0.55" stop-color="${DUCK}" stop-opacity="0.08"/>
      <stop offset="1" stop-color="${DUCK}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  ${background}
  <g transform="translate(${offset} ${offset}) scale(${scale})">
    <path d="M256 52 L420 112 V236 C420 340 350 418 256 452 C162 418 92 340 92 236 V112 Z" fill="${PANEL}" stroke="${CYAN}" stroke-width="16" stroke-linejoin="round"/>
    <circle cx="256" cy="282" r="210" fill="url(#halo)"/>
    ${duck(86, 150, 340)}
  </g>
</svg>`;
}

/** Image de partage, 1200 × 630, au format attendu par les réseaux sociaux. */
function shareHtml(): string {
  const icons = DEFENSE_IDS.map((id) => `<span class="icon">${DEFENSE_ICONS[id]}</span>`).join('');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; overflow: hidden; background: ${BG}; font-family: Inter, system-ui, sans-serif; color: ${TEXT}; }
  .frame { position: relative; width: 100%; height: 100%; padding: 64px 72px; display: grid; grid-template-columns: 370px 1fr; align-items: center; gap: 48px;
    background:
      radial-gradient(circle at 22% 52%, rgb(255 214 10 / 0.22), transparent 34%),
      linear-gradient(rgb(34 230 255 / 0.06) 1px, transparent 1px) 0 0 / 40px 40px,
      linear-gradient(90deg, rgb(34 230 255 / 0.06) 1px, transparent 1px) 0 0 / 40px 40px; }
  .frame::after { content: ''; position: absolute; inset: 20px; border: 2px solid rgb(34 230 255 / 0.35); border-radius: 28px; }
  .duck svg { width: 370px; height: auto; filter: drop-shadow(0 0 28px rgb(255 214 10 / 0.55)); }
  .kicker { color: ${CYAN}; font-size: 26px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; }
  h1 { margin-top: 14px; font-size: 84px; line-height: 0.98; font-weight: 800; letter-spacing: -0.02em; }
  h1 span { color: ${DUCK}; }
  p { margin-top: 24px; font-size: 30px; line-height: 1.3; color: ${TEXT}; }
  .meta { margin-top: 24px; font-size: 22px; color: ${TEXT_2}; }
  .icons { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 34px; }
  .icon { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 12px; background: ${PANEL}; border: 1px solid #26324f; color: ${CYAN}; }
  .icon svg { width: 28px; height: 28px; }
</style></head><body><div class="frame">
  <div class="duck">${DUCK_SVG}</div>
  <div>
    <div class="kicker">Jeu de gestion gratuit</div>
    <h1>Cybersecurity <span>Tycoon</span></h1>
    <p>Du garage à l’empire mondial de la cybersécurité, un mini-canard à la fois.</p>
    <div class="icons">${icons}</div>
    <div class="meta">Sur ordinateur et téléphone · sans compte · sans publicité</div>
  </div>
</div></body></html>`;
}

async function main(): Promise<void> {
  mkdirSync(iconsDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });

  const renderSvg = async (svg: string, size: number, file: URL) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
    );
    writeFileSync(file, await page.screenshot({ omitBackground: true }));
  };

  const any = iconSvg(false);
  const maskable = iconSvg(true);
  writeFileSync(new URL('icon.svg', iconsDir), any);
  await renderSvg(any, 192, new URL('icon-192.png', iconsDir));
  await renderSvg(any, 512, new URL('icon-512.png', iconsDir));
  await renderSvg(maskable, 512, new URL('icon-maskable-512.png', iconsDir));
  // iPhone et iPad : icône pleine (le système arrondit lui-même les coins).
  await renderSvg(maskable, 180, new URL('apple-touch-icon.png', iconsDir));

  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(shareHtml());
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(new URL('share.png', publicDir), await page.screenshot());

  await browser.close();
  console.log('Images enregistrées dans public/ : icons/*.png, icons/icon.svg, share.png');
}

await main();
