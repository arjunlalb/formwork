import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { draftExample, exampleDir } from './helpers';

const cli = resolve(__dirname, '../src/cli.ts');
const run = (...args: string[]) => {
  const r = spawnSync(process.execPath, ['--import', 'tsx', cli, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

let dir: string;
let manifest: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'fw-cli-'));
  cpSync(exampleDir, dir, { recursive: true });
  manifest = join(dir, 'm.formwork.json');
  writeFileSync(manifest, JSON.stringify(draftExample(), null, 2));
});

describe('cli', () => {
  it('validates a manifest', () => {
    const r = run(manifest);
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/^OK /);
  });

  it('reports a missing file without a stack trace', () => {
    const r = run(join(dir, 'nope.json'));
    expect(r.code).toBe(1);
    expect(r.err).toMatch(/cannot read file/);
    expect(r.err).not.toMatch(/at .*\(.*:\d+:\d+\)/);
  });

  it('reports invalid JSON without a stack trace', () => {
    const bad = join(dir, 'bad.json');
    writeFileSync(bad, '{bad');
    const r = run(bad);
    expect(r.code).toBe(1);
    expect(r.err).toMatch(/not valid JSON/);
    expect(r.err).not.toMatch(/at .*\(.*:\d+:\d+\)/);
    expect(run('approve', bad, '--by', 'x').code).toBe(1);
  });

  it('exits 2 with usage when arguments are wrong', () => {
    expect(run().code).toBe(2);
    expect(run('approve', manifest).code).toBe(2);
    expect(run('approve', manifest, '--by').code).toBe(2);
    expect(run('render', manifest, '--out').code).toBe(2);
    expect(run(manifest, '--bogus').code).toBe(2);
    expect(run('render', manifest, '--by', 'x').code).toBe(2);
    expect(run(manifest, manifest).code).toBe(2);
  });

  it('renders to the --out path', () => {
    const out = join(dir, 'out.html');
    const r = run('render', manifest, '--out', out);
    expect(r.code).toBe(0);
    expect(readFileSync(out, 'utf8')).toContain('<!doctype html>');
  });

  it('approves, then the manifest validates as approved', () => {
    const r = run('approve', manifest, '--by', 'Tester');
    expect(r.code).toBe(0);
    const saved = JSON.parse(readFileSync(manifest, 'utf8'));
    expect(saved.status).toBe('approved');
    expect(saved.approval.by).toBe('Tester');
    expect(run(manifest).out).toMatch(/\[approved\]/);
  });
});
