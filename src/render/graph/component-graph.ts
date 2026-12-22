import type { Formwork } from '../../schema/manifest';
import { componentEdge } from './edge';
import { layoutComponents } from './layout';
import { componentNode } from './node';
import { arrowMarker } from './svg';

/** Layered component/edge diagram as an inline SVG. */
export function componentGraph(m: Formwork): string {
  const { pos, width, height } = layoutComponents(m);
  const byId = new Map(m.components.map((c) => [c.id, c]));
  const edges = m.edges.map((e) => componentEdge(e, pos)).join('');
  const nodes = [...pos].map(([id, p]) => componentNode(byId.get(id)!, p)).join('');
  return `<svg class="graph" viewBox="0 0 ${width} ${height}" width="${width}" role="img" aria-label="Component graph">
    <defs>
      ${arrowMarker('arrow')}
      ${arrowMarker('arrow-bad')}
    </defs>${edges}${nodes}</svg>`;
}
