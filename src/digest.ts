import { createHash } from 'node:crypto';
import type { Formwork } from './schema/manifest';
import { stubHashes } from './stubs';

/** Plain code-unit ordering. Never use localeCompare here: it varies by locale/ICU and would change the digest. */
const byCodeUnit = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

function stable(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .sort(([a], [b]) => byCodeUnit(a, b))
        .map(([k, x]) => [k, stable(x)]),
    );
  return v;
}

/**
 * sha256 of the parsed manifest, excluding `status` and `approval`, with keys sorted. Formatting-independent.
 * With `manifestDir`, the contents of every referenced stub file are hashed in too, so editing a signature
 * after approval invalidates the approval. Without it, only the manifest itself is covered.
 */
export function computeDigest(m: Formwork, manifestDir?: string): string {
  const { status: _s, approval: _a, ...content } = m;
  const payload = manifestDir ? { ...content, __stubs: stubHashes(m, manifestDir) } : content;
  return createHash('sha256')
    .update(JSON.stringify(stable(payload)))
    .digest('hex');
}
