/** Floating light/dark switch (bottom-left). */
export const themeToggleCss = `.theme{position:fixed;bottom:16px;left:16px;z-index:10;display:inline-flex;align-items:center;gap:6px;font:500 12px ui-sans-serif,system-ui,sans-serif;color:var(--fg);background:var(--card);border:1px solid var(--line);border-radius:6px;padding:6px 10px;cursor:pointer}
.theme:hover{background:var(--sec)}.theme:focus-visible{outline:2px solid var(--ring);outline-offset:2px}
.theme svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.theme .i-sun{display:none}:root[data-theme=dark] .theme .i-sun{display:block}:root[data-theme=dark] .theme .i-moon{display:none}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .theme .i-sun{display:block}:root:not([data-theme=light]) .theme .i-moon{display:none}}`;
