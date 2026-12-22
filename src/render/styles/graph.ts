/** SVG graphs (nodes, edges, markers) and their legend. */
export const graphCss = `.graphbox{overflow:auto;margin-right:min(0px,calc((1120px - 100vw) / 2 + 16px));background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:8px;
background-image:radial-gradient(var(--line) 1px,transparent 1px);background-size:16px 16px}
svg.graph{display:block;max-width:none;height:auto}svg text{font:12px ui-sans-serif,system-ui,sans-serif;fill:var(--fg)}
svg .sub,svg .lbl{fill:var(--mut);font-size:11px}svg .lbl{paint-order:stroke;stroke:var(--card);stroke-width:4px}svg .nm{font-weight:600;font-size:13px}
.node rect{fill:var(--card);stroke:var(--line);stroke-width:1.25}
.node.ch-add rect{fill:var(--addbg);stroke:var(--addln)}.node.ch-modify rect{fill:var(--modbg);stroke:var(--modln)}
.node.ch-remove rect{fill:var(--rembg);stroke:var(--remln);stroke-dasharray:4 3}
.node.initial rect{stroke:var(--fg);stroke-width:1.75}
svg a{cursor:pointer}svg a:hover .node rect{stroke:var(--ring);stroke-width:2}
.edge path{fill:none;stroke:var(--mut);stroke-width:1.4}.edge rect{fill:var(--card);stroke:var(--line)}
.edge.forbidden path{stroke:var(--bad);stroke-dasharray:5 4}.edge.forbidden text{fill:var(--bad)}
.ah{fill:var(--mut)}.ah-bad{fill:var(--bad)}
.legend{font-size:12px;color:var(--mut);margin:10px 2px;display:flex;gap:16px;flex-wrap:wrap;align-items:center}`;
