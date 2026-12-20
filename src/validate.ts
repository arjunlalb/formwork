import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { ChangeManifest } from './schema/manifest';

export interface Issue {
  path: string;
  message: string;
}

/** Every id in the manifest, with where it was declared. Used to catch duplicates and dangling refs. */
function collectIds(m: ChangeManifest) {
  const seen = new Map<string, string>();
  const dups: Issue[] = [];
  const add = (id: string | undefined, path: string) => {
    if (!id) return;
    const prev = seen.get(id);
    if (prev) dups.push({ path, message: `duplicate id "${id}" (first declared at ${prev})` });
    else seen.set(id, path);
  };
  m.components.forEach((c, i) => add(c.id, `components[${i}]`));
  m.edges.forEach((e, i) => add(e.id, `edges[${i}]`));
  m.contracts.forEach((c, i) => {
    add(c.id, `contracts[${i}]`);
    c.scenarios.forEach((s, j) => add(s.id, `contracts[${i}].scenarios[${j}]`));
  });
  m.stateMachines.forEach((s, i) => add(s.id, `stateMachines[${i}]`));
  m.invariants.forEach((x, i) => add(x.id, `invariants[${i}]`));
  m.decisions.forEach((x, i) => add(x.id, `decisions[${i}]`));
  m.migrations.forEach((x, i) => add(x.id, `migrations[${i}]`));
  m.risks.forEach((x, i) => add(x.id, `risks[${i}]`));
  m.nonFunctional.forEach((x, i) => add(x.id, `nonFunctional[${i}]`));
  m.openQuestions.forEach((x, i) => add(x.id, `openQuestions[${i}]`));
  return { seen, dups };
}

/** Structural cross-reference checks. Pure: no filesystem. */
export function crossCheck(m: ChangeManifest): Issue[] {
  const issues: Issue[] = [];
  const { seen, dups } = collectIds(m);
  issues.push(...dups);

  const componentIds = new Set(m.components.map((c) => c.id));
  const needComponent = (id: string, path: string) => {
    if (!componentIds.has(id)) issues.push({ path, message: `unknown component "${id}"` });
  };
  const needAny = (id: string | undefined, path: string) => {
    if (id && !seen.has(id)) issues.push({ path, message: `unknown id "${id}"` });
  };

  m.components.forEach((c, i) => {
    if (c.parent) needComponent(c.parent, `components[${i}].parent`);
    if (c.owner) needComponent(c.owner, `components[${i}].owner`);
    if (c.change !== 'remove' && c.surface.length > 0 && c.stubs.length === 0)
      issues.push({ path: `components[${i}]`, message: `"${c.id}" has a public surface but no stubs` });
  });

  m.edges.forEach((e, i) => {
    needComponent(e.from, `edges[${i}].from`);
    needComponent(e.to, `edges[${i}].to`);
    if (e.from === e.to) issues.push({ path: `edges[${i}]`, message: 'self-edge' });
    if (e.rule === 'forbidden' && e.double)
      issues.push({ path: `edges[${i}]`, message: '"double" only applies to allowed edges' });
  });

  const stubFilesByComponent = new Map(m.components.map((c) => [c.id, new Set(c.stubs)]));
  m.contracts.forEach((c, i) => {
    needComponent(c.component, `contracts[${i}].component`);
    const comp = m.components.find((x) => x.id === c.component);
    if (comp && !stubFilesByComponent.get(comp.id)?.has(c.stub.file))
      issues.push({ path: `contracts[${i}].stub`, message: `file "${c.stub.file}" is not a stub of component "${c.component}"` });
    if (comp && !comp.surface.includes(c.stub.symbol))
      issues.push({ path: `contracts[${i}].stub`, message: `symbol "${c.stub.symbol}" is not in the surface of "${c.component}"` });
    if (c.scenarios.length === 0 && (c.errors.length > 0 || c.postconditions.length > 0))
      issues.push({ path: `contracts[${i}]`, message: `"${c.id}" declares behavior but has no scenarios` });
    // every declared error should be exercised by at least one error scenario
    if (c.errors.length > c.scenarios.filter((s) => s.kind === 'error').length)
      issues.push({ path: `contracts[${i}]`, message: `"${c.id}" has ${c.errors.length} error behaviors but fewer error scenarios` });
  });

  m.stateMachines.forEach((s, i) => {
    needComponent(s.component, `stateMachines[${i}].component`);
    const states = new Set(s.states);
    if (!states.has(s.initial)) issues.push({ path: `stateMachines[${i}].initial`, message: `unknown state "${s.initial}"` });
    s.transitions.forEach((t, j) => {
      for (const k of ['from', 'to'] as const)
        if (!states.has(t[k])) issues.push({ path: `stateMachines[${i}].transitions[${j}].${k}`, message: `unknown state "${t[k]}"` });
      needAny(t.scenario, `stateMachines[${i}].transitions[${j}].scenario`);
    });
  });

  m.invariants.forEach((x, i) => x.scope.forEach((id, j) => needComponent(id, `invariants[${i}].scope[${j}]`)));
  m.decisions.forEach((x, i) => x.affects.forEach((id, j) => needAny(id, `decisions[${i}].affects[${j}]`)));
  m.risks.forEach((x, i) => x.relatesTo.forEach((id, j) => needAny(id, `risks[${i}].relatesTo[${j}]`)));
  m.nonFunctional.forEach((x, i) => x.relatesTo.forEach((id, j) => needAny(id, `nonFunctional[${i}].relatesTo[${j}]`)));
  m.migrations.forEach((x, i) => needAny(x.scenario, `migrations[${i}].scenario`));

  const blocking = m.openQuestions.filter((q) => q.blocking && !q.resolution);
  const locked: string[] = ['approved', 'implementing', 'implemented'];
  if (locked.includes(m.status) && blocking.length > 0)
    issues.push({ path: 'openQuestions', message: `status "${m.status}" with unresolved blocking questions: ${blocking.map((q) => q.id).join(', ')}` });

  return issues;
}

