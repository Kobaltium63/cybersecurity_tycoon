/**
 * Dessins SVG originaux du thème « Pipeau Tycoon », créés pour le jeu : un ours en peluche
 * râleur à casquette, Titine l'oiselle, des pipeaux et les décors de la tournée. Aucun
 * dessin n'est copié de l'émission ni de la vidéo parodiées.
 */
import { decor, icon, type ThemeArt } from './art.ts';

/** Nounours : ours en peluche caramel, casquette à l'envers, chaîne et pipeau à la patte. */
const NOUNOURS_SVG = `
<svg class="duck-svg" viewBox="0 0 200 180" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="100" cy="173" rx="68" ry="6" fill="#000" opacity="0.35"/>
  <ellipse cx="70" cy="157" rx="21" ry="15" fill="#B9692A"/>
  <ellipse cx="130" cy="157" rx="21" ry="15" fill="#B9692A"/>
  <ellipse cx="68" cy="160" rx="11" ry="7.5" fill="#F4CD94"/>
  <ellipse cx="132" cy="160" rx="11" ry="7.5" fill="#F4CD94"/>
  <ellipse cx="100" cy="124" rx="50" ry="40" fill="#DB8F3E"/>
  <ellipse cx="100" cy="132" rx="31" ry="26" fill="#F4CD94"/>
  <path d="M84 120 C90 126 110 126 116 120" stroke="#E8B26E" stroke-width="3" stroke-linecap="round" fill="none"/>
  <ellipse cx="53" cy="124" rx="13" ry="23" fill="#C97A33" transform="rotate(24 53 124)"/>
  <path d="M64 100 Q100 124 136 100" stroke="#FFD60A" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="1 6" fill="none"/>
  <circle cx="100" cy="114" r="6.5" fill="#FFD60A"/>
  <circle cx="100" cy="114" r="2.6" fill="#C99A00"/>
  <g transform="rotate(-38 160 104)">
    <rect x="124" y="98" width="70" height="12" rx="6" fill="#FFD60A"/>
    <rect x="186" y="96" width="12" height="16" rx="5" fill="#FFB020"/>
    <rect x="118" y="100" width="12" height="8" rx="3" fill="#FFF1A8"/>
    <circle cx="146" cy="104" r="2" fill="#7A5200"/>
    <circle cx="157" cy="104" r="2" fill="#7A5200"/>
    <circle cx="168" cy="104" r="2" fill="#7A5200"/>
    <circle cx="178" cy="104" r="2" fill="#7A5200"/>
  </g>
  <ellipse cx="148" cy="116" rx="14" ry="12" fill="#C97A33"/>
  <ellipse cx="148" cy="112" rx="8" ry="4" fill="#B9692A" opacity="0.7"/>
  <circle cx="60" cy="38" r="18" fill="#DB8F3E"/>
  <circle cx="60" cy="38" r="9.5" fill="#F4CD94"/>
  <circle cx="140" cy="38" r="18" fill="#DB8F3E"/>
  <circle cx="140" cy="38" r="9.5" fill="#F4CD94"/>
  <circle cx="100" cy="68" r="45" fill="#E39A4A"/>
  <path d="M57 58 C57 10 143 10 143 58 C122 49 78 49 57 58 Z" fill="#7B5CFF"/>
  <path d="M60 56 C46 56 34 62 30 70 C42 70 54 66 66 60 Z" fill="#5A3FD9"/>
  <circle cx="100" cy="21" r="4" fill="#5A3FD9"/>
  <path d="M80 30 C88 24 104 22 114 26" stroke="#A996FF" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.8"/>
  <ellipse cx="100" cy="88" rx="23" ry="17" fill="#F4CD94"/>
  <ellipse cx="100" cy="79" rx="8.5" ry="6" fill="#3A1F0E"/>
  <ellipse cx="97.5" cy="77" rx="2.6" ry="1.6" fill="#FFFFFF" opacity="0.6"/>
  <path d="M100 85 V90 M91 96 Q100 90 109 96" stroke="#3A1F0E" stroke-width="3" stroke-linecap="round" fill="none"/>
  <circle cx="83" cy="68" r="5.5" fill="#0A0E1A"/>
  <circle cx="84.8" cy="66.2" r="1.8" fill="#FFFFFF"/>
  <circle cx="117" cy="68" r="5.5" fill="#0A0E1A"/>
  <circle cx="118.8" cy="66.2" r="1.8" fill="#FFFFFF"/>
  <path d="M74 58 L91 62" stroke="#5C3311" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M126 58 L109 62" stroke="#5C3311" stroke-width="4.5" stroke-linecap="round"/>
  <ellipse cx="74" cy="84" rx="7" ry="4.5" fill="#FF7A59" opacity="0.35"/>
  <ellipse cx="126" cy="84" rx="7" ry="4.5" fill="#FF7A59" opacity="0.35"/>
</svg>`;

