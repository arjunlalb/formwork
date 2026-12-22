/** shadcn/ui "zinc" design tokens. Every colour in the stylesheet is a var(--token) from one of these sets. */

export const LIGHT = `--bg:#fff;--fg:#09090b;--mut:#71717a;--card:#fff;--line:#e4e4e7;--acc:#18181b;--sec:#f4f4f5;--code:#f4f4f5;--ring:#a1a1aa;
--add:#15803d;--addbg:#f0fdf4;--addln:#bbf7d0;--mod:#b45309;--modbg:#fffbeb;--modln:#fde68a;--rem:#dc2626;--rembg:#fef2f2;--remln:#fecaca;
--ok:#16a34a;--warn:#d97706;--bad:#dc2626;--r:8px`;
const DARK = `--bg:#09090b;--fg:#fafafa;--mut:#a1a1aa;--card:#09090b;--line:#27272a;--acc:#fafafa;--sec:#18181b;--code:#18181b;--ring:#52525b;
--add:#4ade80;--addbg:#052e16;--addln:#14532d;--mod:#fbbf24;--modbg:#2a1b05;--modln:#78350f;--rem:#f87171;--rembg:#2c0b0b;--remln:#7f1d1d;
--ok:#4ade80;--warn:#fbbf24;--bad:#f87171`;
const DARK_VARS = `:root[data-theme=dark]{${DARK}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){${DARK}}}`;

/** Applies the tokens: light by default, dark via OS preference or an explicit `data-theme` override. */
export const themeCss = `/* shadcn/ui "zinc" tokens, light + dark */
:root{${LIGHT}}
${DARK_VARS}
:root{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){color-scheme:dark}}`;
