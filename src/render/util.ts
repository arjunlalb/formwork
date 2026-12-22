/** Tiny HTML string helpers shared by every render component. */

export const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** A coloured badge. `cls` picks the colour family (p-<cls>); defaults to the value itself. */
export const pill = (v: string, cls = v): string => `<span class="pill p-${esc(cls)}">${esc(v)}</span>`;

/** A neutral count/label badge with no colour family. */
export const plainPill = (v: string | number): string => `<span class="pill">${esc(v)}</span>`;

/** `<span class="id">` label (not a link). */
export const idTag = (id: string): string => `<span class="id">${esc(id)}</span>`;

export const list = (items: string[]): string =>
  items.length ? `<ul class="tight">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '';

/** `id="..."` attribute so other chips can link to an element. */
export const idAttr = (id: string): string => `id="${esc(id)}"`;

export const slug = (f: string): string => f.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** `<div class="lbl-s">` small-caps style sub-heading inside a card. */
export const label = (text: string, style = ''): string => `<div class="lbl-s"${style ? ` style="${style}"` : ''}>${text}</div>`;
