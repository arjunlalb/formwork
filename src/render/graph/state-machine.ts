import type { Formwork } from '../../schema/manifest';
import { esc } from '../util';
import { arrowMarker, type Point } from './svg';

type StateMachine = Formwork['stateMachines'][number];
const NW = 104,
  NH = 30;

/** Position of state `i` of `n` on a circle starting at 12 o'clock. */
function statePoint(i: number, n: number, R: number, cx: number, cy: number): Point {
  const t = (2 * Math.PI * i) / n - Math.PI / 2;
  return { x: cx + R * Math.cos(t), y: cy + R * Math.sin(t) };
}

/** Moves `q` along the line to `o` until it sits on the node rectangle's border. */
function trimToBox(q: Point, o: Point): Point {
  const vx = o.x - q.x,
    vy = o.y - q.y;
  const k = Math.min(NW / 2 / Math.abs(vx || 1e-6), NH / 2 / Math.abs(vy || 1e-6));
  return { x: q.x + vx * k, y: q.y + vy * k };
}

function selfLoop(a: Point, trigger: string): string {
  return `<g class="edge allowed"><path d="M${a.x - 14},${a.y - NH / 2} c-10,-34 38,-34 28,0" marker-end="url(#arrow)"/><text x="${a.x}" y="${a.y - NH / 2 - 30}" text-anchor="middle" class="lbl">${esc(trigger)}</text></g>`;
}

/** One curved transition arrow; A→B and B→A are bent apart. */
function transitionArrow(t: StateMachine['transitions'][number], a: Point, b: Point): string {
  if (t.from === t.to) return selfLoop(a, t.trigger);
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.hypot(dx, dy) || 1;
  const ox = (-dy / len) * 18,
    oy = (dx / len) * 18;
  const s = trimToBox(a, { x: b.x + ox, y: b.y + oy }),
    e = trimToBox(b, { x: a.x + ox, y: a.y + oy });
  const mx = (s.x + e.x) / 2 + ox,
    my = (s.y + e.y) / 2 + oy;
  const label = t.trigger + (t.guard ? ` [${t.guard}]` : '');
  return `<g class="edge allowed"><title>${esc(label)}</title><path d="M${s.x},${s.y} Q${mx},${my} ${e.x},${e.y}" marker-end="url(#arrow)"/>
        <text x="${(s.x + e.x) / 2 + ox * 1.4}" y="${(s.y + e.y) / 2 + oy * 1.4}" text-anchor="middle" class="lbl">${esc(t.trigger)}</text></g>`;
}

function stateNode(name: string, q: Point, initial: boolean): string {
  return `<g class="node ${initial ? 'initial' : ''}" transform="translate(${q.x - NW / 2},${q.y - NH / 2})"><rect width="${NW}" height="${NH}" rx="15"/><text x="${NW / 2}" y="${NH / 2 + 4}" text-anchor="middle" class="nm">${esc(name)}</text></g>`;
}

/** States on a circle with curved, labelled transition arrows. */
export function stateMachineSvg(sm: StateMachine): string {
  const n = sm.states.length;
  const R = Math.max(130, n * 42),
    cx = R + 90,
    cy = R + 50;
  const p = (i: number) => statePoint(i, n, R, cx, cy);
  const idx = new Map(sm.states.map((s, i) => [s, i]));
  const arrows = sm.transitions.map((t) => transitionArrow(t, p(idx.get(t.from) ?? 0), p(idx.get(t.to) ?? 0))).join('');
  const nodes = sm.states.map((s, i) => stateNode(s, p(i), s === sm.initial)).join('');
  const w = cx * 2,
    h = cy * 2 - 20;
  return `<svg class="graph sm" viewBox="0 0 ${w} ${h}" width="${w}" role="img" aria-label="State machine ${esc(sm.id)}">
    <defs>${arrowMarker('arrow')}</defs>${arrows}${nodes}</svg>`;
}