/** Titine : une petite oiselle dorée qui traverse l'écran en faisant coucou. */
const TITINE_SVG = `
<svg class="golden-svg" viewBox="0 0 200 180" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="plume-or" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFF3B0"/>
      <stop offset="0.45" stop-color="#FFC21A"/>
      <stop offset="1" stop-color="#E08A00"/>
    </linearGradient>
  </defs>
  <path d="M40 112 L8 96 L14 116 L4 132 L44 124 Z" fill="#E08A00"/>
  <ellipse cx="92" cy="112" rx="58" ry="40" fill="url(#plume-or)"/>
  <ellipse cx="98" cy="124" rx="34" ry="20" fill="#FFF3B0" opacity="0.7"/>
  <path d="M66 98 C70 58 104 30 136 36 C122 58 112 84 98 104 Z" fill="#FFB020"/>
  <path d="M84 92 C92 70 108 52 124 46" stroke="#FFF3B0" stroke-width="3" stroke-linecap="round" fill="none"/>
  <circle cx="146" cy="82" r="30" fill="url(#plume-or)"/>
  <path d="M150 52 C146 40 152 32 160 30 C158 38 160 46 156 54 Z" fill="#FF9F1C"/>
  <path d="M172 80 L196 88 L172 96 Z" fill="#FF7A1C"/>
  <path d="M172 88 L190 88" stroke="#C25A00" stroke-width="2" stroke-linecap="round"/>
  <circle cx="156" cy="76" r="6.5" fill="#0A0E1A"/>
  <circle cx="158.4" cy="73.6" r="2.2" fill="#FFFFFF"/>
  <ellipse cx="146" cy="94" rx="6" ry="3.5" fill="#FF7A59" opacity="0.4"/>
  <path d="M84 150 L80 166 M100 150 L104 166" stroke="#E08A00" stroke-width="4" stroke-linecap="round"/>
  <path d="M40 30 L44 42 L56 46 L44 50 L40 62 L36 50 L24 46 L36 42 Z" fill="#FFFFFF"/>
  <path d="M186 124 L189 132 L197 135 L189 138 L186 146 L183 138 L175 135 L183 132 Z" fill="#FFFFFF"/>
  <path d="M110 6 L112.5 13 L119 15.5 L112.5 18 L110 25 L107.5 18 L101 15.5 L107.5 13 Z" fill="#FFF3B0"/>
</svg>`;

/** Pipeau : la monnaie, un petit pipeau jaune en biais. */
const PIPEAU_COIN_SVG = `
<svg class="coin-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <g transform="rotate(-45 12 12)">
    <rect x="2" y="9.6" width="19" height="4.8" rx="2.4" fill="#FFD60A"/>
    <rect x="19" y="8.8" width="4" height="6.4" rx="1.8" fill="#FF9F1C"/>
    <rect x="0.6" y="10.4" width="3.4" height="3.2" rx="1" fill="#FFF1A8"/>
    <circle cx="8.5" cy="12" r="0.95" fill="#0A0E1A"/>
    <circle cx="12" cy="12" r="0.95" fill="#0A0E1A"/>
    <circle cx="15.5" cy="12" r="0.95" fill="#0A0E1A"/>
  </g>
</svg>`;

/** Disque d'or : la monnaie de prestige, avec une étiquette magenta. */
const GOLD_RECORD_SVG = `
<svg class="platinum-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <circle cx="12" cy="12" r="10.5" fill="#F2C94C"/>
  <circle cx="12" cy="12" r="8.4" fill="none" stroke="#C99A2E" stroke-width="0.7"/>
  <circle cx="12" cy="12" r="6.6" fill="none" stroke="#C99A2E" stroke-width="0.7"/>
  <path d="M5.2 7.4 C6.6 5.4 8.8 4.2 11.2 4" stroke="#FFF6D0" stroke-width="1.2" stroke-linecap="round" fill="none"/>
  <circle cx="12" cy="12" r="4" fill="#FF3DCB"/>
  <circle cx="12" cy="12" r="1.1" fill="#0A0E1A"/>
</svg>`;

