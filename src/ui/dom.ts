/** Petits outils pour construire la page sans framework. */

type AttrValue = string | number | boolean | undefined | null;
export type Attrs = Record<string, AttrValue>;

/**
 * Crée un élément. Le texte passe toujours par textContent : aucune donnée n'est
 * jamais insérée comme HTML.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = String(value);
    else if (key === 'text') node.textContent = String(value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children) node.append(child);
  return node;
}

/**
 * Transforme un dessin SVG du jeu en élément. Réservé aux dessins écrits dans
 * src/ui/art.ts : jamais à des données venant du joueur ou d'une sauvegarde.
 */
export function svgArt(markup: string): SVGElement {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  const svg = template.content.firstElementChild;
  if (!(svg instanceof SVGElement)) throw new Error('Dessin SVG invalide');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  return svg;
}

/** Met à jour un texte seulement s'il a changé, pour éviter un travail inutile du navigateur. */
export function setText(node: Node, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

export function setAttr(node: Element, name: string, value: string): void {
  if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

export function toggleClass(node: Element, name: string, on: boolean): void {
  if (node.classList.contains(name) !== on) node.classList.toggle(name, on);
}
