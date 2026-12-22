import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { describe, expect, it } from 'vitest';
import { buildDist, TARGETS, writeDist } from '../src/dist';
import { MARKER, detectShell, exportLine, setupPath } from '../src/setup';
import { deriveTestPlan } from '../src/testplan';
import { Formwork } from '../src/schema/manifest';
import { example, examplePath } from './helpers';

const bin = resolve(__dirname, '../bin/formwork-cli');
const tmp = (p: string) => mkdtempSync(join(tmpdir(), p));
const run = (args: string[], env: Record<string, string> = {}) => {
  const r = spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

describe('test plan', () => {
  const plan = deriveTestPlan(Formwork.parse(example()));
  it('puts the scenario id first in each scenario test name', () => {
    const scenarios = plan.tests.filter((t) => t.source === 'scenario');
    expect(scenarios.length).toBeGreaterThan(0);
    for (const t of scenarios) expect(t.name.startsWith(`${t.id}: `)).toBe(true);
  });
  it('covers every scenario in the manifest', () => {
    const m = example();
    const ids = m.contracts.flatMap((c: { scenarios: { id: string }[] }) => c.scenarios.map((s) => s.id));
    expect(plan.tests.filter((t) => t.source === 'scenario').map((t) => t.id)).toEqual(ids);
  });
  it('turns forbidden edges into architecture tests', () => {
    const forbidden = plan.tests.filter((t) => t.source === 'forbidden-edge');
    expect(forbidden.every((t) => t.level === 'architecture' && t.priority === 'high')).toBe(true);
  });
  it('is deterministic', () => {
    expect(deriveTestPlan(Formwork.parse(example()))).toEqual(plan);
  });
});

describe('setup', () => {
  it('appends the PATH block once', () => {
    const home = tmp('fw-home-');
    writeFileSync(join(home, '.zshrc'), 'alias x=y');
    const a = setupPath({ binDir: '/opt/fw/bin', home, shell: 'zsh' });
    const b = setupPath({ binDir: '/opt/fw/bin', home, shell: 'zsh' });
    expect(a.ok && b.ok).toBe(true);
    const rc = readFileSync(join(home, '.zshrc'), 'utf8');
    expect(rc.startsWith('alias x=y\n')).toBe(true);
    expect(rc.split(MARKER)).toHaveLength(2);
    expect(rc).toContain('export PATH="/opt/fw/bin:$PATH"');
    expect(b.message).toMatch(/Already configured/);
  });
  it('uses fish syntax for fish', () => {
    expect(exportLine('fish', '/b')).toBe('fish_add_path "/b"');
    expect(detectShell('/usr/local/bin/fish')).toBe('fish');
    expect(detectShell('/bin/tcsh')).toBe('other');
  });
  it('falls back to manual instructions when the rc file cannot be written', () => {
    const home = tmp('fw-home-');
    const rc = join(home, '.zshrc');
    writeFileSync(rc, '');
    chmodSync(rc, 0o444);
    if (process.getuid?.() === 0) return; // root ignores file modes
    const r = setupPath({ binDir: '/opt/fw/bin', home, shell: 'zsh' });
    expect(r.ok).toBe(false);
    expect(r.fallback).toContain('export PATH="/opt/fw/bin:$PATH"');
    expect(r.fallback).toContain('/opt/fw/bin/formwork-cli');
  });
  it('falls back for an unrecognized shell without touching anything', () => {
    const home = tmp('fw-home-');
    const r = setupPath({ binDir: '/b', home, shell: 'other' });
    expect(r.ok).toBe(false);
    expect(r.fallback).toContain('PATH');
  });
  it('--print only prints the line', () => {
    const home = tmp('fw-home-');
    const r = setupPath({ binDir: '/b', home, shell: 'bash', print: true });
    expect(r.message).toBe('export PATH="/b:$PATH"');
    expect(existsSync(join(home, '.bashrc'))).toBe(false);
  });
});

describe('dist', () => {
  it('generates every target without referencing removed wrapper scripts', () => {
    const files = buildDist(TARGETS);
    expect(Object.keys(files).length).toBeGreaterThanOrEqual(8);
    for (const [name, content] of Object.entries(files)) {
      expect(content, name).not.toMatch(/scripts\/(validate|render|approve)\.sh/);
    }
    expect(files['claude/skills/formwork/SKILL.md']).toMatch(/^---\nname: formwork\n/);
    expect(files['cursor/.cursor/rules/formwork.mdc']).toContain('formwork-cli validate');
    expect(JSON.parse(files['mcp/mcp.json']!).mcpServers.formwork.args).toEqual(['mcp']);
  });
  it('writes files to the output folder via the CLI', () => {
    const out = join(tmp('fw-dist-'), 'dist');
    const r = run(['dist', '--out', out, '--target', 'cursor']);
    expect(r.code).toBe(0);
    expect(existsSync(join(out, 'cursor/.cursor/rules/formwork.mdc'))).toBe(true);
    expect(existsSync(join(out, 'claude'))).toBe(false);
    expect(writeDist(out, ['mcp'])).toContain('mcp/mcp.json');
  });
  it('rejects unknown targets', () => {
    expect(run(['dist', '--target', 'nope']).code).toBe(2);
  });
});

describe('cli surface', () => {
  it('prints tests as markdown and json', () => {
    expect(run(['tests', examplePath]).out).toMatch(/^# Test plan: join-advisor/);
    expect(JSON.parse(run(['tests', examplePath, '--json']).out).tests.length).toBeGreaterThan(0);
  });
  it('validate --json reports problems with exit 1', () => {
    const dir = tmp('fw-bad-');
    const f = join(dir, 'x.formwork.json');
    writeFileSync(f, '{}');
    const r = run(['validate', f, '--json']);
    expect(r.code).toBe(1);
    expect(JSON.parse(r.out).ok).toBe(false);
  });
  it('prints template, reference and guide', () => {
    expect(JSON.parse(run(['template']).out).schemaVersion).toBe('0.2');
    expect(run(['reference']).out).toContain('field guide');
    expect(run(['guide']).out).toContain('## Workflow');
  });
  it('setup --print does not touch HOME', () => {
    const home = tmp('fw-home-');
    const r = run(['setup', '--print'], { HOME: home, SHELL: '/bin/zsh' });
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/^export PATH=".*\/bin:\$PATH"/);
    expect(existsSync(join(home, '.zshrc'))).toBe(false);
  });
  it('setup writes the rc file and is idempotent in a temp HOME', () => {
    const home = tmp('fw-home-');
    mkdirSync(home, { recursive: true });
    expect(run(['setup'], { HOME: home, SHELL: '/bin/zsh' }).code).toBe(0);
    expect(run(['setup'], { HOME: home, SHELL: '/bin/zsh' }).out).toMatch(/Already configured/);
    expect(readFileSync(join(home, '.zshrc'), 'utf8').split(MARKER)).toHaveLength(2);
  });
  it('rejects flags that do not belong to the command', () => {
    expect(run(['tests', examplePath, '--by', 'x']).code).toBe(2);
    expect(run(['setup', '--out', 'x']).code).toBe(2);
  });
});

describe('mcp server', () => {
  it('lists tools, validates, plans, and exposes no approve tool', async () => {
    const client = new Client({ name: 'test', version: '0' });
    await client.connect(
      new StdioClientTransport({ command: process.execPath, args: [bin, 'mcp'], env: { ...(process.env as Record<string, string>) } }),
    );
    try {
      const names = (await client.listTools()).tools.map((t) => t.name).sort();
      expect(names).toEqual(['formwork_guide', 'formwork_render', 'formwork_test_plan', 'formwork_validate']);
      expect(names.some((n) => /approve/.test(n))).toBe(false);

      const val = (await client.callTool({ name: 'formwork_validate', arguments: { path: examplePath } })) as {
        content: { text: string }[];
        isError?: boolean;
      };
      expect(val.isError).toBeFalsy();
      expect(JSON.parse(val.content[0]!.text).id).toBe('join-advisor');

      const plan = (await client.callTool({ name: 'formwork_test_plan', arguments: { path: examplePath } })) as {
        content: { text: string }[];
      };
      expect(JSON.parse(plan.content[0]!.text).tests.length).toBeGreaterThan(0);

      const bad = (await client.callTool({ name: 'formwork_validate', arguments: { path: '/nonexistent.formwork.json' } })) as {
        isError?: boolean;
      };
      expect(bad.isError).toBe(true);

      const guide = (await client.callTool({ name: 'formwork_guide', arguments: { topic: 'template' } })) as {
        content: { text: string }[];
      };
      expect(JSON.parse(guide.content[0]!.text).schemaVersion).toBe('0.2');
    } finally {
      await client.close();
    }
  }, 30_000);
});
