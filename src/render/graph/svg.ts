/** Shared SVG building blocks for both graph kinds. */

/** Arrowhead marker; `bad` selects the forbidden-edge colour. */
export const arrowMarker = (id: 'arrow' | 'arrow-bad'): string =>
  `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="${id === 'arrow' ? 'ah' : 'ah-bad'}"/></marker>`;

export interface Point {
  x: number;
  y: number;
}
