import { computeDigest } from './digest';
import { ChangeManifest } from './schema/manifest';
import { validateManifest, type Issue } from './validate';

/**
 * Lock a manifest as approved: sets status and writes the approval record with a content digest.
 * Call only after the user has explicitly said yes. Returns the updated raw JSON, or the issues that block approval.
 */
export function approveManifest(
  raw: Record<string, unknown>,
  by: string,
  opts: { manifestDir?: string; at?: string } = {},
): { ok: true; manifest: Record<string, unknown>; warnings: Issue[] } | { ok: false; issues: Issue[] } {
  const draft = { ...raw, status: 'approved', approval: { by, at: opts.at ?? new Date().toISOString(), digest: 'pending' } };
  const parsed = ChangeManifest.safeParse(draft);
  if (!parsed.success)
    return { ok: false, issues: parsed.error.issues.map((i) => ({ path: i.path.join('.') || '(root)', message: i.message })) };
  const digest = computeDigest(parsed.data);
  const next = { ...draft, approval: { ...(draft.approval as object), digest } };
  const r = validateManifest(next, { manifestDir: opts.manifestDir });
  return r.ok ? { ok: true, manifest: next, warnings: r.warnings } : { ok: false, issues: r.issues };
}
