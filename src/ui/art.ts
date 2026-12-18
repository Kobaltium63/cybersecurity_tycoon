/**
 * Dessins SVG originaux du jeu : le canard, la mini-icône de monnaie, les icônes des
 * défenses et des onglets, et le décor du garage. Aucun emoji, logo ou personnage existant.
 */
import type { DecorId } from '../data/decor.ts';
import type { DefenseId } from '../data/defenses.ts';

export const DUCK_SVG = `
<svg class="duck-svg" viewBox="0 0 200 180" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="100" cy="170" rx="70" ry="7" fill="#000" opacity="0.35"/>
  <path d="M30 98 C22 80 30 68 46 82 C62 95 82 92 102 92 L148 92 C176 92 188 114 180 136 C170 162 132 168 98 168 C60 168 32 158 25 132 C21 117 23 106 30 98 Z" fill="#FFD60A"/>
  <path d="M40 132 C52 152 80 160 112 158 C140 156 164 148 174 132 C168 154 138 164 104 164 C70 164 46 154 40 132 Z" fill="#E0B000"/>
  <path d="M48 104 C60 110 74 110 86 106" stroke="#FFF1A8" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.8"/>
  <path d="M72 120 C88 104 118 106 128 122 C116 140 86 142 72 120 Z" fill="#E8BC00"/>
  <path d="M82 121 C94 113 110 114 118 122" stroke="#C99A00" stroke-width="3" stroke-linecap="round" fill="none"/>
  <circle cx="134" cy="62" r="38" fill="#FFD60A"/>
  <path d="M106 40 C116 28 134 24 148 30" stroke="#FFF1A8" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.8"/>
  <path d="M164 64 C178 56 194 60 197 68 C193 77 178 82 162 77 Z" fill="#FF9F1C"/>
  <path d="M164 72 C176 73 188 72 196 69" stroke="#D97800" stroke-width="2.5" stroke-linecap="round" fill="none"/>
  <circle cx="146" cy="52" r="7" fill="#0A0E1A"/>
  <circle cx="148.5" cy="49.5" r="2.4" fill="#FFFFFF"/>
  <ellipse cx="126" cy="74" rx="8" ry="5" fill="#FF9F1C" opacity="0.35"/>
</svg>`;

/** Canard doré : plus orangé que le canard principal, avec des étincelles. */
export const GOLDEN_DUCK_SVG = `
<svg class="golden-svg" viewBox="0 0 200 180" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="or" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFF3B0"/>
      <stop offset="0.45" stop-color="#FFC21A"/>
      <stop offset="1" stop-color="#E08A00"/>
    </linearGradient>
  </defs>
  <path d="M30 98 C22 80 30 68 46 82 C62 95 82 92 102 92 L148 92 C176 92 188 114 180 136 C170 162 132 168 98 168 C60 168 32 158 25 132 C21 117 23 106 30 98 Z" fill="url(#or)"/>
  <path d="M72 120 C88 104 118 106 128 122 C116 140 86 142 72 120 Z" fill="#D98A00"/>
  <circle cx="134" cy="62" r="38" fill="url(#or)"/>
  <path d="M164 64 C178 56 194 60 197 68 C193 77 178 82 162 77 Z" fill="#FF7A1C"/>
  <circle cx="146" cy="52" r="7" fill="#0A0E1A"/>
  <circle cx="148.5" cy="49.5" r="2.4" fill="#FFFFFF"/>
  <path d="M40 30 L44 42 L56 46 L44 50 L40 62 L36 50 L24 46 L36 42 Z" fill="#FFFFFF"/>
  <path d="M176 112 L179 120 L187 123 L179 126 L176 134 L173 126 L165 123 L173 120 Z" fill="#FFFFFF"/>
  <path d="M96 12 L98.5 19 L105 21.5 L98.5 24 L96 31 L93.5 24 L87 21.5 L93.5 19 Z" fill="#FFF3B0"/>
</svg>`;

export const COIN_SVG = `
<svg class="coin-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 12 C2 9 4 8 6 10 C8 11.5 10 11 12 11 L17 11 C21 11 22 14 21 16.5 C20 19.5 16 20 12 20 C7 20 4 18.5 3.3 15.5 C3 14 3 13 3 12 Z" fill="#FFD60A"/>
  <circle cx="16" cy="7" r="4.6" fill="#FFD60A"/>
  <path d="M19.8 7.2 L23 7.8 L20 9.6 Z" fill="#FF9F1C"/>
  <circle cx="17.2" cy="6" r="1" fill="#0A0E1A"/>
</svg>`;

