import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { computeDigest } from '../digest';
import type { Formwork } from '../schema/manifest';
import { reviewSize, type Issue } from '../validate';
import { esc, slug } from './util';

export interface RenderOptions {
  /** Directory the manifest lives in; stub files are read from here to show real signatures. */
  manifestDir?: string;
  warnings?: Issue[];
}

type Indexed = { label: string; type: string };

/** id → {type,label}, so every id chip links to, and is labelled by, its target. */
export function buildIndex(m: Formwork): Map<string, Indexed> {
  const ix = new Map<string, Indexed>();
  const put = (id: string | undefined, type: string, label: string) => id && ix.set(id, { type, label });
  m.components.forEach((c) => put(c.id, 'component', c.name));
  m.edges.forEach((e) => put(e.id, 'edge', `${e.from} ${e.kind} ${e.to}`));
  m.contracts.forEach((c) => {
    put(c.id, 'contract', c.stub.symbol);
    c.scenarios.forEach((s) => put(s.id, 'scenario', s.name));
  });
  m.stateMachines.forEach((s) => put(s.id, 'state machine', s.id));
  m.invariants.forEach((i) => put(i.id, 'invariant', i.statement));
  m.decisions.forEach((d) => put(d.id, 'decision', d.choice));
  m.risks.forEach((r) => put(r.id, 'risk', r.description));
  m.migrations.forEach((x) => put(x.id, 'migration', x.description));
  m.openQuestions.forEach((q) => put(q.id, 'question', q.question));
  m.assumptions.forEach((a) => put(a.id, 'assumption', a.statement));
  return ix;
}

/** Everything a section needs: the manifest, link helpers, stub access and derived status facts. Built once per render. */
export interface Ctx {
  m: Formwork;
  ix: Map<string, Indexed>;
  chip(id: string): string;
  chips(ids: string[]): string;
  readStub(file: string): string | null;
  stubFiles: string[];
  symbolsByFile: Map<string, Set<string>>;
  stubLink(file: string, symbol?: string, text?: string): string;
  locked: boolean;
  digestNow: string;
  digestOk: boolean | null;
  size: number;
  scenarioCount: number;
  unverified: Formwork['assumptions'];
  blocking: Formwork['openQuestions'];
  warnings: Issue[];
}

export function createCtx(m: Formwork, opts: RenderOptions): Ctx {
  const ix = buildIndex(m);
  const anchorOf = (id: string): string => (ix.get(id)?.type === 'component' ? `c-${id}` : id);
  const chip = (id: string): string => {
    const hit = ix.get(id);
    return hit
      ? `<a class="id" href="#${esc(anchorOf(id))}" title="${esc(hit.type + ': ' + hit.label)}">${esc(id)}</a>`
      : `<span class="id" title="unresolved id">${esc(id)}</span>`;
  };
  const chips = (ids: string[]) => ids.map(chip).join(' ');

  const readStub = (file: string): string | null => {
    if (!opts.manifestDir) return null;
    const p = resolve(opts.manifestDir, file);
    return existsSync(p) ? readFileSync(p, 'utf8') : null;
  };

  // every file referenced by a component or contract is embedded in full and cross-linked
  const stubFiles = [...new Set([...m.components.flatMap((c) => c.stubs), ...m.contracts.map((c) => c.stub.file)])];
  const symbolsByFile = new Map<string, Set<string>>();
  m.contracts.forEach((c) => symbolsByFile.set(c.stub.file, (symbolsByFile.get(c.stub.file) ?? new Set()).add(c.stub.symbol)));
  const stubLink = (file: string, symbol?: string, text?: string) =>
    stubFiles.includes(file)
      ? `<a class="id" href="#${symbol ? `sym-${slug(file)}-${esc(symbol)}` : `stub-${slug(file)}`}">${esc(text ?? file)}</a>`
      : `<code>${esc(text ?? file)}</code>`;

  const digestNow = computeDigest(m);
  return {
    m,
    ix,
    chip,
    chips,
    readStub,
    stubFiles,
    symbolsByFile,
    stubLink,
    locked: ['approved', 'implementing', 'implemented'].includes(m.status),
    digestNow,
    digestOk: m.approval ? m.approval.digest === digestNow : null,
    size: reviewSize(m),
    scenarioCount: m.contracts.reduce((n, c) => n + c.scenarios.length, 0),
    unverified: m.assumptions.filter((a) => a.status === 'unverified'),
    blocking: m.openQuestions.filter((q) => q.blocking && !q.resolution),
    warnings: opts.warnings ?? [],
  };
}
