import { createHash } from 'node:crypto';
import { existsSync, statSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { loadRegistry } from './registry';
import { readJson, validateFile, type Issue } from './validate';

export type Health = 'ok' | 'invalid' | 'missing';

/** One tracked manifest as the list and the viewer show it. Computed fresh from the live file. */
export interface Entry {
  /** Short stable key derived from the path; used in viewer URLs. */
  key: string;
  path: string;
  repo: string;
  repoName: string;
  /** Path relative to the repo root. */
  relPath: string;
  health: Health;
  id?: string;
  title?: string;
  status?: string;
  intent?: string;
  approvedBy?: string;
  approvedAt?: string;
  counts: { components: number; contracts: number; scenarios: number };
  /** Approval digest no longer matches: the spec or a stub changed after approval. */
  drift: boolean;
  blockingQuestions: number;
  unverifiedAssumptions: number;
  issues: Issue[];
  warnings: Issue[];
  modified?: string;
}

export const keyOf = (path: string): string => createHash('sha1').update(path).digest('hex').slice(0, 10);

/** Nearest ancestor holding `.git`, else the manifest's own folder. */
export function repoRootOf(file: string): string {
  let dir = dirname(file);
  for (;;) {
    if (existsSync(join(dir, '.git'))) return dir;
    const up = dirname(dir);
    if (up === dir) return dirname(file);
    dir = up;
  }
}

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function inspect(path: string): Entry {
  const repo = repoRootOf(path);
  const base = {
    key: keyOf(path),
    path,
    repo,
    repoName: basename(repo),
    relPath: relative(repo, path),
    counts: { components: 0, contracts: 0, scenarios: 0 },
    drift: false,
    blockingQuestions: 0,
    unverifiedAssumptions: 0,
    issues: [] as Issue[],
    warnings: [] as Issue[],
  };
  if (!existsSync(path)) return { ...base, health: 'missing', issues: [{ path, message: 'file no longer exists' }] };

  const modified = statSync(path).mtime.toISOString();
  const read = readJson(path);
  // Even an invalid manifest should show what it can, so it is findable in the list.
  const loose = read.ok ? obj(read.json) : {};
  const approval = obj(loose.approval);
  const looseCounts = {
    components: arr(loose.components).length,
    contracts: arr(loose.contracts).length,
    scenarios: arr(loose.contracts).reduce<number>((n, c) => n + arr(obj(c).scenarios).length, 0),
  };
  const identity = {
    id: str(loose.id),
    title: str(loose.title),
    status: str(loose.status),
    intent: str(loose.intent),
    approvedBy: str(approval.by),
    approvedAt: str(approval.at),
    modified,
  };

  const r = validateFile(path);
  const m = r.ok ? r.manifest : undefined;
  const issues = r.ok ? [] : r.issues;
  return {
    ...base,
    ...identity,
    health: r.ok ? 'ok' : 'invalid',
    counts: m
      ? {
          components: m.components.length,
          contracts: m.contracts.length,
          scenarios: m.contracts.reduce((n, c) => n + c.scenarios.length, 0),
        }
      : looseCounts,
    drift: issues.some((i) => i.path === 'approval.digest'),
    blockingQuestions: arr(loose.openQuestions).filter((q) => obj(q).blocking !== false && !obj(q).resolution).length,
    unverifiedAssumptions: arr(loose.assumptions).filter((a) => obj(a).status === 'unverified').length,
    issues,
    warnings: r.warnings,
  };
}

/** Every tracked manifest, sorted by repo, then path. */
export function inventory(paths: string[] = loadRegistry().manifests): Entry[] {
  return paths.map(inspect).sort((a, b) => a.repoName.localeCompare(b.repoName) || a.relPath.localeCompare(b.relPath));
}

export function listTable(entries: Entry[]): string {
  if (entries.length === 0) return 'No manifests tracked. Run `formwork-cli track <dir>`, or validate/render one.\n';
  const rows = entries.map((e) => [
    e.repoName,
    e.id ?? '(unreadable)',
    e.health === 'ok'
      ? (e.status ?? '')
      : e.drift
        ? `${e.status} DRIFT`
        : e.health === 'missing'
          ? 'MISSING'
          : `${e.status ?? '?'} INVALID`,
    `${e.counts.scenarios} scn`,
    e.blockingQuestions ? `${e.blockingQuestions} blocking Q` : '',
    e.relPath,
  ]);
  const widths = rows[0]!.map((_, c) => Math.max(...rows.map((r) => r[c]!.length)));
  return (
    rows
      .map((r) =>
        r
          .map((cell, c) => cell.padEnd(widths[c]!))
          .join('  ')
          .trimEnd(),
      )
      .join('\n') + '\n'
  );
}
