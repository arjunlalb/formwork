/**
 * Renders a validated manifest as ONE self-contained HTML file (no JS framework, no network, inline CSS + SVG).
 * Pure function of (manifest, stub sources): safe to regenerate on every change and attach to a PR.
 *
 * Layout: util/highlight (helpers) → graph/ (SVG nodes, edges, layout) → sections/ (one function per card/section)
 * → page.ts (nav, theme, assembly). `context.ts` holds the shared per-render state.
 */
export { renderHtml } from './page';
export { colorizeTs, extractStub } from './highlight';
export type { RenderOptions } from './context';