export const LOCK_SVG = `
<svg class="lock-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <rect x="5" y="11" width="14" height="10" rx="2"/>
  <path d="M8 11 V8 C8 5.5 9.8 4 12 4 C14.2 4 16 5.5 16 8 V11"/>
</svg>`;

export const CHECK_SVG = `
<svg class="check-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M5 12.5 L10 17.5 L19 7"/>
</svg>`;

export const NEXT_SVG = `
<svg class="next-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M9 5 L16 12 L9 19"/>
</svg>`;

/** Petite ampoule du bandeau de mini-infos. */
export const TIP_SVG = `
<svg class="tip-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M9 18 H15 M10 21 H14"/>
  <path d="M12 3 C8.1 3 5.5 5.9 5.5 9.3 C5.5 11.6 6.7 13.3 8.3 14.6 C8.9 15.1 9.2 15.7 9.2 16.4 V18 H14.8 V16.4 C14.8 15.7 15.1 15.1 15.7 14.6 C17.3 13.3 18.5 11.6 18.5 9.3 C18.5 5.9 15.9 3 12 3 Z"/>
</svg>`;

export const icon = (body: string) =>
  `<svg class="icon-svg" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const DEFENSE_ICONS: Record<DefenseId, string> = {
  stagiaire: icon(
    '<circle cx="16" cy="10" r="5"/><path d="M6 28 C6 20 11 18 16 18 C21 18 26 20 26 28"/><rect x="12" y="21" width="8" height="4.5" rx="1"/>',
  ),
  antivirus: icon(
    '<path d="M16 3 L27 7 V15 C27 22 22 27 16 29 C10 27 5 22 5 15 V7 Z"/><path d="M11 16 L15 20 L21 12"/>',
  ),
  pareFeu: icon(
    '<rect x="4" y="8" width="24" height="18" rx="1"/><path d="M4 14 H28 M4 20 H28 M12 8 V14 M20 8 V14 M8 14 V20 M16 14 V20 M24 14 V20 M12 20 V26 M20 20 V26"/>',
  ),
  analysteSoc: icon(
    '<rect x="3" y="5" width="26" height="17" rx="2"/><path d="M12 27 H20 M16 22 V27"/><path d="M7 14 H11 L13 9 L16 18 L18 12 L20 14 H25"/>',
  ),
  pentester: icon(
    '<circle cx="13" cy="13" r="8"/><path d="M19 19 L28 28"/><circle cx="13" cy="11.5" r="2"/><path d="M13 13.5 V16.5"/>',
  ),
  honeypot: icon(
    '<rect x="8" y="5" width="16" height="4" rx="1"/><path d="M9 9 H23 C25 12 26 16 26 20 C26 25 22 28 16 28 C10 28 6 25 6 20 C6 16 7 12 9 9 Z"/><path d="M14 9 V13 C14 15 12 15 12 13"/><path d="M10 19 H22"/>',
  ),
  iaDetection: icon(
    '<rect x="8" y="8" width="16" height="16" rx="2"/><path d="M12 4 V8 M16 4 V8 M20 4 V8 M12 24 V28 M16 24 V28 M20 24 V28 M4 12 H8 M4 16 H8 M4 20 H8 M24 12 H28 M24 16 H28 M24 20 H28"/><path d="M11 16 C13 13 19 13 21 16 C19 19 13 19 11 16 Z"/><circle cx="16" cy="16" r="1.2"/>',
  ),
  datacenter: icon(
    '<rect x="5" y="5" width="22" height="14" rx="7"/><path d="M10 10 H15 M10 14 H15"/><circle cx="21" cy="12" r="1.5"/><path d="M3 25 C6 23 8 23 11 25 C14 27 16 27 19 25 C22 23 24 23 27 25 C28 25.6 29 26 29 26"/><circle cx="26" cy="2.5" r="1"/>',
  ),
  // Un satellite : panneaux solaires et ondes.
  satellite: icon(
    '<rect x="12.5" y="13" width="7" height="7" rx="1"/><rect x="2.5" y="13.5" width="7" height="6"/><rect x="22.5" y="13.5" width="7" height="6"/><path d="M9.5 16.5 H12.5 M19.5 16.5 H22.5 M6 13.5 V19.5 M26 13.5 V19.5 M16 13 V10"/><path d="M12.5 7 C14.5 5.3 17.5 5.3 19.5 7 M9.5 4 C13.5 0.8 18.5 0.8 22.5 4"/><path d="M14 20 L12 28 H20 L18 20"/>',
  ),
  // Ordinateur quantique : un atome stylisé.
  quantique: icon(
    '<circle cx="16" cy="16" r="2.2"/><ellipse cx="16" cy="16" rx="13" ry="5"/><ellipse cx="16" cy="16" rx="13" ry="5" transform="rotate(60 16 16)"/><ellipse cx="16" cy="16" rx="13" ry="5" transform="rotate(-60 16 16)"/>',
  ),
  // Alliance mondiale : un globe relié à deux partenaires.
  alliance: icon(
    '<circle cx="16" cy="18" r="9.5"/><path d="M6.5 18 H25.5 M16 8.5 C12 11.5 12 24.5 16 27.5 M16 8.5 C20 11.5 20 24.5 16 27.5"/><circle cx="4.5" cy="5" r="2.5"/><circle cx="27.5" cy="5" r="2.5"/><path d="M7 5 H25 M6.3 7 L9.5 10.5 M25.7 7 L22.5 10.5"/>',
  ),
  // Base lunaire : un dôme sur le sol lunaire, et le croissant de Lune.
  // Station martienne : une planète et son drapeau.
  stationMartienne: icon(
    '<circle cx="16" cy="20" r="9"/><path d="M16 11 V2.5 L22.5 4.8 L16 7"/><circle cx="12.5" cy="19" r="2"/><circle cx="19.5" cy="23.5" r="1.4"/>',
  ),
  // Bouclier solaire : le Soleil et un bouclier.
  bouclierSolaire: icon(
    '<circle cx="10" cy="10" r="4"/><path d="M10 1.5 V3.5 M10 16.5 V18.5 M1.5 10 H3.5 M16.5 10 H18.5 M4 4 L5.4 5.4 M14.6 5.4 L16 4 M4 16 L5.4 14.6"/><path d="M22 13 L29.5 15.5 V20.5 C29.5 25 26.5 28 22 29.5 C17.5 28 14.5 25 14.5 20.5 V15.5 Z"/>',
  ),
  // Sphère de Dyson : une étoile dans une coque.
  sphereDyson: icon(
    '<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="3.5"/><path d="M4 16 H12.5 M19.5 16 H28 M16 4 V12.5 M16 19.5 V28"/><path d="M7.5 7.5 C12 11 20 11 24.5 7.5 M7.5 24.5 C12 21 20 21 24.5 24.5"/>',
  ),
  // Trou noir : le disque de matière qui tourne autour.
  trouNoir: icon(
    '<circle cx="16" cy="16" r="4.5"/><ellipse cx="16" cy="16" rx="13.5" ry="5" transform="rotate(-20 16 16)"/><path d="M5 9 C8 4.5 14 3 19 4.5 M27 23 C24 27.5 18 29 13 27.5"/>',
  ),
  baseLunaire: icon(
    '<path d="M2.5 27.5 C10 24.5 22 24.5 29.5 27.5"/><path d="M7.5 25.3 C7.5 19.5 11.2 16 16 16 C20.8 16 24.5 19.5 24.5 25.3"/><path d="M16 16 V11.5 M13.5 11.5 H18.5 M13 25 V21.5 H16.5 V25"/><path d="M24 2.5 A5.5 5.5 0 1 0 30 9.5 A4.2 4.2 0 1 1 24 2.5 Z"/>',
  ),
};

/** Robot du mini-jeu DDoS. */
export const ROBOT_ICON = icon('<rect x="7" y="10" width="18" height="14" rx="3"/><path d="M16 10 V5 M13 5 H19"/><circle cx="12.5" cy="16" r="1.8"/><circle cx="19.5" cy="16" r="1.8"/><path d="M12 21 H20 M4 15 V19 M28 15 V19"/>');

/** Alerte : un triangle avec un point d'exclamation. */
export const ALERT_ICON = icon('<path d="M16 4 L29 27 H3 Z"/><path d="M16 12 V19 M16 23 V23.5"/>');

/** Symboles du mini-jeu rançongiciel (dans l'ordre des noms de fr.ts). */
export const RANSOM_SYMBOLS: readonly string[] = [
  icon('<rect x="7" y="14" width="18" height="13" rx="2"/><path d="M11 14 V10 C11 7 13.2 5 16 5 C18.8 5 21 7 21 10 V14"/><path d="M16 19 V22"/>'),
  icon('<circle cx="10" cy="16" r="5"/><path d="M15 16 H28 M24 16 V21 M28 16 V20"/>'),
  icon('<path d="M16 3 L27 7 V15 C27 22 22 27 16 29 C10 27 5 22 5 15 V7 Z"/>'),
  icon('<path d="M5 5 H23 L27 9 V27 H5 Z"/><rect x="10" y="5" width="11" height="7"/><rect x="9" y="17" width="14" height="10"/>'),
  icon('<path d="M9 24 C5 24 3 21 3 18 C3 15 5.5 12.5 9 12.8 C10 8.5 13.5 6 17.5 6 C22.5 6 26 9.8 26 14.5 C28.5 15 30 17 30 19.5 C30 22 28 24 25 24 Z"/>'),
  icon('<path d="M5 17 C4 13 6 12 9 14 C11 15.5 13 15 16 15 L22 15 C27 15 28.5 19 27.5 22 C26 26 21 27 16 27 C10 27 6 25 5.2 21 C5 19.5 5 18 5 17 Z"/><circle cx="21" cy="9.5" r="5"/><path d="M25.5 9.5 L30 10.5 L26 12.5"/>'),
];

/** Icône des améliorations de clic : un curseur de souris. */
export const CLICK_ICON = icon('<path d="M9 4 L9 25 L14 20 L18 28 L21.5 26.5 L17.5 18.5 L24 18.5 Z"/>');

/** Icône des améliorations de fin de partie : la Terre sous un bouclier. */
export const GLOBAL_ICON = icon('<path d="M16 3 L27 7 V15 C27 22 22 27 16 29 C10 27 5 22 5 15 V7 Z"/><circle cx="16" cy="15.5" r="6"/><path d="M10 15.5 H22 M16 9.5 C13.5 11.5 13.5 19.5 16 21.5 M16 9.5 C18.5 11.5 18.5 19.5 16 21.5"/>');

/** Icône des succès : une médaille. */
export const MEDAL_ICON = icon('<circle cx="16" cy="19" r="8"/><path d="M11 12 L7 3 H13 L16 10 M21 12 L25 3 H19 L16 10"/><path d="M16 15 L17.3 17.6 L20 18 L18 19.9 L18.5 22.6 L16 21.3 L13.5 22.6 L14 19.9 L12 18 L14.7 17.6 Z"/>');

const tabIcon = (body: string) =>
  `<svg class="tab-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const TAB_ICONS = {
  defenses: tabIcon('<path d="M12 2.5 L20 5.5 V11.5 C20 16.5 16.5 20 12 21.5 C7.5 20 4 16.5 4 11.5 V5.5 Z"/>'),
  upgrades: tabIcon('<circle cx="12" cy="12" r="9"/><path d="M12 16.5 V8 M8 11.5 L12 7.5 L16 11.5"/>'),
  contracts: tabIcon('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4 V2.5 H15 V4 M8.5 10 H15.5 M8.5 14 H15.5 M8.5 18 H12.5"/>'),
  prestige: tabIcon('<path d="M12 3 L20 9.5 L12 21 L4 9.5 Z"/><path d="M4 9.5 H20 M9 9.5 L12 21 L15 9.5 M8.5 4 L9 9.5 M15.5 4 L15 9.5"/>'),
  more: tabIcon('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
} as const;

