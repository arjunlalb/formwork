import { colorizeTs } from '../highlight';
import type { Ctx } from '../context';
import { esc, slug } from '../util';

/** Numbered source lines; the line declaring a contract's symbol gets an anchor id so contract cards can deep-link to it. */
function numberedSource(file: string, src: string, symbols: string[]): { html: string; lineCount: number } {
  const lines = src.replace(/\n$/, '').split('\n');
  const anchors = new Map<number, string>();
  for (const sym of symbols) {
    const re = new RegExp(`^[ \\t]*export\\s+(?:declare\\s+)?(?:abstract\\s+)?(?:interface|type|class|function|const|enum)\\s+${sym}\\b`);
    const i = lines.findIndex((l) => re.test(l));
    if (i >= 0) anchors.set(i, `sym-${slug(file)}-${sym}`);
  }
  const hl = colorizeTs(lines.join('\n')).split('\n');
  const html = hl.map((l, i) => `<span class="ln"${anchors.has(i) ? ` id="${esc(anchors.get(i)!)}"` : ''}>${l || ' '}</span>`).join('');
  return { html, lineCount: lines.length };
}

function missingStub(file: string): string {
  return `<div class="card bad" id="stub-${slug(file)}"><code>${esc(file)}</code> <span class="empty">file not found next to the manifest</span></div>`;
}

function stubFile(ctx: Ctx, file: string): string {
  const src = ctx.readStub(file);
  if (src === null) return missingStub(file);
  const refs = [...(ctx.symbolsByFile.get(file) ?? [])];
  const owners = ctx.m.components.filter((c) => c.stubs.includes(file));
  const { html, lineCount } = numberedSource(file, src, refs);
  const ownerChips = owners.length ? ' · ' + ctx.chips(owners.map((o) => o.id)) : '';
  const symLinks = refs.length ? ' · contracts on ' + refs.map((r) => `<a class="id" href="#sym-${slug(file)}-${esc(r)}">${esc(r)}</a>`).join(' ') : '';
  return `<details class="card stub" id="stub-${slug(file)}"><summary><code>${esc(file)}</code> <span class="meta">${lineCount} lines${ownerChips}${symLinks}</span></summary><pre class="src">${html}</pre></details>`;
}

export function stubs(ctx: Ctx): string {
  return ctx.stubFiles.map((f) => stubFile(ctx, f)).join('');
}
