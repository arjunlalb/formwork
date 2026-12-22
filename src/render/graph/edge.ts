import type { Formwork } from '../../schema/manifest';
import { esc } from '../util';
import { NODE_H, NODE_W } from './layout';
import type { Point } from './svg';

/** Bezier path between two node boxes, leaving/entering on the facing sides (or top/bottom within a column). */
export function edgePath(a: Point, b: Point): { d: string; mid: Point } {
  const sameCol = a.x === b.x;
  const [x1, y1, x2, y2] = sameCol
    ? [a.x + NODE_W / 2, a.y + (b.y > a.y ? NODE_H : 0), b.x + NODE_W / 2, b.y + (b.y > a.y ? 0 : NODE_H)]
    : a.x < b.x
      ? [a.x + NODE_W, a.y + NODE_H / 2, b.x, b.y + NODE_H / 2]
      : [a.x, a.y + NODE_H / 2, b.x + NODE_W, b.y + NODE_H / 2];
  const dx = sameCol ? 0 : (x2 - x1) / 2;
  const dy = sameCol ? (y2 - y1) / 2 : 0;
  return {
    d: `M${x1},${y1} C${x1 + dx},${y1 + dy} ${x2 - dx},${y2 - dy} ${x2},${y2}`,
    mid: { x: (x1 + x2) / 2, y: (y1 + y2) / 2 },
  };
}

/** One labelled edge between two laid-out components; '' when an endpoint is not a component. */
export function componentEdge(e: Formwork['edges'][number], pos: Map<string, Point>): string {
  const a = pos.get(e.from),
    b = pos.get(e.to);
  if (!a || !b) return '';
  const { d, mid } = edgePath(a, b);
  const forbidden = e.rule === 'forbidden';
  const label = `${forbidden ? '✕ ' : ''}${e.kind}`;
  const tw = label.length * 6.4 + 10;
  return `<g class="edge ${forbidden ? 'forbidden' : 'allowed'}"><title>${esc(`${e.from} ${e.kind} ${e.to} (${e.rule})${e.note ? ' — ' + e.note : ''}`)}</title>
        <path d="${d}" marker-end="url(#${forbidden ? 'arrow-bad' : 'arrow'})"/>
        <rect x="${mid.x - tw / 2}" y="${mid.y - 9}" width="${tw}" height="18" rx="9"/>
        <text x="${mid.x}" y="${mid.y + 4}" text-anchor="middle">${esc(label)}</text></g>`;
}