/** Décor du garage, derrière le canard : porte de garage, établi et vieux PC. */
export const GARAGE_SVG = `
<svg class="decor-svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#22E6FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <g opacity="0.22">
    <path d="M60 260 V70 L200 30 L340 70 V260"/>
    <path d="M90 260 V96 H310 V260"/>
    <path d="M90 124 H310 M90 152 H310 M90 180 H310 M90 208 H310 M90 236 H310"/>
  </g>
  <g opacity="0.3">
    <path d="M8 262 H392"/>
    <rect x="300" y="186" width="70" height="46" rx="6"/>
    <rect x="309" y="194" width="52" height="30" rx="3"/>
    <path d="M318 232 L312 248 H358 L352 232"/>
    <path d="M318 206 H330 M318 214 H344" stroke="#3DFFA2"/>
    <path d="M24 248 H86 M30 248 V262 M80 248 V262"/>
    <rect x="34" y="230" width="20" height="18" rx="2"/>
  </g>
</svg>`;

/** Canard de platine : la monnaie de prestige, argentée avec un reflet magenta. */
export const PLATINUM_SVG = `
<svg class="platinum-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 12 C2 9 4 8 6 10 C8 11.5 10 11 12 11 L17 11 C21 11 22 14 21 16.5 C20 19.5 16 20 12 20 C7 20 4 18.5 3.3 15.5 C3 14 3 13 3 12 Z" fill="#DDE3EE"/>
  <path d="M4.5 16 C6.5 18.6 10 19.2 13 19.1 C16 19 18.8 18.2 20.4 16.4 C19.4 18.8 16 19.8 12.2 19.8 C8.4 19.8 5.6 18.6 4.5 16 Z" fill="#B8C1D6"/>
  <circle cx="16" cy="7" r="4.6" fill="#EEF2F8"/>
  <path d="M13.2 4.6 C14.2 3.6 15.6 3.3 16.8 3.6" stroke="#FFFFFF" stroke-width="1" stroke-linecap="round" fill="none"/>
  <path d="M19.8 7.2 L23 7.8 L20 9.6 Z" fill="#FF3DCB"/>
  <circle cx="17.2" cy="6" r="1" fill="#0A0E1A"/>
</svg>`;

