import type { Formwork } from '../../schema/manifest';
import type { Point } from './svg';

export const NODE_W = 190;
export const NODE_H = 64;
const GAP_X = 90,
  GAP_Y = 38,
  PAD = 24;

export interface GraphLayout {
  pos: Map<string, Point>;
  width: number;
  height: number;
}

/** Longest-path layering over edges (bounded passes so cycles cannot loop forever): component id → layer index. */
export function assignLayers(m: Formwork): Map<string, number> {
  const ids = m.components.map((c) => c.id);
  const layer = new Map(ids.map((id) => [id, 0]));
  for (let pass = 0; pass < ids.length; pass++) {
    let moved = false;
    for (const e of m.edges) {
      const l = (layer.get(e.from) ?? 0) + 1;
      if (layer.has(e.to) && l > (layer.get(e.to) ?? 0) && l < ids.length) {
        layer.set(e.to, l);
        moved = true;
      }
    }
    if (!moved) break;
  }
  return layer;
}

/** Places each layer as a vertically-centred column. */
export function layoutComponents(m: Formwork): GraphLayout {
  const layer = assignLayers(m);
  const cols = new Map<number, string[]>();
  for (const c of m.components) cols.set(layer.get(c.id)!, [...(cols.get(layer.get(c.id)!) ?? []), c.id]);
  const nLayers = Math.max(...cols.keys()) + 1;
  const maxRows = Math.max(...[...cols.values()].map((v) => v.length));
  const pos = new Map<string, Point>();
  for (const [l, list] of cols) {
    const offset = ((maxRows - list.length) * (NODE_H + GAP_Y)) / 2;
    list.forEach((id, r) => pos.set(id, { x: PAD + l * (NODE_W + GAP_X), y: PAD + offset + r * (NODE_H + GAP_Y) }));
  }
  return {
    pos,
    width: PAD * 2 + nLayers * NODE_W + (nLayers - 1) * GAP_X,
    height: PAD * 2 + maxRows * NODE_H + (maxRows - 1) * GAP_Y,
  };
}
