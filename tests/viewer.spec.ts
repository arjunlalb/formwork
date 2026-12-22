import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { inspect, inventory, keyOf, listTable } from '../src/inventory';
import { loadRegistry, refreshRoots, registerManifest, registryPath, scanForManifests, trackDir, untrack } from '../src/registry';
import { DEFAULT_PORT, startViewer } from '../src/viewer/server';
import { exampleDir } from './helpers';

const tmp = (p: string) => mkdtempSync(join(tmpdir(), p));
const bin = resolve(__dirname, '../bin/formwork-cli');

let repo: string;
let manifest: string;
beforeEach(() => {
  process.env.FORMWORK_HOME = tmp('fw-reg-');
  repo = tmp('fw-repo-');
  mkdirSync(join(repo, '.git'));
  cpSync(exampleDir, join(repo, 'docs/changes/join-advisor'), { recursive: true });
  // dependency folders must never be scanned
  mkdirSync(join(repo, 'node_modules/x'), { recursive: true });
  writeFileSync(join(repo, 'node_modules/x/a.formwork.json'), '{}');
  manifest = join(repo, 'docs/changes/join-advisor/join-advisor.formwork.json');
});

describe('registry', () => {
  it('scans for manifests wherever the user keeps them, skipping node_modules', () => {
    expect(scanForManifests(repo)).toEqual([manifest]);
  });
  it('tracks a folder and is idempotent', () => {
    expect(trackDir(repo).added).toBe(1);
    expect(trackDir(repo).added).toBe(0);
    const r = loadRegistry();
    expect(r.manifests).toEqual([manifest]);
    expect(r.roots).toEqual([repo]);
  });
  it('rescans tracked roots for new manifests', () => {
    trackDir(repo);
    cpSync(join(repo, 'docs/changes/join-advisor'), join(repo, 'other/place'), { recursive: true });
    expect(refreshRoots()).toBe(1);
    expect(loadRegistry().manifests).toHaveLength(2);
  });
  it('registers single files and ignores missing ones', () => {
    expect(registerManifest(manifest)).toBe(true);
    expect(registerManifest(manifest)).toBe(false);
    expect(registerManifest(join(repo, 'nope.formwork.json'))).toBe(false);
  });
  it('untracks by path, folder and missing, never deleting files', () => {
    trackDir(repo);
    expect(untrack([join(repo, 'docs')])).toEqual([manifest]);
    expect(readFileSync(manifest, 'utf8')).toContain('join-advisor');
    trackDir(repo);
    rmSync(join(repo, 'docs/changes/join-advisor'), { recursive: true });
    expect(untrack([], { missing: true })).toEqual([manifest]);
  });
  it('survives a corrupt registry file', () => {
    mkdirSync(resolve(registryPath(), '..'), { recursive: true });
    writeFileSync(registryPath(), '{nope');
    expect(loadRegistry().manifests).toEqual([]);
  });
});

describe('inventory', () => {
  it('summarizes a healthy approved manifest', () => {
    const e = inspect(manifest);
    expect(e).toMatchObject({
      health: 'ok',
      id: 'join-advisor',
      status: 'approved',
      drift: false,
      repo,
      relPath: 'docs/changes/join-advisor/join-advisor.formwork.json',
    });
    expect(e.counts.scenarios).toBe(11);
    expect(e.key).toBe(keyOf(manifest));
  });
  it('flags drift when a stub changes after approval', () => {
    const stub = join(repo, 'docs/changes/join-advisor/stubs/schema-join-advisor.ts');
    writeFileSync(stub, readFileSync(stub, 'utf8') + '\n// edited\n');
    const e = inspect(manifest);
    expect(e.health).toBe('invalid');
    expect(e.drift).toBe(true);
  });
  it('still lists an invalid manifest and a missing one', () => {
    const bad = join(repo, 'bad.formwork.json');
    writeFileSync(bad, JSON.stringify({ id: 'x', title: 'Broken', status: 'draft' }));
    expect(inspect(bad)).toMatchObject({ health: 'invalid', id: 'x', title: 'Broken' });
    expect(inspect(join(repo, 'gone.formwork.json')).health).toBe('missing');
  });
  it('renders a table', () => {
    expect(listTable([])).toMatch(/No manifests tracked/);
    expect(listTable(inventory([manifest]))).toContain('join-advisor');
  });
});

