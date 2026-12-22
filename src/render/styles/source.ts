/** Collapsible stub viewer with line numbers. */
export const sourceCss = `details.stub>summary{cursor:pointer;display:flex;gap:10px;align-items:center;flex-wrap:wrap;list-style:none}
details.stub>summary::-webkit-details-marker{display:none}details.stub>summary::before{content:"▸";color:var(--mut);font-size:11px}details.stub[open]>summary::before{content:"▾"}
pre.src{counter-reset:ln;padding:12px 0}pre.src .ln{display:block;padding:0 14px 0 0;counter-increment:ln}
pre.src .ln::before{content:counter(ln);display:inline-block;width:42px;padding-right:14px;text-align:right;color:var(--mut);opacity:.6;user-select:none}
pre.src .ln:target{background:var(--modbg);box-shadow:inset 2px 0 var(--mod)}`;