export const decor = (body: string) => `
<svg class="decor-svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#22E6FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

/** Bureau : une baie vitrée sur la ville, deux bureaux et des écrans. */
export const OFFICE_SVG = decor(`
  <g opacity="0.22">
    <path d="M30 262 V40 H370 V262"/>
    <path d="M30 70 H370 M115 40 V170 M200 40 V170 M285 40 V170 M30 170 H370"/>
    <path d="M45 170 V130 H70 V170 M80 170 V110 H100 V170 M130 170 V120 H160 V170 M215 170 V95 H240 V170 M300 170 V125 H330 V170"/>
  </g>
  <g opacity="0.3">
    <path d="M8 262 H392"/>
    <path d="M20 222 H120 M30 222 V262 M110 222 V262"/>
    <rect x="40" y="190" width="40" height="28" rx="3"/>
    <path d="M60 218 V222"/>
    <path d="M280 222 H380 M290 222 V262 M370 222 V262"/>
    <rect x="300" y="186" width="34" height="32" rx="3"/>
    <rect x="338" y="186" width="34" height="32" rx="3"/>
    <path d="M308 196 H326 M308 204 H320 M346 196 H364" stroke="#3DFFA2"/>
    <path d="M150 262 V236 C150 228 160 224 168 228 M250 262 V236 C250 228 240 224 232 228"/>
  </g>`);

/** Tour : un gratte-ciel vu de l'intérieur, avec un mur d'écrans de supervision. */
export const TOWER_SVG = decor(`
  <g opacity="0.22">
    <path d="M120 262 V20 H280 V262"/>
    <path d="M120 50 H280 M120 80 H280 M120 110 H280 M120 140 H280 M120 170 H280 M120 200 H280 M120 230 H280"/>
    <path d="M160 20 V262 M200 20 V262 M240 20 V262"/>
    <path d="M200 20 V4 M192 4 H208"/>
    <path d="M20 262 V150 H70 V262 M330 262 V120 H385 V262"/>
  </g>
  <g opacity="0.32">
    <path d="M8 262 H392"/>
    <rect x="20" y="168" width="40" height="26" rx="2"/>
    <rect x="64" y="168" width="40" height="26" rx="2"/>
    <rect x="296" y="168" width="40" height="26" rx="2"/>
    <rect x="340" y="168" width="40" height="26" rx="2"/>
    <path d="M28 186 L36 178 L44 184 L52 174" stroke="#3DFFA2"/>
    <path d="M304 182 H328 M348 176 H372 M348 184 H364" stroke="#3DFFA2"/>
    <path d="M30 230 H370 M40 230 V262 M360 230 V262"/>
  </g>`);

/** Centre mondial : un globe entouré d'un anneau de satellites, au-dessus d'une grande salle. */
export const WORLD_SVG = decor(`
  <g opacity="0.24">
    <circle cx="200" cy="110" r="78"/>
    <ellipse cx="200" cy="110" rx="34" ry="78"/>
    <path d="M122 110 H278 M132 72 H268 M132 148 H268"/>
    <ellipse cx="200" cy="110" rx="130" ry="30" stroke="#FF3DCB" transform="rotate(-12 200 110)"/>
  </g>
  <g opacity="0.34">
    <circle cx="80" cy="128" r="4" fill="#22E6FF"/>
    <circle cx="322" cy="88" r="4" fill="#22E6FF"/>
    <path d="M8 262 H392"/>
    <path d="M20 232 H380 M30 232 V262 M370 232 V262"/>
    <rect x="24" y="204" width="48" height="24" rx="2"/>
    <rect x="328" y="204" width="48" height="24" rx="2"/>
    <path d="M32 220 L42 212 L52 218 L62 208 M336 216 H366" stroke="#3DFFA2"/>
  </g>`);

/**
 * Avis de contrôle de l'URSSOUF (parodie) : un formulaire tamponné, une loupe et un petit
 * canard inquiet. Dessin original, sans logo ni charte d'un organisme réel.
 */
export const URSSAF_SVG = `
<svg class="urssaf-svg" viewBox="0 0 220 170" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="110" cy="162" rx="80" ry="6" fill="#000" opacity="0.35"/>
  <path d="M48 12 H140 L162 34 V152 H48 Z" fill="#E6F1FF"/>
  <path d="M140 12 V34 H162 Z" fill="#B8C6DE"/>
  <rect x="60" y="24" width="64" height="10" rx="2" fill="#121A2E"/>
  <rect x="60" y="44" width="88" height="5" rx="2" fill="#8A9BB8"/>
  <rect x="60" y="56" width="76" height="5" rx="2" fill="#8A9BB8"/>
  <rect x="60" y="68" width="84" height="5" rx="2" fill="#8A9BB8"/>
  <rect x="60" y="80" width="58" height="5" rx="2" fill="#8A9BB8"/>
  <rect x="60" y="128" width="40" height="4" rx="2" fill="#8A9BB8"/>
  <path d="M106 138 C114 128 120 142 128 132 C134 126 138 136 146 130" stroke="#121A2E" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <g transform="rotate(-14 104 106)">
    <rect x="54" y="90" width="102" height="32" rx="5" fill="rgb(230 241 255 / 0.85)" stroke="#FF4D5E" stroke-width="4"/>
    <text x="105" y="112" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="800" fill="#FF4D5E" textLength="88" lengthAdjust="spacingAndGlyphs">CONTRÔLÉ</text>
  </g>
  <circle cx="176" cy="66" r="20" fill="rgb(34 230 255 / 0.15)" stroke="#22E6FF" stroke-width="6"/>
  <path d="M190 81 L206 100" stroke="#22E6FF" stroke-width="8" stroke-linecap="round"/>
  <path d="M10 150 C6 140 10 134 18 141 C26 147 34 146 42 146 C54 146 58 156 54 162 H16 C12 160 10 156 10 150 Z" fill="#FFD60A"/>
  <circle cx="40" cy="132" r="12" fill="#FFD60A"/>
  <path d="M50 133 C56 130 62 132 63 135 C61 138 56 140 50 138 Z" fill="#FF9F1C"/>
  <circle cx="44" cy="129" r="2.6" fill="#0A0E1A"/>
  <path d="M32 120 C30 116 30 112 32 110 M38 118 C38 114 39 111 41 109" stroke="#8A9BB8" stroke-width="2" fill="none" stroke-linecap="round"/>
