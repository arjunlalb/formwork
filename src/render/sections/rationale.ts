import type { Formwork } from '../../schema/manifest';
import type { Ctx } from '../context';
import { esc, idAttr, label, pill } from '../util';

/** Rejected alternatives, or a nudge when a costly-to-reverse decision records none. */
function alternativesBlock(d: Formwork['decisions'][number]): string {
  if (d.alternatives.length) {
    return `${label('Rejected alternatives')}<ul class="tight">${d.alternatives.map((a) => `<li><b>${esc(a.option)}</b> — ${esc(a.rejectedBecause)}</li>`).join('')}</ul>`;
  }
  return d.reversibility === 'costly'
    ? '<div class="meta" style="color:var(--mod)">Costly decision with no alternatives recorded</div>'
    : '';
}

function decisionCard(ctx: Ctx, d: Formwork['decisions'][number]): string {
  return `<div class="card" ${idAttr(d.id)}><div class="row"><span class="id">${esc(d.id)}</span><b class="grow">${esc(d.choice)}</b>${pill(d.reversibility === 'costly' ? 'costly to reverse' : 'easy to reverse', d.reversibility)}</div>
      <div>${esc(d.rationale)}</div>
      ${alternativesBlock(d)}
      ${d.affects.length ? `<div class="meta">affects: ${ctx.chips(d.affects)}</div>` : ''}</div>`;
}
export const decisions = (ctx: Ctx): string => ctx.m.decisions.map((d) => decisionCard(ctx, d)).join('');

function assumptionCard(a: Formwork['assumptions'][number]): string {
  return `<div class="card ${a.status === 'unverified' ? 'focus' : ''}" ${idAttr(a.id)}><div class="row"><span class="id">${esc(a.id)}</span><span class="grow">${esc(a.statement)}</span>${pill(a.status)}</div>${a.evidence ? `<div class="meta">evidence: <code>${esc(a.evidence)}</code></div>` : ''}</div>`;
}
export const assumptions = ({ m }: Ctx): string => m.assumptions.map(assumptionCard).join('');

function riskCard(ctx: Ctx, r: Formwork['risks'][number]): string {
  return `<div class="card" ${r.id ? idAttr(r.id) : ''}><div class="row">${r.id ? `<span class="id">${esc(r.id)}</span>` : ''}<span class="grow">${esc(r.description)}</span>${pill(r.severity + ' severity', r.severity)}</div>${r.relatesTo.length ? `<div class="meta">relates to: ${ctx.chips(r.relatesTo)}</div>` : ''}</div>`;
}
export const risks = (ctx: Ctx): string => ctx.m.risks.map((r) => riskCard(ctx, r)).join('');

function migrationCard(ctx: Ctx, x: Formwork['migrations'][number]): string {
  return `<div class="card bad" ${x.id ? idAttr(x.id) : ''}><div class="row">${x.id ? `<span class="id">${esc(x.id)}</span>` : ''}${pill('breaking', 'bad')}<span class="grow">${esc(x.description)}</span></div><div class="meta">affected: ${x.affectedConsumers.map((c) => `<code>${esc(c)}</code>`).join(' ')}${x.scenario ? ` · tested by ${ctx.chip(x.scenario)}` : ''}</div></div>`;
}
export const migrations = (ctx: Ctx): string => ctx.m.migrations.map((x) => migrationCard(ctx, x)).join('');

function questionCard(q: Formwork['openQuestions'][number]): string {
  const state = q.resolution ? pill('resolved', 'ok') : q.blocking ? pill('blocking', 'blocking') : pill('non-blocking', 'warn');
  return `<div class="card ${q.resolution ? '' : q.blocking ? 'bad' : 'focus'}" ${idAttr(q.id)}><div class="row"><span class="id">${esc(q.id)}</span><span class="grow">${esc(q.question)}</span>${state}</div>${q.resolution ? `<div class="meta">resolution: ${esc(q.resolution)}</div>` : ''}</div>`;
}
export const questions = ({ m }: Ctx): string => m.openQuestions.map(questionCard).join('');
