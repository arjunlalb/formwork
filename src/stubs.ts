import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import type { Formwork } from './schema/manifest';

/** Escape a string so it matches literally inside a RegExp. */
export const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Regex matching the line that exports `symbol` (any declaration kind). Group 1 is the kind.
 * The symbol is escaped, so odd names cannot break or hijack the pattern.
 */
export function declarationRegex(symbol: string, flags = ''): RegExp {
  return new RegExp(
    `^[ \\t]*export\\s+(?:declare\\s+)?(?:abstract\\s+)?(interface|type|class|function|const|enum)\\s+${escapeRegExp(symbol)}(?![A-Za-z0-9_$])`,
    flags,
  );
}

/** Lexical check: a stub path must be relative and must not climb out of the manifest directory. */
export function lexicalStubProblem(file: string): string | null {
  if (isAbsolute(file)) return 'stub paths must be relative to the manifest';
  const rel = relative('/x', resolve('/x', file));
  if (rel === '..' || rel.startsWith('../')) return 'stub path escapes the manifest directory';
  return null;
}

function inside(dir: string, target: string): boolean {
  const rel = relative(dir, target);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

/**
 * Absolute path of a stub, or null when it would leave the manifest directory (`..`, absolute, or a
 * symlink pointing outside). A missing file still resolves, so callers can report it as missing.
 */
export function resolveStub(manifestDir: string, file: string): string | null {
  if (lexicalStubProblem(file)) return null;
  const p = resolve(manifestDir, file);
  if (!existsSync(p)) return p;
  return inside(realpathSync(manifestDir), realpathSync(p)) ? p : null;
}

/** Contents of a stub, or null if it is missing or outside the manifest directory. */
export function readStubFile(manifestDir: string, file: string): string | null {
  const p = resolveStub(manifestDir, file);
  return p && existsSync(p) ? readFileSync(p, 'utf8') : null;
}

/** Every stub file the manifest references, de-duplicated, in first-seen order. */
export function stubFilesOf(m: Formwork): string[] {
  return [...new Set([...m.components.flatMap((c) => c.stubs), ...m.contracts.map((c) => c.stub.file)])];
}

/** sha256 of each referenced stub's contents (`missing` if unreadable), so approval covers the signatures too. */
export function stubHashes(m: Formwork, manifestDir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of stubFilesOf(m)) {
    const src = readStubFile(manifestDir, f);
    out[f] = src === null ? 'missing' : createHash('sha256').update(src).digest('hex');
  }
  return out;
}
