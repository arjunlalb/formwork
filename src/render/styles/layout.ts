/** Page grid, sticky side nav and main column. */
export const layoutCss = `.wrap{display:grid;grid-template-columns:220px minmax(0,1fr);gap:48px;max-width:1120px;margin:0 auto;padding:40px 24px 80px}
nav{position:sticky;top:32px;align-self:start;font-size:13px;border-right:1px solid var(--line);padding-right:16px}
nav .t{font-weight:600;margin-bottom:12px;font-size:14px}
nav a{display:flex;justify-content:space-between;color:var(--mut);text-decoration:none;padding:5px 8px;margin:0 -8px;border-radius:6px}
nav a:hover{background:var(--sec);color:var(--fg)}nav .cnt{font-variant-numeric:tabular-nums;opacity:.8}
main{min-width:0}`;
