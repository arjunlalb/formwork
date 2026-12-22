import { MAX_SCENARIOS_PER_CONTRACT } from '../../schema/contracts';
import type { Formwork } from '../../schema/manifest';
import { colorizeTs, extractStub } from '../highlight';
import type { Ctx } from '../context';
import { esc, idAttr, label, list, pill, plainPill } from '../util';

type Contract = Formwork['contracts'][number];
type Scenario = Contract['scenarios'][number];

/** Numbered guarantees (G1..), each with the scenarios that demonstrate it. */
function guaranteeList(ctx: Ctx, c: Contract): string {
  if (!c.guarantees.length) return '';
  const tracked = c.scenarios.some((s) => s.covers !== undefined);
  const items = c.guarantees.map((g, k) => {
    const by = c.scenarios.filter((s) => s.covers?.includes(k + 1));
    const cov = by.length
      ? `<span class="cov">${ctx.chips(by.map((s) => s.id))}</span>`
      : tracked
        ? '<span class="pill p-medium">no scenario</span>'
        : '';
    return `<li><span class="gn">G${k + 1}</span><span class="grow">${esc(g)}</span>${cov}</li>`;
  });
  return `${label('Guarantees (pre/post-conditions)')}<ol class="g">${items.join('')}</ol>`;
}

function errorsTable(c: Contract): string {
  if (!c.errors.length) return '';
  return `${label('Declared errors')}<table><tr><th>Condition</th><th>Behaviour</th></tr>${c.errors.map((e) => `<tr><td>${esc(e.condition)}</td><td>${esc(e.behavior)}</td></tr>`).join('')}</table>`;
}

function sideEffects(c: Contract): string {
  return c.sideEffects.length ? `${label('Non-obvious side effects')}${list(c.sideEffects)}` : '';
}

function scenarioCard(s: Scenario): string {
  const covers = s.covers?.length
    ? `<span class="pill" title="guarantees this scenario demonstrates">covers ${s.covers.map((n) => 'G' + n).join(' ')}</span>`
    : '';
  return `<div class="card" style="margin:6px 0" ${idAttr(s.id)}><div class="row"><span class="id">${esc(s.id)}</span><b>${esc(s.name)}</b><span class="grow"></span>${pill(s.kind, s.kind === 'happy' ? 'ok' : s.kind)} ${plainPill(s.level + ' test')}${covers}${s.priority ? pill(s.priority + ' priority', s.priority) : ''}</div>
                    <div class="gwt"><b>Given</b><div>${esc(s.given)}</div><b>When</b><div>${esc(s.when)}</div><b>Then</b><div>${esc(s.then)}</div></div></div>`;
}

function scenarioList(c: Contract): string {
  return `${label(`Scenarios ${plainPill(`${c.scenarios.length}/${MAX_SCENARIOS_PER_CONTRACT}`)}`)}
          ${c.scenarios.length ? c.scenarios.map(scenarioCard).join('') : '<div class="empty">none</div>'}`;
}

function contractCard(ctx: Ctx, c: Contract): string {
  const comp = ctx.m.components.find((x) => x.id === c.component);
  const src = ctx.readStub(c.stub.file);
  const decl = src ? extractStub(src, c.stub.symbol) : null;
  return `<div class="card" ${c.id ? idAttr(c.id) : ''}>
          <div class="row"><h3>${esc(c.stub.symbol)}</h3>${c.id ? `<span class="id">${esc(c.id)}</span>` : ''}<span class="grow"></span>${ctx.chip(c.component)} <span class="meta">${esc(comp?.name ?? '')}</span></div>
          <div class="meta">${ctx.stubLink(c.stub.file, c.stub.symbol, c.stub.file + ' → ' + c.stub.symbol)}</div>
          ${decl ? `<pre>${colorizeTs(decl)}</pre>` : `<div class="empty">stub source not available</div>`}
          ${guaranteeList(ctx, c)}
          ${errorsTable(c)}
          ${sideEffects(c)}
          ${scenarioList(c)}</div>`;
}

export function contracts(ctx: Ctx): string {
  return ctx.m.contracts.length ? ctx.m.contracts.map((c) => contractCard(ctx, c)).join('') : '<div class="empty">No contracts.</div>';
}
