import type { Formwork } from '../../schema/manifest';
import { stateMachineSvg } from '../graph/state-machine';
import type { Ctx } from '../context';
import { esc, idAttr, pill } from '../util';

type StateMachine = Formwork['stateMachines'][number];

function transitionRow(ctx: Ctx, t: StateMachine['transitions'][number]): string {
  return `<tr><td>${esc(t.from)}</td><td>${esc(t.trigger)}</td><td>${esc(t.guard ?? '')}</td><td>${esc(t.to)}</td><td>${t.scenario ? ctx.chip(t.scenario) : ''}</td></tr>`;
}

function stateMachineCard(ctx: Ctx, sm: StateMachine): string {
  return `<div class="card" ${idAttr(sm.id)}><div class="row"><h3>${esc(sm.id)}</h3>${ctx.chip(sm.component)}<span class="meta">initial: <b>${esc(sm.initial)}</b></span></div>
      <div class="graphbox" style="margin-top:8px">${stateMachineSvg(sm)}</div>
      <table><tr><th>From</th><th>Trigger</th><th>Guard</th><th>To</th><th>Scenario</th></tr>${sm.transitions
        .map((t) => transitionRow(ctx, t))
        .join(
          '',
        )}</table><div class="empty" style="margin-top:6px">Anything not listed is disallowed. Each transition → a state-machine test.</div></div>`;
}

export const stateMachines = (ctx: Ctx): string => ctx.m.stateMachines.map((sm) => stateMachineCard(ctx, sm)).join('');

function invariantCard(ctx: Ctx, i: Formwork['invariants'][number]): string {
  return `<div class="card" ${idAttr(i.id)}><div class="row"><span class="id">${esc(i.id)}</span><span class="grow">${esc(i.statement)}</span>${pill('enforced by: ' + i.enforcement, i.enforcement === 'review' ? 'warn' : 'ok')}</div>
      ${i.target ? `<div class="meta">target: <b>${esc(i.target)}</b></div>` : ''}<div class="meta">scope: ${i.scope.length ? ctx.chips(i.scope) : 'whole change'}</div></div>`;
}

export const invariants = (ctx: Ctx): string => ctx.m.invariants.map((i) => invariantCard(ctx, i)).join('');