describe('cli registry commands', () => {
  const run = (...args: string[]) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', env: process.env });
  it('track, list --json, untrack', () => {
    expect(run('track', repo).stdout).toContain('1 manifest(s) found');
    const list = JSON.parse(run('list', '--json').stdout);
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('join-advisor');
    expect(run('untrack', manifest).stdout).toContain('untracked');
    expect(run('list').stdout).toMatch(/No manifests tracked/);
  });
  it('validating a manifest registers it automatically', () => {
    run('validate', manifest);
    expect(loadRegistry().manifests).toEqual([manifest]);
  });
  it('rejects bad usage', () => {
    expect(run('track').status).toBe(2);
    expect(run('serve', '--port', 'abc').status).toBe(2);
    expect(run('list', '--port', '1').status).toBe(2);
  });
});

describe('viewer server', () => {
  let server: Server;
  let base: string;
  let port: number;
  beforeAll(async () => {
    process.env.FORMWORK_HOME = tmp('fw-viewer-');
    const v = await startViewer(0);
    server = v.server;
    port = v.port;
    base = `http://127.0.0.1:${port}`;
  });
  afterAll(() => new Promise((r) => server.close(() => r(undefined))));
  beforeEach(() => {
    process.env.FORMWORK_HOME = tmp('fw-viewer-');
    trackDir(repo);
  });

  it('defaults to an uncommon port', () => {
    expect(DEFAULT_PORT).toBeGreaterThan(40000);
  });
  it('serves the app shell', async () => {
    const r = await fetch(base + '/');
    expect(r.status).toBe(200);
    expect(await r.text()).toContain('formwork');
  });
  it('lists tracked manifests', async () => {
    const list = (await (await fetch(base + '/api/manifests')).json()) as { id: string; key: string }[];
    expect(list.map((e) => e.id)).toEqual(['join-advisor']);
  });
  it('renders the review page and raw json for a tracked key', async () => {
    const key = keyOf(manifest);
    const review = await fetch(`${base}/m/${key}/review?theme=dark`);
    const html = await review.text();
    expect(review.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(html).toContain('data-theme="dark"');
    expect(html).toContain('join-advisor');
    const raw = await fetch(`${base}/api/m/${key}/raw`);
    expect(JSON.parse(await raw.text()).id).toBe('join-advisor');
  });
  it('shows problems instead of a page for an invalid manifest', async () => {
    const bad = join(repo, 'bad.formwork.json');
    writeFileSync(bad, JSON.stringify({ id: 'x' }));
    registerManifest(bad);
    const html = await (await fetch(`${base}/m/${keyOf(bad)}/review`)).text();
    expect(html).toContain('This manifest has problems');
  });
  it('only serves tracked manifests, never arbitrary paths', async () => {
    expect((await fetch(`${base}/m/0123456789/review`)).status).toBe(404);
    expect((await fetch(`${base}/api/m/..%2F..%2Fetc%2Fpasswd/raw`)).status).toBe(404);
  });
  it('is read-only and rejects foreign Host headers', async () => {
    expect((await fetch(base + '/api/manifests', { method: 'POST' })).status).toBe(405);
    const status = await new Promise<number>((res, rej) => {
      const req = request({ host: '127.0.0.1', port, path: '/', headers: { Host: 'evil.example' } }, (r) => res(r.statusCode ?? 0));
      req.on('error', rej).end();
    });
    expect(status).toBe(403);
  });
  it('reports a busy port clearly', async () => {
    await expect(startViewer(port)).rejects.toThrow(/in use/);
  });
});
