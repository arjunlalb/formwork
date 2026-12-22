import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { updateSelf } from '../src/update';

const git = (cwd: string, ...a: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

describe('updateSelf', () => {
  it('refuses a directory that is not a git checkout', () => {
    const r = updateSelf(mkdtempSync(join(tmpdir(), 'fw-nogit-')));
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/not a git checkout/);
  });

  it('fast-forwards from the remote and reports up to date afterwards', () => {
    const base = mkdtempSync(join(tmpdir(), 'fw-upd-'));
    const origin = join(base, 'origin');
    const a = join(base, 'a');
    const b = join(base, 'b');
    const seed = join(base, 'seed');
    git(base, 'init', '-q', '--bare', '-b', 'main', origin);
    git(base, 'init', '-q', '-b', 'main', seed);
    writeFileSync(join(seed, 'f.txt'), '1');
    git(seed, 'add', '.');
    git(seed, 'commit', '-qm', 'one');
    git(seed, 'push', '-q', origin, 'main');
    git(base, 'clone', '-q', origin, a);
    git(base, 'clone', '-q', origin, b);
    writeFileSync(join(b, 'f.txt'), '2');
    git(b, 'commit', '-qam', 'two');
    git(b, 'push', '-q', 'origin', 'main');

    const first = updateSelf(a);
    expect(first.ok).toBe(true);
    expect(first.changed).toBe(true);
    expect(first.steps[0]).toMatch(/pulled 1 commit/);
    const second = updateSelf(a);
    expect(second).toMatchObject({ ok: true, changed: false });
  });
});

describe('install --check', () => {
  const cli = resolve(__dirname, '../bin/formwork-cli');
  const run = (cwd: string, home: string, ...args: string[]) =>
    spawnSync(process.execPath, [cli, 'install', ...args], { cwd, encoding: 'utf8', env: { ...process.env, HOME: home } });

  it('exits 1 when stale and 0 once installed', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'fw-chk-'));
    const home = mkdtempSync(join(tmpdir(), 'fw-home-'));
    const target = ['--target', 'agents-md'];
    expect(run(cwd, home, ...target, '--check').status).toBe(1);
    expect(run(cwd, home, ...target, '--yes').status).toBe(0);
    const r = run(cwd, home, ...target, '--check');
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/Up to date/);
  });
});