/** Filesystem checks: stub files exist and export the named symbols (textual check; verify step does the real one). */
export function checkStubs(m: ChangeManifest, manifestDir: string): Issue[] {
  const issues: Issue[] = [];
  m.components.forEach((c, i) =>
    c.stubs.forEach((f) => {
      if (!existsSync(resolve(manifestDir, f))) issues.push({ path: `components[${i}].stubs`, message: `missing stub file "${f}"` });
    }),
  );
  m.contracts.forEach((c, i) => {
    const p = resolve(manifestDir, c.stub.file);
    if (!existsSync(p)) return;
    const src = readFileSync(p, 'utf8');
    const re = new RegExp(`export\\s+(?:declare\\s+)?(?:abstract\\s+)?(?:interface|type|class|function|const|enum)\\s+${c.stub.symbol}\\b`);
    if (!re.test(src)) issues.push({ path: `contracts[${i}].stub`, message: `"${c.stub.symbol}" not exported from "${c.stub.file}"` });
  });
  return issues;
}

export type ValidationResult = { ok: true; manifest: ChangeManifest } | { ok: false; issues: Issue[] };

export function validateManifest(json: unknown, opts: { manifestDir?: string } = {}): ValidationResult {
  const parsed = ChangeManifest.safeParse(json);
  if (!parsed.success)
    return { ok: false, issues: parsed.error.issues.map((i) => ({ path: i.path.join('.') || '(root)', message: i.message })) };
  const issues = [...crossCheck(parsed.data), ...(opts.manifestDir ? checkStubs(parsed.data, opts.manifestDir) : [])];
  return issues.length ? { ok: false, issues } : { ok: true, manifest: parsed.data };
}

export function validateFile(file: string): ValidationResult {
  const path = resolve(file);
  return validateManifest(JSON.parse(readFileSync(path, 'utf8')), { manifestDir: dirname(path) });
}
