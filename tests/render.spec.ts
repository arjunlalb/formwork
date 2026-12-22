import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { colorizeTs, extractStub, renderHtml } from '../src/render';
import { validateManifest } from '../src/validate';

const dir = resolve(__dirname, '../examples/join-advisor');
const raw = () => JSON.parse(readFileSync(resolve(dir, 'join-advisor.formwork.json'), 'utf8'));
const parse = (m: unknown) => {
  const r = validateManifest(m, { manifestDir: dir });
  if (!r.ok) throw new Error(r.issues.map((i) => `${i.path}: ${i.message}`).join('\n'));
  return r.manifest;
};

describe('render', () => {
  it('renders every schema section present in the example, with real stub signatures', () => {
    const html = renderHtml(parse(raw()), { manifestDir: dir });
    for (const s of [
      'Review brief',
      'Needs your attention',
      'Components &amp; edges',
      'Contracts &amp; scenarios',
      'Invariants',
      'Decisions',
      'Assumptions',
      'Risks',
      'Open questions',
    ]) {
      expect(html).toContain(s);
    }
    expect(html).toContain('Approved, unchanged since approval');
    expect(html).toContain('forbidden');
    expect(html).toContain('<pre>');
  });

  it('embeds full stub files and cross-links contracts and components to them', () => {
    const html = renderHtml(parse(raw()), { manifestDir: dir });
    expect(html).toContain('Stubs (full source)');
    expect(html).toMatch(/<details class="card stub" id="stub-stubs-schema-join-advisor-ts"/);
    expect(html).toMatch(/id="sym-stubs-schema-join-advisor-ts-SchemaJoinAdvisor"/);
    expect(html).toContain('href="#sym-stubs-schema-join-advisor-ts-SchemaJoinAdvisor"');
    expect(html).toContain('href="#stub-stubs-api-factory-ts"');
  });

  it('flags a spec edited after approval', () => {
    const m = raw();
    m.title = 'Edited after approval';
    const r = validateManifest(m, { manifestDir: dir });
    expect(r.ok).toBe(false); // validator blocks; renderer must still be able to show a stale approval
    const m2 = raw();
    const parsed = parse({ ...m2, status: 'draft' });
    parsed.title = 'Edited';
    parsed.approval = m2.approval;
    expect(renderHtml(parsed)).toContain('Spec changed after approval');
  });

  it('renders state machines, migrations, blocking questions and escapes html', () => {
    const m = raw();
    m.status = 'draft';
    delete m.approval;
    m.title = '<script>alert(1)</script>';
    const first = m.components[0].id;
    m.stateMachines = [
      {
        id: 'SM1',
        component: first,
        states: ['idle', 'busy', 'done'],
        initial: 'idle',
        transitions: [
          { from: 'idle', to: 'busy', trigger: 'start' },
          { from: 'busy', to: 'idle', trigger: 'cancel', guard: 'not committed' },
          { from: 'busy', to: 'done', trigger: 'finish' },
          { from: 'done', to: 'done', trigger: 'noop' },
        ],
      },
    ];
    m.migrations = [{ id: 'MG1', description: 'Old callers break', affectedConsumers: ['pkg-a'] }];
    m.openQuestions.push({ id: 'OQ9', question: 'Which one?', blocking: true });
    const html = renderHtml(parse(m), { manifestDir: dir });
    expect(html).toContain('State machines');
    expect(html).toContain('Breaking migrations');
    expect(html).toContain('blocking question');
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script&gt;');
  });

  it('does not corrupt comments that contain keywords', () => {
    const m = parse(raw());
    const html = renderHtml(m, { manifestDir: dir });
    expect(html).not.toMatch(/class="cm">[^<]*class="/);
    expect(html).not.toContain('class="cm">/**\n');
    expect(html).not.toMatch(/<span class="cm">[^<]*<span/);
  });

  it('extracts declarations with their JSDoc', () => {
    const src = '/** doc */\nexport interface A {\n  x: { y: number };\n}\nexport type B = 1;\n';
    expect(extractStub(src, 'A')).toBe('/** doc */\nexport interface A {\n  x: { y: number };\n}');
    expect(extractStub(src, 'B')).toBe('export type B = 1;');
    expect(extractStub(src, 'Nope')).toBeNull();
  });
});

describe('colorizeTs', () => {
  it('leaves keywords inside string literals alone', async () => {
    const { colorizeTs } = await import('../src/render');
    expect(colorizeTs('code: \'type-mismatch\' | "class"')).toBe("code: 'type-mismatch' | &quot;class&quot;");
  });

  it('keeps keywords inside comments intact (class, type, export)', async () => {
    const { colorizeTs } = await import('../src/render');
    const out = colorizeTs('/** a class of type */\nexport interface X {\n  /** start_time typed by the class */\n  v: number;\n}');
    expect(out).toBe(
      '<span class="cm">/** a class of type */</span>\n<span class="kw">export</span> <span class="kw">interface</span> X {\n  <span class="cm">/** start_time typed by the class */</span>\n  v: number;\n}',
    );
  });

  it('wraps multi-line comments per line so every newline sits between balanced spans', () => {
    const out = colorizeTs('/**\n * a class\n */\nexport const x = 1;');
    for (const line of out.split('\n')) {
      expect((line.match(/<span/g) ?? []).length).toBe((line.match(/<\/span>/g) ?? []).length);
    }
  });

  it('highlights import and from-in-import but not a field named from', () => {
    const out = colorizeTs("import type { A } from 'x';\nexport interface E { from: string }");
    expect(out).toContain('<span class="kw">import</span>');
    expect(out).toContain('<span class="kw">from</span> \'x\'');
    expect(out).not.toContain('<span class="kw">from</span>:');
  });

  it('size banner lists every counted part and flags the limit', () => {
    const m = parse(raw());
    const html = renderHtml(m, { manifestDir: dir });
    expect(html).toMatch(/Review size \d+<\/b> of 40/);
    expect(html).toContain('assumption');
    expect(html).toContain('decision');
  });

  it('shows guarantee coverage when scenarios declare covers', () => {
    const j = raw();
    j.status = 'draft';
    delete j.approval;
    const c = j.contracts[0];
    c.scenarios[0].covers = [1];
    const html = renderHtml(parse(j), { manifestDir: dir });
    expect(html).toContain('>G1<');
    expect(html).toContain('covers G1');
    expect(html).toContain('no scenario');
  });

  it('says so when no allowed edges are declared', () => {
    const j = raw();
    j.status = 'draft';
    delete j.approval;
    j.edges = j.edges.filter((e: { rule?: string }) => e.rule === 'forbidden');
    const html = renderHtml(parse(j), { manifestDir: dir });
    expect(html).toContain('no allowed edges declared');
  });

  it('has a theme toggle with saved preference and both palettes', () => {
    const html = renderHtml(parse(raw()), { manifestDir: dir });
    expect(html).toContain('id="theme"');
    expect(html).toContain("localStorage.getItem('fw-theme')");
    expect(html).toContain(':root[data-theme=dark]{');
    expect(html).toContain('prefers-color-scheme:dark');
    expect(html).toContain(':root:not([data-theme=light])');
  });
});
