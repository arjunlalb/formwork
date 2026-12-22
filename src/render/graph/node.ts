import type { Formwork } from '../../schema/manifest';
import { esc } from '../util';
import { NODE_H, NODE_W } from './layout';
import type { Point } from './svg';

/** One component box, coloured by change kind and linking to its card. */
export function componentNode(c: Formwork['components'][number], p: Point): string {
  const name = c.name.length > 24 ? c.name.slice(0, 23) + '…' : c.name;
  return `<a href="#c-${esc(c.id)}"><g class="node ch-${c.change}" transform="translate(${p.x},${p.y})">
        <title>${esc(`${c.name} — ${c.responsibility}`)}</title>
        <rect width="${NODE_W}" height="${NODE_H}" rx="8"/>
        <text x="12" y="25" class="nm">${esc(name)}</text>
        <text x="12" y="46" class="sub">${esc(c.kind)} · ${esc(c.change)}</text></g></a>`;
}
