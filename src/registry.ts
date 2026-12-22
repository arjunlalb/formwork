import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

export const MANIFEST_SUFFIX = '.formwork.json';

/** User-level state folder; override with FORMWORK_HOME (tests, sandboxes). */
export const homeDir = (): string => process.env.FORMWORK_HOME ?? join(homedir(), '.formwork');
export const registryPath = (): string => join(homeDir(), 'registry.json');

/**
 * The registry holds references only (absolute manifest paths and tracked folders), never copies:
 * the viewer always reads the live files in the user's repo.
 */
export interface Registry {
  version: 1;
  /** Absolute paths of manifests, in the order they were first seen. */
  manifests: string[];
  /** Absolute paths of folders passed to `track`; rescanned to pick up new manifests. */
  roots: string[];
}

const empty = (): Registry => ({ version: 1, manifests: [], roots: [] });
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** Tolerant: a missing or damaged registry file reads as empty rather than failing a command. */
export function loadRegistry(): Registry {
  try {
    const raw = JSON.parse(readFileSync(registryPath(), 'utf8')) as Record<string, unknown>;
    return { version: 1, manifests: strings(raw.manifests), roots: strings(raw.roots) };
  } catch {
    return empty();
  }
}

export function saveRegistry(r: Registry): void {
  const file = registryPath();
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(r, null, 2) + '\n');
  renameSync(tmp, file);
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.next', '.turbo', '.cache']);

/** Finds `*.formwork.json` files below `dir`. Does not follow symlinks; skips dependency/build folders. */
export function scanForManifests(dir: string, maxDepth = 10): string[] {
  const found: string[] = [];
  const walk = (d: string, depth: number) => {
    let entries;
    try {
      entries = readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const full = join(d, e.name);
      if (e.isFile() && e.name.endsWith(MANIFEST_SUFFIX)) found.push(full);
      else if (e.isDirectory() && depth < maxDepth && !SKIP_DIRS.has(e.name)) walk(full, depth + 1);
    }
  };
  walk(resolve(dir), 0);
  return found;
}

function addAll(list: string[], items: string[]): number {
  let added = 0;
  for (const i of items) {
    if (!list.includes(i)) {
      list.push(i);
      added++;
    }
  }
  return added;
}

/** Registers one manifest. Returns true if it was new. Never throws: registration must not break a command. */
export function registerManifest(file: string): boolean {
  try {
    if (!existsSync(file)) return false;
    const r = loadRegistry();
    const added = addAll(r.manifests, [resolve(file)]);
    if (added) saveRegistry(r);
    return added > 0;
  } catch {
    return false;
  }
}

/** Tracks a folder: remembers it and registers every manifest found. */
export function trackDir(dir: string): { root: string; found: string[]; added: number } {
  const root = resolve(dir);
  if (!existsSync(root)) throw new Error(`no such folder: ${root}`);
  const found = scanForManifests(root);
  const r = loadRegistry();
  addAll(r.roots, [root]);
  const added = addAll(r.manifests, found);
  saveRegistry(r);
  return { root, found, added };
}

/** Rescans tracked folders for new manifests. Returns how many were added. */
export function refreshRoots(): number {
  const r = loadRegistry();
  let added = 0;
  for (const root of r.roots) added += addAll(r.manifests, scanForManifests(root));
  if (added) saveRegistry(r);
  return added;
}

/** Removes manifests (and/or tracked folders) from the registry. Never touches the files themselves. */
export function untrack(paths: string[], opts: { missing?: boolean } = {}): string[] {
  const r = loadRegistry();
  const targets = new Set(paths.map((p) => resolve(p)));
  const removed: string[] = [];
  r.manifests = r.manifests.filter((m) => {
    const drop = targets.has(m) || [...targets].some((t) => m.startsWith(t + '/')) || (opts.missing && !existsSync(m));
    if (drop) removed.push(m);
    return !drop;
  });
  r.roots = r.roots.filter((root) => !targets.has(root));
  saveRegistry(r);
  return removed;
}