const NOUNOURS_ICONS: ThemeArt['defenseIcons'] = {
  // Nicolas : un petit garçon à mèche, et la note (fausse) de son pipeau.
  stagiaire: icon(
    '<circle cx="12" cy="11" r="6"/><path d="M9 5.5 C10 2.5 14 2.5 15 4.5"/><path d="M3 29 C3 22 7 19 12 19 C17 19 21 22 21 29"/><circle cx="24.5" cy="16" r="2.5"/><path d="M27 16 V5 L30.5 7"/>',
  ),
  // Pimprenelle : une petite fille à couettes, en robe.
  antivirus: icon(
    '<circle cx="16" cy="10" r="6"/><path d="M10.5 8 C7 7 4.5 10 5.5 14 M21.5 8 C25 7 27.5 10 26.5 14"/><path d="M11 18 H21 L26 29 H6 Z"/>',
  ),
  // L'échelle de Nounours.
  pareFeu: icon('<path d="M10 3 V29 M22 3 V29 M10 8 H22 M10 14 H22 M10 20 H22 M10 26 H22"/>'),
  // La mixtape : une cassette.
  analysteSoc: icon(
    '<rect x="3" y="7" width="26" height="18" rx="2"/><circle cx="11" cy="15" r="3"/><circle cx="21" cy="15" r="3"/><path d="M14 15 H18 M8 25 L10 21 H22 L24 25"/>',
  ),
  // Flash info : une télé à antennes.
  pentester: icon(
    '<rect x="4" y="10" width="24" height="17" rx="2"/><path d="M11 4 L16 10 L21 4"/><path d="M8 16 H17 M8 21 H14"/><circle cx="23" cy="18.5" r="2"/>',
  ),
  // Le pot de miel, avec une coulure.
  honeypot: icon(
    '<rect x="8" y="5" width="16" height="4.5" rx="1"/><path d="M9.5 9.5 H22.5 C25 12.5 26 16.5 26 20.5 C26 25.5 22 28 16 28 C10 28 6 25.5 6 20.5 C6 16.5 7 12.5 9.5 9.5 Z"/><path d="M12 9.5 V14 C12 16 14 16 14 14 V12"/><path d="M10 20 H22"/>',
  ),
  // Le Patron : chapeau haut de forme et nœud papillon.
  iaDetection: icon(
    '<path d="M11.5 9 V3 H20.5 V9 M8 9 H24"/><circle cx="16" cy="14.5" r="4.5"/><path d="M6 29 C6 23.5 10 21 16 21 C22 21 26 23.5 26 29"/><path d="M12.5 23 L16 25 L19.5 23 V27 L16 25 L12.5 27 Z"/>',
  ),
  // Le Marchand de sable : un sac de sable et une étoile.
  datacenter: icon(
    '<path d="M10.5 10 C6 14 5 20 7 25 C8.5 28.5 23.5 28.5 25 25 C27 20 26 14 21.5 10 Z"/><path d="M11.5 10 L13.5 6 H18.5 L20.5 10"/><path d="M12 19 H20"/><path d="M27 2.5 L28 5 L30.5 5.5 L28 6 L27 8.5 L26 6 L23.5 5.5 L26 5 Z"/>',
  ),
  // Le Nuage de Nounours, qui fait pleuvoir des pipeaux.
  satellite: icon(
    '<path d="M9 19 C5.5 19 3.5 16.5 3.5 14 C3.5 11.5 5.5 9.3 8.5 9.6 C9.5 6 12.5 4 16 4 C20.5 4 23.5 7.3 23.5 11.3 C26 11.5 28.5 13.3 28.5 15.5 C28.5 17.5 26.8 19 24.5 19 Z"/><path d="M10.5 23 L8 28.5 M17.5 23 L15 28.5 M24.5 23 L22 28.5"/>',
  ),
  // Oscar : une baguette de chef d'orchestre et la note du générique.
  quantique: icon(
    '<path d="M3.5 28.5 L17 13"/><circle cx="18" cy="12" r="1.6"/><circle cx="21.5" cy="25" r="3.2"/><path d="M24.7 25 V8 L29.5 10.5"/><path d="M7 4 L8 6.5 L10.5 7 L8 7.5 L7 10 L6 7.5 L3.5 7 L6 6.5 Z"/>',
  ),
  // Tournée mondiale : la Terre et une note de musique.
  alliance: icon(
    '<circle cx="13" cy="18" r="10"/><path d="M3 18 H23 M13 8 C9 11 9 25 13 28 M13 8 C17 11 17 25 13 28"/><circle cx="25.5" cy="9.5" r="2.5"/><path d="M28 9.5 V2.5 L31 4"/>',
  ),
  // Concert sur la Lune : un croissant de Lune et deux notes.
  // La Fusée de Nounours.
  stationMartienne: icon(
    '<path d="M16 3 C21 7 22 14 20.5 21 H11.5 C10 14 11 7 16 3 Z"/><circle cx="16" cy="12" r="2.5"/><path d="M11.5 16.5 L7 21.5 V25 L11.5 21 M20.5 16.5 L25 21.5 V25 L20.5 21"/><path d="M13.5 24 L16 29 L18.5 24"/>',
  ),
  // La boule à facettes géante.
  bouclierSolaire: icon(
    '<path d="M16 1.5 V6"/><circle cx="16" cy="16" r="10"/><path d="M6 16 H26 M16 6 V26 M8.5 10 H23.5 M8.5 22 H23.5 M11.5 7 C9 12 9 20 11.5 25 M20.5 7 C23 12 23 20 20.5 25"/>',
  ),
  // Le festival intergalactique : une scène et une note.
  sphereDyson: icon(
    '<path d="M3 27.5 H29 M5 27.5 V14 L16 5.5 L27 14 V27.5 M5 14 H27"/><circle cx="14" cy="22.5" r="2"/><path d="M16 22.5 V17 L19.5 18.5"/>',
  ),
  // Le Big Bang : une grande explosion.
  trouNoir: icon(
    '<path d="M16 2 L18.5 11 L27 6 L21.5 14 L30 16 L21.5 18 L27 26 L18.5 21 L16 30 L13.5 21 L5 26 L10.5 18 L2 16 L10.5 14 L5 6 L13.5 11 Z"/><circle cx="16" cy="16" r="2.5"/>',
  ),
  baseLunaire: icon(
    '<path d="M15 3 A13 13 0 1 0 28 21 A10.5 10.5 0 1 1 15 3 Z"/><circle cx="20.5" cy="14" r="2"/><path d="M22.5 14 V7 L26 8.5"/><circle cx="27" cy="27" r="1.6"/><path d="M28.6 27 V22"/>',
  ),
};

