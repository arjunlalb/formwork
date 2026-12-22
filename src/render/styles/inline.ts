/** Pills (colour families p-*), id chips and flex rows. */
export const inlineCss = `.pill{display:inline-flex;align-items:center;font-size:12px;font-weight:500;line-height:1;border-radius:6px;padding:4px 8px;border:1px solid var(--line);white-space:nowrap;color:var(--fg)}
h2 .pill{font-size:11px;padding:3px 7px;color:var(--mut);background:var(--sec);border-color:transparent;font-variant-numeric:tabular-nums}
.p-add,.p-ok,.p-verified,.p-easy,.p-low{color:var(--add);background:var(--addbg);border-color:var(--addln)}
.p-modify,.p-warn,.p-medium,.p-unverified,.p-costly,.p-edge{color:var(--mod);background:var(--modbg);border-color:var(--modln)}
.p-remove,.p-bad,.p-high,.p-forbidden,.p-error,.p-blocking{color:var(--rem);background:var(--rembg);border-color:var(--remln)}
.p-draft,.p-in-review{background:var(--sec);border-color:transparent}
.id{display:inline-flex;white-space:nowrap;font:12px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--mut);text-decoration:none;border-radius:5px;padding:2px 6px;background:var(--sec)}
a.id:hover{color:var(--fg);background:var(--line)}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.row .grow{flex:1;min-width:0}`;
