import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractStub } from '../src/render';
import { declarationRegex, escapeRegExp, lexicalStubProblem, readStubFile, resolveStub } from '../src/stubs';
import { validateManifest } from '../src/validate';
import { draftExample, exampleDir } from './helpers';

describe('stub path containment', () => {
  it('flags ../ and absolute paths lexically', () => {
    expect(lexicalStubProblem('stubs/a.ts')).toBeNull();
    expect(lexicalStubProblem('./stubs/a.ts')).toBeNull();
    expect(lexicalStubProblem('../secret.ts')).toMatch(/escapes/);
    expect(lexicalStubProblem('stubs/../../secret.ts')).toMatch(/escapes/);
    expect(lexicalStubProblem('/etc/hosts')).toMatch(/relative/);
  });

  it('refuses to read a stub outside the manifest directory', () => {
    const root = mkdtempSync(join(tmpdir(), 'fw-'));
    const dir = join(root, 'sub');
    mkdirSync(dir);
    writeFileSync(join(root, 'secret.ts'), 'SECRET');
    writeFileSync(join(dir, 'ok.ts'), 'export const A = 1;');
    expect(readStubFile(dir, '../secret.ts')).toBeNull();
    expect(readStubFile(dir, 'ok.ts')).toContain('export const A');
  });

  it('refuses a symlink that points outside the manifest directory', () => {
    const root = mkdtempSync(join(tmpdir(), 'fw-'));
    const dir = join(root, 'sub');
    mkdirSync(dir);
    writeFileSync(join(root, 'secret.ts'), 'SECRET');
    symlinkSync(join(root, 'secret.ts'), join(dir, 'link.ts'));
    expect(resolveStub(dir, 'link.ts')).toBeNull();
    expect(readStubFile(dir, 'link.ts')).toBeNull();
  });

  it('validation rejects a component stub that climbs out of the manifest directory', () => {
    const m = draftExample();
    m.components[0].stubs.push('../secret.ts');
    const r = validateManifest(m, { manifestDir: exampleDir });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.issues.map((i) => i.message).join('\n')).toMatch(/escapes the manifest directory/);
  });

  it('validation rejects a contract stub that climbs out of the manifest directory', () => {
    const m = draftExample();
    m.contracts[0].stub.file = '../../README.md';
    const r = validateManifest(m, { manifestDir: exampleDir });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.issues.some((i) => i.path === 'contracts[0].stub' && /escapes/.test(i.message))).toBe(true);
  });
});

describe('symbol patterns', () => {
  it('escapes regex metacharacters', () => {
    expect(escapeRegExp('a.b(c)$')).toBe('a\\.b\\(c\\)\\$');
  });

  it('does not throw on a symbol with regex metacharacters', () => {
    expect(() => declarationRegex('Foo(')).not.toThrow();
    expect(extractStub('export interface Foo { a: 1 }', 'Foo(')).toBeNull();
  });

  it('matches a symbol containing $ literally', () => {
    expect(declarationRegex('$store').test('export const $store = 1;')).toBe(true);
  });

  it('matches whole identifiers only', () => {
    expect(declarationRegex('Foo').test('export interface FooBar {}')).toBe(false);
    expect(declarationRegex('Foo').test('export interface Foo {}')).toBe(true);
  });

  it('validation reports (not throws) for a symbol with metacharacters', () => {
    const m = draftExample();
    m.contracts[0].stub.symbol = 'Foo(';
    const r = validateManifest(m, { manifestDir: exampleDir });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.issues[0]?.message).toMatch(/not exported/);
  });
});