/** Un enfant qui braille « 1-1-1-1 » (mini-jeu DDoS). */
const SCREAMING_KID_ICON = icon(
  '<circle cx="16" cy="17" r="10"/><path d="M11 13 L14 14.5 M21 13 L18 14.5"/><ellipse cx="16" cy="21.5" rx="3.2" ry="3.6"/><path d="M3 6 L5 4.5 V11 M27 6 L29 4.5 V11"/>',
);

/** Symboles du mini-jeu « Trou de mémoire » (dans l'ordre des noms de nounours.ts). */
const NOUNOURS_SYMBOLS: readonly string[] = [
  // Pipeau
  icon('<g transform="rotate(-45 16 16)"><rect x="1.5" y="12.5" width="29" height="7" rx="3.5"/><path d="M7 12.5 V19.5"/><circle cx="14" cy="16" r="1"/><circle cx="19" cy="16" r="1"/><circle cx="24" cy="16" r="1"/></g>'),
  // Échelle
  icon('<path d="M10 3 V29 M22 3 V29 M10 8 H22 M10 14 H22 M10 20 H22 M10 26 H22"/>'),
  // Œuf
  icon('<path d="M16 4 C10 4 6 13 6 19 C6 25 10.5 28 16 28 C21.5 28 26 25 26 19 C26 13 22 4 16 4 Z"/>'),
  // Poêle
  icon('<circle cx="13" cy="17" r="9"/><path d="M20 11 L29 4"/><circle cx="13" cy="17" r="5"/>'),
  // Nuage
  icon('<path d="M9 24 C5 24 3 21 3 18 C3 15 5.5 12.5 9 12.8 C10 8.5 13.5 6 17.5 6 C22.5 6 26 9.8 26 14.5 C28.5 15 30 17 30 19.5 C30 22 28 24 25 24 Z"/>'),
  // Note de musique
  icon('<circle cx="10" cy="24" r="4"/><circle cx="23" cy="21" r="4"/><path d="M14 24 V8 L27 5 V21"/><path d="M14 12 L27 9"/>'),
];

