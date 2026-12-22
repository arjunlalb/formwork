import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildTarget, TARGETS, type Target } from './dist';

export { TARGETS, type Target };

const BEGIN = '<!-- >>> formwork >>> -->';
const END = '<!-- <<< formwork <<< -->';

export interface InstallOptions {
  /** Project folder: where repo-level files go. */
  cwd: string;
  /** Home folder: the Claude skill is installed under <home>/.claude, never into the project. */
  home: string;
}

export interface Action {
  target: Target;
  path: string;
  /** new: file absent; update: content differs; unchanged: already current. */
  status: 'new' | 'update' | 'unchanged';
  /** Human-readable note, e.g. a block being merged into an existing file. */
  note?: string;
  /** Full file content to write (already merged for AGENTS.md and .mcp.json). */
  content: string;
  /** Unmerged generated content, kept for manual copying when the direct write fails. */
  raw: string;
  /** Path relative to the target's own folder, used to lay out the fallback copy. */
  rel: string;
}

const read = (p: string) => (existsSync(p) ? readFileSync(p, 'utf8') : undefined);
const statusOf = (existing: string | undefined, next: string): Action['status'] =>
  existing === undefined ? 'new' : existing === next ? 'unchanged' : 'update';

/** Replaces the marked block, or appends one; never touches text outside the markers. */
export function mergeBlock(existing: string | undefined, body: string): string {
  const block = `${BEGIN}\n${body.trim()}\n${END}\n`;
  if (existing === undefined || existing.trim() === '') return block;
  const a = existing.indexOf(BEGIN);
  const b = existing.indexOf(END);
  if (a !== -1 && b > a) return existing.slice(0, a) + block + existing.slice(b + END.length).replace(/^\n/, '');
  return existing.replace(/\n*$/, '\n\n') + block;
}

/** Adds the formwork server to an MCP config, keeping every other entry. Throws if the file is not JSON. */
export function mergeMcpConfig(existing: string | undefined, entry: unknown): string {
  let cfg: Record<string, unknown> = {};
  if (existing !== undefined && existing.trim() !== '') {
    const parsed: unknown = JSON.parse(existing);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('not a JSON object');
    cfg = parsed as Record<string, unknown>;
  }
  const servers = (typeof cfg.mcpServers === 'object' && cfg.mcpServers !== null ? cfg.mcpServers : {}) as Record<string, unknown>;
  return JSON.stringify({ ...cfg, mcpServers: { ...servers, formwork: entry } }, null, 2) + '\n';
}

/** Pure planning step: reads existing files but writes nothing. */
export function planInstall(targets: readonly Target[], o: InstallOptions): { actions: Action[]; skipped: string[] } {
  const actions: Action[] = [];
  const skipped: string[] = [];
  for (const target of targets) {
    const files = buildTarget(target);
    for (const [rel, content] of Object.entries(files)) {
      const inner = rel.slice(rel.indexOf('/') + 1);
      if (target === 'claude') {
        const path = join(o.home, '.claude', inner);
        actions.push({ target, path, status: statusOf(read(path), content), content, raw: content, rel: inner });
      } else if (target === 'cursor' || target === 'copilot') {
        const path = join(o.cwd, inner);
        actions.push({ target, path, status: statusOf(read(path), content), content, raw: content, rel: inner });
      } else if (target === 'agents-md') {
        const path = join(o.cwd, 'AGENTS.md');
        const existing = read(path);
        const merged = mergeBlock(existing, content);
        actions.push({
          target,
          path,
          status: statusOf(existing, merged),
          note: 'formwork block between markers',
          content: merged,
          raw: content,
          rel: inner,
        });
      } else if (inner === 'mcp.json') {
        const path = join(o.cwd, '.mcp.json');
        const existing = read(path);
        const entry = (JSON.parse(content) as { mcpServers: { formwork: unknown } }).mcpServers.formwork;
        try {
          const merged = mergeMcpConfig(existing, entry);
          actions.push({
            target,
            path,
            status: statusOf(existing, merged),
            note: 'adds the "formwork" server, keeps other entries',
            content: merged,
            raw: content,
            rel: inner,
          });
        } catch (e) {
          skipped.push(
            `${path} is not valid JSON (${(e as Error).message}); add the entry from \`formwork-cli dist --target mcp\` by hand`,
          );
        }
      }
      // mcp/README.md is documentation for `dist`, not something to install.
    }
  }
  return { actions, skipped };
}

export interface Failure {
  action: Action;
  error: string;
  /** Where the generated file was saved for manual copying (undefined if that failed too). */
  fallback?: string;
}

/**
 * Writes only the actions that change something. A failed write never aborts the rest: the generated
 * content is saved under `<fallbackDir>/<target>/<rel>` so it can be copied by hand. The first writable folder
 * in `fallbackDirs` wins.
 */
export function applyInstall(actions: readonly Action[], fallbackDirs: readonly string[]): { written: string[]; failed: Failure[] } {
  const written: string[] = [];
  const failed: Failure[] = [];
  for (const a of actions) {
    if (a.status === 'unchanged') continue;
    try {
      mkdirSync(dirname(a.path), { recursive: true });
      writeFileSync(a.path, a.content);
      written.push(a.path);
    } catch (e) {
      const f: Failure = { action: a, error: (e as Error).message };
      for (const dir of fallbackDirs) {
        try {
          const copy = join(dir, a.target, a.rel);
          mkdirSync(dirname(copy), { recursive: true });
          writeFileSync(copy, a.raw);
          f.fallback = copy;
          break;
        } catch {
          // try the next folder; the original error is still reported
        }
      }
      failed.push(f);
    }
  }
  return { written, failed };
}
