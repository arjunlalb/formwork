import { createHash } from 'node:crypto';
import type { ChangeManifest } from './schema/manifest';

function stable(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, x]) => [k, stable(x)]),
    );
  return v;
}

/** sha256 of the parsed manifest, excluding `status` and `approval`, with keys sorted. Formatting-independent. */
export function computeDigest(m: ChangeManifest): string {
  const { status: _s, approval: _a, ...content } = m;
  return createHash('sha256').update(JSON.stringify(stable(content))).digest('hex');
}
