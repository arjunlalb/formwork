import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { approveManifest } from '../src/approve';
import { computeDigest } from '../src/digest';
import { Formwork } from '../src/schema/manifest';
import { validateManifest } from '../src/validate';
import { draftExample, exampleDir } from './helpers';

const parse = (raw: unknown) => Formwork.parse(raw);

describe('digest', () => {
  it('is independent of key order', () => {
    const a = draftExample();
    const b = Object.fromEntries(Object.entries(a).reverse());
    expect(computeDigest(parse(a))).toBe(computeDigest(parse(b)));
  });

  it('matches an independent code-unit-ordered implementation (no locale dependence)', () => {
    const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
    const canon = (v: unknown): unknown =>
      Array.isArray(v)
        ? v.map(canon)
        : v && typeof v === 'object'
          ? Object.fromEntries(
              Object.entries(v)
                .sort(([a], [b]) => order(a, b))
                .map(([k, x]) => [k, canon(x)]),
            )
          : v;
    const m = parse(draftExample());
    const { status: _s, approval: _a, ...content } = m;
    expect(computeDigest(m)).toBe(
      createHash('sha256')
        .update(JSON.stringify(canon(content)))
        .digest('hex'),
    );
  });

  it('ignores status and approval', () => {
    const a = draftExample();
    const b = { ...a, status: 'in-review' };
    expect(computeDigest(parse(a))).toBe(computeDigest(parse(b)));
  });

  it('changes when content changes', () => {
    const a = draftExample();
    const b = { ...a, title: a.title + '!' };
    expect(computeDigest(parse(a))).not.toBe(computeDigest(parse(b)));
  });
});

describe('approval covers stub contents', () => {
  const copyExample = () => {
    const dir = mkdtempSync(join(tmpdir(), 'fw-ex-'));
    cpSync(exampleDir, dir, { recursive: true });
    return dir;
  };

  it('editing a stub after approval invalidates the approval', () => {
    const dir = copyExample();
    const approved = approveManifest(draftExample(), 'tester', { manifestDir: dir });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    expect(validateManifest(approved.manifest, { manifestDir: dir }).ok).toBe(true);

    appendFileSync(join(dir, 'stubs/join-advisor.types.ts'), '\nexport type Sneaky = string;\n');
    const after = validateManifest(approved.manifest, { manifestDir: dir });
    expect(after.ok).toBe(false);
    expect(!after.ok && after.issues.map((i) => i.path)).toContain('approval.digest');
  });

  it('hashing stubs changes the digest', () => {
    const m = parse(draftExample());
    expect(computeDigest(m, exampleDir)).not.toBe(computeDigest(m));
  });
});