/** Chambre des enfants : fenêtre sur la lune, deux petits lits, une étagère. */
const BEDROOM_SVG = decor(`
  <g opacity="0.22">
    <rect x="140" y="40" width="120" height="96" rx="4"/>
    <path d="M200 40 V136 M140 88 H260"/>
    <path d="M232 54 C222 58 220 74 230 80 C222 80 214 72 216 62 C218 56 226 52 232 54 Z" stroke="#FFD60A"/>
    <path d="M160 58 V60 M176 112 V114 M244 106 V108 M162 104 V106"/>
    <path d="M30 70 H110 M30 100 H110 M40 70 V60 H56 V70 M70 100 V84 H84 V100"/>
  </g>
  <g opacity="0.3">
    <path d="M8 262 H392"/>
    <path d="M22 262 V214 M22 230 H128 V262 M128 230 V214 C128 206 120 202 112 204"/>
    <rect x="30" y="216" width="26" height="14" rx="5"/>
    <path d="M272 262 V214 M272 230 H378 V262 M378 230 V214 C378 206 370 202 362 204"/>
    <rect x="280" y="216" width="26" height="14" rx="5"/>
    <ellipse cx="200" cy="262" rx="56" ry="8" stroke="#3DFFA2"/>
  </g>`);

/** Studio d'enregistrement : micro sur pied, enceintes, table de mixage et voyant « en direct ». */
const STUDIO_SVG = decor(`
  <g opacity="0.22">
    <path d="M30 262 V40 H370 V262"/>
    <path d="M30 60 H370"/>
    <path d="M50 80 H90 V120 H50 Z M70 80 V120 M50 100 H90 M310 80 H350 V120 H310 Z M330 80 V120 M310 100 H350"/>
    <rect x="170" y="48" width="60" height="22" rx="4" stroke="#FF4D5E"/>
  </g>
  <g opacity="0.3">
    <path d="M8 262 H392"/>
    <rect x="24" y="170" width="54" height="92" rx="4"/>
    <circle cx="51" cy="198" r="12"/>
    <circle cx="51" cy="238" r="16"/>
    <rect x="322" y="170" width="54" height="92" rx="4"/>
    <circle cx="349" cy="198" r="12"/>
    <circle cx="349" cy="238" r="16"/>
    <path d="M110 228 H290 L300 262 H100 Z"/>
    <path d="M130 240 V252 M150 238 V252 M170 242 V252 M230 240 V252 M250 236 V252 M270 242 V252" stroke="#3DFFA2"/>
  </g>`);

/** Plateau télé : bureau du Flash info, grand écran, deux caméras et des projecteurs. */
const TV_SET_SVG = decor(`
  <g opacity="0.22">
    <rect x="110" y="40" width="180" height="100" rx="4"/>
    <path d="M130 64 H230 M130 84 H270 M130 104 H210" stroke="#FF3DCB"/>
    <path d="M40 30 L70 60 M360 30 L330 60"/>
    <circle cx="70" cy="60" r="8"/>
    <circle cx="330" cy="60" r="8"/>
  </g>
  <g opacity="0.3">
    <path d="M8 262 H392"/>
    <path d="M120 212 H280 L270 262 H130 Z"/>
    <path d="M140 230 H260" stroke="#3DFFA2"/>
    <rect x="22" y="180" width="44" height="28" rx="4"/>
    <path d="M66 188 L78 184 V204 L66 200 M44 208 L30 262 M44 208 V262 M44 208 L58 262"/>
    <rect x="334" y="180" width="44" height="28" rx="4"/>
    <path d="M334 188 L322 184 V204 L334 200 M356 208 L342 262 M356 208 V262 M356 208 L370 262"/>
  </g>`);