</svg>`;

/**
 * Dessins qui changent avec le thème (voir theme.ts). Les autres (cadenas, coche, onglets…)
 * sont communs aux deux thèmes.
 */
export interface ThemeArt {
  /** Le personnage à cliquer (classe duck-svg). */
  duck: string;
  /** Le bonus qui traverse l'écran (classe golden-svg). */
  golden: string;
  /** La petite icône de monnaie (classe coin-svg). */
  coin: string;
  /** La monnaie de prestige (classe platinum-svg). */
  platinum: string;
  defenseIcons: Record<DefenseId, string>;
  /** Cible du mini-jeu DDoS. */
  robot: string;
  /** Six symboles du mini-jeu rançongiciel, dans l'ordre des noms des textes. */
  ransomSymbols: readonly string[];
  decor: Record<DecorId, string>;
  /** Avis de contrôle de l'URSSOUF, parodie de l'Urssaf (classe urssaf-svg). */
  urssaf: string;
}

/** Le thème d'origine : canards et cybersécurité. */
export const CYBER_ART: ThemeArt = {
  duck: DUCK_SVG,
  golden: GOLDEN_DUCK_SVG,
  coin: COIN_SVG,
  platinum: PLATINUM_SVG,
  defenseIcons: DEFENSE_ICONS,
  robot: ROBOT_ICON,
  ransomSymbols: RANSOM_SYMBOLS,
  decor: { garage: GARAGE_SVG, bureau: OFFICE_SVG, tour: TOWER_SVG, centreMondial: WORLD_SVG },
  urssaf: URSSAF_SVG,
};
