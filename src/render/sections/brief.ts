import type { Ctx } from '../context';
import { esc, label, list, pill } from '../util';

export function brief({ m }: Ctx): string {
  return `<div class="card brief">
      <div>${esc(m.reviewBrief.summary)}</div>
      <div class="lbl-s">Judge these</div><ol>${m.reviewBrief.judge.map((j) => `<li>${esc(j)}</li>`).join('')}</ol>
      ${m.reviewBrief.blastRadius ? `<div class="lbl-s">Blast radius</div><div>${esc(m.reviewBrief.blastRadius)}</div>` : ''}
      <div class="lbl-s">Intent</div><div>${esc(m.intent)}</div></div>`;
}

export function scope({ m }: Ctx): string {
  return `<div class="card">${label('In scope', 'margin-top:0')}${list(m.scope.in)}${label('Out of scope (needs its own manifest)')}${m.scope.out.length ? list(m.scope.out) : '<div class="empty">nothing declared</div>'}</div>`;
}

// ---------- "Needs your attention" ----------

const unfocusedAssumptions = ({ m, unverified }: Ctx) => unverified.filter((a) => !m.reviewFocus.some((f) => f.target === a.id));

function focusCard(ctx: Ctx, f: Ctx['m']['reviewFocus'][number]): string {
  const conf = f.confidence === 'low' ? 'high' : f.confidence === 'high' ? 'low' : 'medium';
  return `<div class="card focus"><div class="row">${ctx.chip(f.target)} <span class="grow">${esc(ctx.ix.get(f.target)?.label ?? '')}</span> ${pill(f.confidence + ' confidence', conf)}</div><div>${esc(f.concern)}</div></div>`;
}

function unverifiedCard(ctx: Ctx, a: Ctx['unverified'][number]): string {
  return `<div class="card focus"><div class="row">${ctx.chip(a.id)} ${pill('unverified assumption', 'unverified')}</div><div>${esc(a.statement)}</div></div>`;
}

function blockingCard(ctx: Ctx, q: Ctx['blocking'][number]): string {
  return `<div class="card bad"><div class="row">${ctx.chip(q.id)} ${pill('blocking question', 'blocking')}</div><div>${esc(q.question)}</div></div>`;
}

export function attentionCount(ctx: Ctx): number {
  return ctx.m.reviewFocus.length + unfocusedAssumptions(ctx).length + ctx.blocking.length;
}

export function attention(ctx: Ctx): string {
  return (
    ctx.m.reviewFocus.map((f) => focusCard(ctx, f)).join('') +
    unfocusedAssumptions(ctx)
      .map((a) => unverifiedCard(ctx, a))
      .join('') +
    ctx.blocking.map((q) => blockingCard(ctx, q)).join('')
  );
}
