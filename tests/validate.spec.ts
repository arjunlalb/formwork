import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateFile, validateManifest } from '../src/validate';

const exampleDir = resolve(__dirname, '../examples/join-advisor');
const example = () => JSON.parse(readFileSync(resolve(exampleDir, 'join-advisor.change.json'), 'utf8'));
const messages = (m: unknown) => {
  const r = validateManifest(m, { manifestDir: exampleDir });
  return r.ok ? [] : r.issues.map((i) => `${i.path}: ${i.message}`);
};

describe('change manifest validation', () => {
  it('accepts the join-advisor example', () => {
    expect(validateFile(resolve(exampleDir, 'join-advisor.change.json')).ok).toBe(true);
  });

  it('rejects a wrong schemaVersion', () => {
    expect(messages({ ...example(), schemaVersion: '9.9' }).join()).toContain('schemaVersion');
  });

  it('flags duplicate ids across sections', () => {
    const m = example();
    m.risks[0].id = 'JA-S1';
    expect(messages(m).join()).toContain('duplicate id "JA-S1"');
  });

  it('flags an edge to an unknown component', () => {
    const m = example();
    m.edges[0].to = 'ghost';
    expect(messages(m).join()).toContain('unknown component "ghost"');
  });

  it('flags a contract whose symbol is not on the component surface', () => {
    const m = example();
    m.contracts[0].stub.symbol = 'Nope';
    expect(messages(m).join()).toContain('not in the surface');
  });

  it('flags a stub symbol that is not exported by the file', () => {
    const m = example();
    m.components[1].surface.push('Missing');
    m.contracts[0].stub.symbol = 'Missing';
    expect(messages(m).join()).toContain('not exported from');
  });

  it('flags a missing stub file', () => {
    const m = example();
    m.components[0].stubs = ['stubs/absent.ts'];
    expect(messages(m).join()).toContain('missing stub file');
  });

  it('requires an error scenario for each declared error behavior', () => {
    const m = example();
    m.contracts[2].scenarios.pop();
    expect(messages(m).join()).toContain('fewer error scenarios');
  });

  it('blocks approval while a blocking question is unresolved', () => {
    const m = example();
    m.openQuestions[0].blocking = true;
    expect(messages(m).join()).toContain('unresolved blocking questions');
  });

  it('allows draft status with blocking questions', () => {
    const m = example();
    m.status = 'draft';
    m.openQuestions[0].blocking = true;
    expect(messages(m)).toEqual([]);
  });

  it('flags a dangling risk reference', () => {
    const m = example();
    m.risks[0].relatesTo = ['JA-S404'];
    expect(messages(m).join()).toContain('unknown id "JA-S404"');
  });
});
