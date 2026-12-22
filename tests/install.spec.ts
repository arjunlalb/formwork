import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { describe, expect, it } from 'vitest';
import { applyInstall, mergeBlock, mergeMcpConfig, planInstall } from '../src/install';

const bin = resolve(__dirname, '../bin/formwork-cli');
const tmp = () => mkdtempSync(join(tmpdir(), 'fw-install-'));
const cli = (args: string[], cwd: string, home: string) => {
  const r = spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd, env: { ...process.env, HOME: home } });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

describe('merge helpers', () => {
  it('appends, replaces and preserves surrounding text in AGENTS.md', () => {
    const first = mergeBlock('# Mine\n\nkeep me\n', 'v1');
    expect(first).toContain('keep me');
    expect(first).toContain('v1');
    const second = mergeBlock(first, 'v2');
    expect(second).toContain('v2');
    expect(second).not.toContain('v1');
    expect(second.match(/>>> formwork >>>/g)).toHaveLength(1);
    expect(mergeBlock(second, 'v2')).toBe(second);
  });
  it('keeps other MCP servers and rejects non-JSON', () => {
    const merged = JSON.parse(mergeMcpConfig('{"mcpServers":{"other":{"command":"x"}},"extra":1}', { command: 'formwork-cli' }));
    expect(Object.keys(merged.mcpServers).sort()).toEqual(['formwork', 'other']);
    expect(merged.extra).toBe(1);
    expect(() => mergeMcpConfig('not json', {})).toThrow();
  });
});

describe('install', () => {
  it('plans without writing, then writes idempotently', () => {
    const cwd = tmp();
    const home = tmp();
    const plan = planInstall(['claude', 'agents-md', 'cursor', 'copilot', 'mcp'], { cwd, home });
    expect(plan.actions.every((a) => a.status === 'new')).toBe(true);
    expect(existsSync(join(cwd, 'AGENTS.md'))).toBe(false);
    const { written, failed } = applyInstall(plan.actions, [join(tmp(), 'fb')]);
    expect(failed).toEqual([]);
    expect(written.length).toBe(plan.actions.length);
    expect(existsSync(join(home, '.claude/skills/formwork/SKILL.md'))).toBe(true);
    expect(existsSync(join(cwd, '.cursor/rules/formwork.mdc'))).toBe(true);
    expect(existsSync(join(cwd, '.github/instructions/formwork.instructions.md'))).toBe(true);
    expect(JSON.parse(readFileSync(join(cwd, '.mcp.json'), 'utf8')).mcpServers.formwork.args).toEqual(['mcp']);
    expect(planInstall(['claude', 'agents-md', 'mcp'], { cwd, home }).actions.every((a) => a.status === 'unchanged')).toBe(true);
  });
  it('puts the Claude skill under home, never in the project', () => {
    const cwd = tmp();
    const home = tmp();
    applyInstall(planInstall(['claude'], { cwd, home }).actions, [join(tmp(), 'fb')]);
    expect(existsSync(join(home, '.claude/skills/formwork/SKILL.md'))).toBe(true);
    expect(existsSync(join(cwd, '.claude'))).toBe(false);
  });
  it('saves a copy for manual use when the direct write fails, and keeps going', () => {
    const cwd = tmp();
    const home = tmp();
    const unwritable = join(tmp(), 'locked');
    mkdirSync(unwritable);
    chmodSync(unwritable, 0o555);
    const fb = join(tmp(), 'fb');
    mkdirSync(join(cwd, '.cursor'));
    chmodSync(join(cwd, '.cursor'), 0o555);
    try {
      const { written, failed } = applyInstall(planInstall(['cursor', 'agents-md'], { cwd, home }).actions, [join(unwritable, 'x'), fb]);
      expect(failed).toHaveLength(1);
      expect(failed[0]!.action.target).toBe('cursor');
      expect(readFileSync(failed[0]!.fallback!, 'utf8')).toContain('formwork-cli validate');
      expect(failed[0]!.fallback!.startsWith(fb)).toBe(true);
      expect(written).toEqual([join(cwd, 'AGENTS.md')]);
    } finally {
      chmodSync(join(cwd, '.cursor'), 0o755);
      chmodSync(unwritable, 0o755);
    }
  });
  it('skips an unparseable .mcp.json instead of overwriting it', () => {
    const cwd = tmp();
    writeFileSync(join(cwd, '.mcp.json'), '{ nope');
    const plan = planInstall(['mcp'], { cwd, home: tmp() });
    expect(plan.actions).toHaveLength(0);
    expect(plan.skipped[0]).toContain('.mcp.json');
    expect(readFileSync(join(cwd, '.mcp.json'), 'utf8')).toBe('{ nope');
  });
  it('CLI is a dry run without --yes and rejects unknown targets', () => {
    const cwd = tmp();
    const home = tmp();
    const dry = cli(['install'], cwd, home);
    expect(dry.code).toBe(0);
    expect(dry.out).toContain('Dry run');
    expect(existsSync(join(cwd, 'AGENTS.md'))).toBe(false);
    expect(cli(['install', '--yes', '--target', 'cursor'], cwd, home).code).toBe(0);
    expect(existsSync(join(cwd, '.cursor/rules/formwork.mdc'))).toBe(true);
    expect(cli(['install', '--target', 'nope'], cwd, home).code).toBe(2);
    expect(cli(['validate', 'x', '--yes'], cwd, home).code).toBe(2);
  });
});

describe('mcp instructions, prompt and resources', () => {
  it('serves the workflow without any file copying', async () => {
    const client = new Client({ name: 'test', version: '0' });
    await client.connect(
      new StdioClientTransport({ command: process.execPath, args: [bin, 'mcp'], env: { ...(process.env as Record<string, string>) } }),
    );
    try {
      expect(client.getInstructions()).toContain('formwork manifest');
      expect((await client.listPrompts()).prompts.map((p) => p.name)).toContain('formwork');
      const prompt = await client.getPrompt({ name: 'formwork' });
      expect(JSON.stringify(prompt.messages)).toContain('formwork-cli validate');
      const uris = (await client.listResources()).resources.map((r) => r.uri).sort();
      expect(uris).toEqual(['formwork://reference', 'formwork://template', 'formwork://workflow']);
      const tpl = await client.readResource({ uri: 'formwork://template' });
      expect(JSON.parse((tpl.contents[0] as { text: string }).text)).toBeTypeOf('object');
    } finally {
      await client.close();
    }
  });
});
