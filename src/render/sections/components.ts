import type { Formwork } from '../../schema/manifest';
import { componentGraph } from '../graph/component-graph';
import type { Ctx } from '../context';
import { esc, idAttr, pill, plainPill } from '../util';

type Component = Formwork['components'][number];
type Edge = Formwork['edges'][number];

function legend({ m }: Ctx): string {
  const noAllowed = m.components.length > 1 && !m.edges.some((e) => e.rule === 'allowed');
  return `<div class="legend"><span>${pill('add')} ${pill('modify')} ${pill('remove')} node colour = change</span><span>solid arrow = allowed edge</span><span style="color:var(--bad)">red dashed ✕ = forbidden edge</span>${noAllowed ? '<span style="color:var(--mod)">no allowed edges declared: intended dependencies are not shown</span>' : ''}</div>`;
}

function componentCard(ctx: Ctx, c: Component): string {
  const stubs = c.stubs.length
    ? `<span>stubs: ${c.stubs.map((f) => ctx.stubLink(f)).join(' ')}</span>`
    : '<span>no interface change</span>';
  return `<div class="card" ${idAttr('c-' + c.id)}>
          <div class="row"><h3>${esc(c.name)}</h3><span class="id">${esc(c.id)}</span>${pill(c.change)}${plainPill(c.kind)}</div>
          <div>${esc(c.responsibility)}</div>
          <div class="meta" style="margin-top:6px"><span><code>${esc(c.location)}</code></span>${stubs}</div></div>`;
}

function edgeRow(ctx: Ctx, e: Edge): string {
  return `<tr ${e.id ? idAttr(e.id) : ''}><td>${ctx.chip(e.from)}</td><td>${esc(e.kind)}</td><td>${ctx.chip(e.to)}</td><td>${pill(e.rule, e.rule === 'forbidden' ? 'forbidden' : 'ok')}</td><td>${esc(e.note ?? '')}${e.id ? ` ${'<span class="id">' + esc(e.id) + '</span>'}` : ''}</td></tr>`;
}

function edgesTable(ctx: Ctx): string {
  const { m } = ctx;
  if (!m.edges.length) return '';
  const forbidden = m.edges.filter((e) => e.rule === 'forbidden').length;
  return `<h3 style="margin-top:18px">Edges ${plainPill(m.edges.length)}</h3><div class="card"><table><tr><th>From</th><th>Kind</th><th>To</th><th>Rule</th><th>Why</th></tr>${m.edges
    .map((e) => edgeRow(ctx, e))
    .join(
      '',
    )}</table><div class="empty" style="margin-top:6px">${forbidden} forbidden edge(s) → architecture/import tests; allowed edges → integration tests.</div></div>`;
}

export function components(ctx: Ctx): string {
  return `<div class="graphbox">${componentGraph(ctx.m)}</div>
    ${legend(ctx)}
    ${ctx.m.components.map((c) => componentCard(ctx, c)).join('')}
    ${edgesTable(ctx)}`;
}