/** Tournée mondiale : grande scène, faisceaux de projecteurs, enceintes et le public. */
const WORLD_TOUR_SVG = decor(`
  <g opacity="0.24">
    <path d="M60 40 L120 170 M340 40 L280 170 M200 20 L200 170" stroke="#FF3DCB"/>
    <path d="M30 40 H370"/>
    <circle cx="60" cy="40" r="6" fill="#22E6FF"/>
    <circle cx="200" cy="20" r="6" fill="#22E6FF"/>
    <circle cx="340" cy="40" r="6" fill="#22E6FF"/>
  </g>
  <g opacity="0.32">
    <path d="M8 262 H392"/>
    <path d="M60 196 H340 V212 H60 Z"/>
    <rect x="18" y="150" width="40" height="62" rx="3"/>
    <rect x="342" y="150" width="40" height="62" rx="3"/>
    <circle cx="38" cy="170" r="8"/>
    <circle cx="38" cy="196" r="10"/>
    <circle cx="362" cy="170" r="8"/>
    <circle cx="362" cy="196" r="10"/>
    <path d="M40 262 C40 250 56 250 56 262 M76 262 C76 248 94 248 94 262 M114 262 C114 250 130 250 130 262 M150 262 C150 248 168 248 168 262 M232 262 C232 248 250 248 250 262 M270 262 C270 250 286 250 286 262 M306 262 C306 248 324 248 324 262 M344 262 C344 250 360 250 360 262" stroke="#3DFFA2"/>
  </g>`);

/**
 * Avis de l'URSSOFA (parodie de l'Urssaf, version dodo) : un petit carnet à spirale
 * tamponné, un oreiller et une lune. Dessin original, sans logo ni charte réels.
 */
export const URSSOFA_SVG = `
<svg class="urssaf-svg" viewBox="0 0 220 170" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="110" cy="162" rx="84" ry="6" fill="#000" opacity="0.35"/>
  <path d="M8 138 C8 124 20 120 44 122 L118 124 C142 124 150 132 148 146 C146 158 132 160 110 159 L36 158 C16 158 8 152 8 138 Z" fill="#E9D8FF"/>
  <path d="M22 134 C40 140 90 141 134 136" stroke="#B79CE0" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="60" y="14" width="104" height="120" rx="8" fill="#FFF6E0"/>
  <g fill="none" stroke="#8A9BB8" stroke-width="4" stroke-linecap="round">
    <path d="M76 8 V22 M96 8 V22 M116 8 V22 M136 8 V22 M156 8 V22"/>
  </g>
  <rect x="74" y="32" width="70" height="9" rx="2" fill="#2B1F4A"/>
  <rect x="74" y="50" width="78" height="5" rx="2" fill="#B8A88A"/>
  <rect x="74" y="62" width="64" height="5" rx="2" fill="#B8A88A"/>
  <rect x="74" y="74" width="72" height="5" rx="2" fill="#B8A88A"/>
  <g transform="rotate(-12 112 104)">
    <rect x="62" y="88" width="100" height="32" rx="5" fill="rgb(255 246 224 / 0.85)" stroke="#FF4D5E" stroke-width="4"/>
    <text x="112" y="110" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="800" fill="#FF4D5E" textLength="86" lengthAdjust="spacingAndGlyphs">À RAQUER</text>
  </g>
  <path d="M196 18 C182 20 174 34 178 48 C182 60 196 66 208 62 C196 58 188 46 190 34 C191 26 194 21 196 18 Z" fill="#FFD60A"/>
  <text x="172" y="96" font-family="system-ui, sans-serif" font-size="16" font-weight="800" fill="#8A9BB8">z</text>
  <text x="184" y="82" font-family="system-ui, sans-serif" font-size="21" font-weight="800" fill="#8A9BB8">z</text>
</svg>`;

export const NOUNOURS_ART: ThemeArt = {
  duck: NOUNOURS_SVG,
  golden: TITINE_SVG,
  coin: PIPEAU_COIN_SVG,
  platinum: GOLD_RECORD_SVG,
  defenseIcons: NOUNOURS_ICONS,
  robot: SCREAMING_KID_ICON,
  ransomSymbols: NOUNOURS_SYMBOLS,
  decor: { garage: BEDROOM_SVG, bureau: STUDIO_SVG, tour: TV_SET_SVG, centreMondial: WORLD_TOUR_SVG },
  urssaf: URSSOFA_SVG,
};
