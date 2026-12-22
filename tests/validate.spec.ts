import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { approveManifest } from '../src/approve';
import { REVIEW_SIZE_WARN, validateFile, validateManifest } from '../src/validate';

const exampleDir = resolve(__dirname, '../examples/join-advisor');
const examplePath = resolve(exampleDir, 'join-advisor.formwork.json');
const example = () => JSON.parse(readFileSync(examplePath, 'utf8'));
/** Example in draft status without approval, so content edits do not trip the digest check. */
const draft = () => {
  const m = example();
  m.status = 'draft';
  delete m.approval;
  return m;
};
const run = (m: unknown) => {
  const r = validateManifest(m, { manifestDir: exampleDir });
  return { ok: r.ok, issues: r.ok ? [] : r.issues.map((i) => `${i.path}: ${i.message}`), warnings: r.warnings.map((w) => `${w.path}: ${w.message}`) };
};

describe('validation', () => {
  it('accepts the approved join-advisor example', () => {
    expect(validateFile(examplePath).ok).toBe(true);
  });

  it('rejects a wrong schemaVersion', () => {
    expect(run({ ...draft(), schemaVersion: '0.1' }).issues.join()).toContain('schemaVersion');
  });

  it('requires a review brief with 1-3 judge items', () => {
    const m = draft();
    delete m.reviewBrief;
    expect(run(m).issues.join()).toContain('reviewBrief');
    const n = draft();
    n.reviewBrief.judge = ['a', 'b', 'c', 'd'];
    expect(run(n).ok).toBe(false);
  });

  it('flags duplicate ids across sections', () => {
    const m = draft();
    m.risks[0].id = 'JA-S1';
    expect(run(m).issues.join()).toContain('duplicate id "JA-S1"');
  });

  it('flags an edge to an unknown component', () => {
    const m = draft();
    m.edges[0].to = 'ghost';
    expect(run(m).issues.join()).toContain('unknown component "ghost"');
  });

  it('flags a contract whose stub file is not a stub of its component', () => {
    const m = draft();
    m.contracts[0].stub.file = 'stubs/fake-join-advisor.ts';
    expect(run(m).issues.join()).toContain('is not a stub of component');
  });

  it('flags a stub symbol that is not exported by the file', () => {
    const m = draft();
    m.contracts[0].stub.symbol = 'Missing';
    expect(run(m).issues.join()).toContain('not exported from');
  });

  it('flags a missing stub file', () => {
    const m = draft();
    m.components[0].stubs = ['stubs/absent.ts'];
    expect(run(m).issues.join()).toContain('missing stub file');
  });

  it('requires an error scenario for each declared error behavior', () => {
    const m = draft();
    m.contracts[2].scenarios.pop();
    expect(run(m).issues.join()).toContain('fewer error scenarios');
  });

  it('caps scenarios per contract', () => {
    const m = draft();
    const s = m.contracts[0].scenarios[0];
    m.contracts[0].scenarios = Array.from({ length: 6 }, (_, i) => ({ ...s, id: `X-${i}` }));
    expect(run(m).ok).toBe(false);
  });

  it('caps rejected alternatives per decision at two', () => {
    const m = draft();
    const a = { option: 'o', rejectedBecause: 'r' };
    m.decisions[0].alternatives = [a, a, a];
    expect(run(m).ok).toBe(false);
  });

  it('requires reversibility on decisions', () => {
    const m = draft();
    delete m.decisions[0].reversibility;
    expect(run(m).issues.join()).toContain('reversibility');
  });

  it('flags a dangling reviewFocus target', () => {
    const m = draft();
    m.reviewFocus[0].target = 'nope';
    expect(run(m).issues.join()).toContain('unknown id "nope"');
  });

  it('requires evidence for verified assumptions', () => {
    const m = draft();
    delete m.assumptions[1].evidence;
    expect(run(m).issues.join()).toContain('needs evidence');
  });

  it('warns on a costly decision with no alternatives', () => {
    const m = draft();
    m.decisions[1].alternatives = [];
    expect(run(m).warnings.join()).toContain('lists no rejected alternatives');
  });

  it('warns when review size is large', () => {
    const m = draft();
    m.risks = Array.from({ length: REVIEW_SIZE_WARN }, (_, i) => ({ description: `r${i}`, severity: 'low' }));
    expect(run(m).warnings.join()).toContain('consider splitting');
  });
});

describe('approval', () => {
  it('rejects approved status without an approval record', () => {
    const m = draft();
    m.status = 'approved';
    expect(run(m).issues.join()).toContain('requires an approval record');
  });

  it('detects content changed after approval', () => {
    const m = example();
    m.intent = 'changed after approval';
    expect(run(m).issues.join()).toContain('changed since approval');
  });

  it('ignores status changes after approval (implementing is allowed)', () => {
    const m = example();
    m.status = 'implementing';
    expect(run(m).ok).toBe(true);
  });

  it('blocks approval while a blocking question is unresolved', () => {
    const m = draft();
    m.openQuestions[0].blocking = true;
    const r = approveManifest(m, 'tester', { manifestDir: exampleDir });
    expect(r.ok).toBe(false);
    expect(r.ok ? '' : r.issues.map((i) => i.message).join()).toContain('unresolved blocking questions');
  });

  it('approves a valid draft and the result validates', () => {
    const r = approveManifest(draft(), 'tester', { manifestDir: exampleDir, at: '2026-01-01T00:00:00Z' });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.manifest.status).toBe('approved');
      expect(run(r.manifest).ok).toBe(true);
    }
  });

  it('allows draft status with blocking questions', () => {
    const m = draft();
    m.openQuestions[0].blocking = true;
    expect(run(m).ok).toBe(true);
  });

  it('rejects covers beyond the number of guarantees', () => {
    const m = draft();
    m.contracts[0].scenarios[0].covers = [99];
    expect(run(m).issues.join()).toContain('covers guarantee 99');
  });

  it('warns about guarantees with no covering scenario once covers is used', () => {
    const m = draft();
    const c = m.contracts[0];
    c.guarantees = ['one', 'two'];
    c.scenarios[0].covers = [1];
    const r = run(m);
    expect(r.ok).toBe(true);
    expect(r.warnings.join()).toContain('guarantee(s) 2 have no covering scenario');
  });

  it('warns when an added or modified component has no contract', () => {
    const m = draft();
    m.components.push({ id: 'orphan', name: 'Orphan', kind: 'module', change: 'add', responsibility: 'x', location: 'a/b.ts', stubs: [] });
    expect(run(m).warnings.join()).toContain('"orphan" has no contract');
  });

  it('warns when no allowed edges are declared', () => {
    const m = draft();
    m.edges = m.edges.filter((e: { rule?: string }) => e.rule === 'forbidden');
    expect(run(m).warnings.join()).toContain('no allowed edges declared');
  });
});
