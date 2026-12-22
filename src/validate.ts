import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { ZodError } from 'zod';
import { computeDigest } from './digest';
import { Formwork } from './schema/manifest';
import { declarationRegex, lexicalStubProblem, readStubFile, resolveStub } from './stubs';

export interface Issue {
  path: string;
  message: string;
}

/** Warn when a manifest holds more reviewable items than this: consider splitting the change. */
export const REVIEW_SIZE_WARN = 40;

const LOCKED = ['approved', 'implementing', 'implemented'];

/** True once a manifest is an approved spec (approved, implementing or implemented). */
export const isLocked = (status: string): boolean => LOCKED.includes(status);

/** Zod issues as our own `Issue`s. */
export const zodIssues = (error: ZodError): Issue[] =>
  error.issues.map((i) => ({ path: i.path.join('.') || '(root)', message: i.message }));

/** Every id in the manifest, with where it was declared. Used to catch duplicates and dangling refs. */
function collectIds(m: Formwork) {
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
  m.assumptions.forEach((x, i) => add(x.id, `assumptions[${i}]`));
  m.openQuestions.forEach((x, i) => add(x.id, `openQuestions[${i}]`));
  return { seen, dups };
}

/** Number of things a human has to look at. Used for the size warning. */
export function reviewSize(m: Formwork): number {
  return (
    m.components.length +
    m.edges.length +
    m.contracts.length +
    m.stateMachines.length +
    m.invariants.length +
    m.decisions.length +
    m.risks.length +
    m.migrations.length +
    m.assumptions.length +
    m.openQuestions.length +
    m.contracts.reduce((n, c) => n + c.scenarios.length, 0)
  );
}

/**
 * Structural cross-reference checks. Reads no files itself; `manifestDir` is only used to hash stubs when
 * comparing the approval digest. Returns blocking issues and non-blocking warnings.
 */
export function crossCheck(m: Formwork, manifestDir?: string): { issues: Issue[]; warnings: Issue[] } {
  const issues: Issue[] = [];
  const warnings: Issue[] = [];
  const { seen, dups } = collectIds(m);
  issues.push(...dups);

  const componentIds = new Set(m.components.map((c) => c.id));
  const needComponent = (id: string, path: string) => {
    if (!componentIds.has(id)) issues.push({ path, message: `unknown component "${id}"` });
  };
  const needAny = (id: string | undefined, path: string) => {
    if (id && !seen.has(id)) issues.push({ path, message: `unknown id "${id}"` });
  };

  m.components.forEach((c, i) =>
    c.stubs.forEach((f) => {
      const problem = lexicalStubProblem(f);
      if (problem) issues.push({ path: `components[${i}].stubs`, message: `"${f}": ${problem}` });
    }),
  );
  m.contracts.forEach((c, i) => {
    const problem = lexicalStubProblem(c.stub.file);
    if (problem) issues.push({ path: `contracts[${i}].stub`, message: `"${c.stub.file}": ${problem}` });
  });

  m.edges.forEach((e, i) => {
    needComponent(e.from, `edges[${i}].from`);
    needComponent(e.to, `edges[${i}].to`);
    if (e.from === e.to) issues.push({ path: `edges[${i}]`, message: 'self-edge' });
  });

  m.contracts.forEach((c, i) => {
    const label = c.id ?? c.stub.symbol;
    needComponent(c.component, `contracts[${i}].component`);
    const comp = m.components.find((x) => x.id === c.component);
    if (comp && !comp.stubs.includes(c.stub.file))
      issues.push({ path: `contracts[${i}].stub`, message: `file "${c.stub.file}" is not a stub of component "${c.component}"` });
    if (c.scenarios.length === 0 && (c.errors.length > 0 || c.guarantees.length > 0))
      issues.push({ path: `contracts[${i}]`, message: `"${label}" declares behavior but has no scenarios` });
    if (c.errors.length > c.scenarios.filter((s) => s.kind === 'error').length)
      issues.push({ path: `contracts[${i}]`, message: `"${label}" has ${c.errors.length} error behaviors but fewer error scenarios` });

    const covered = new Set<number>();
    c.scenarios.forEach((s, j) =>
      (s.covers ?? []).forEach((n) => {
        if (n > c.guarantees.length)
          issues.push({
            path: `contracts[${i}].scenarios[${j}].covers`,
            message: `"${s.id}" covers guarantee ${n} but "${label}" has ${c.guarantees.length}`,
          });
        else covered.add(n);
      }),
    );
    const anyCovers = c.scenarios.some((s) => s.covers !== undefined);
    const uncovered = c.guarantees.map((_, k) => k + 1).filter((n) => !covered.has(n));
    if (anyCovers && uncovered.length > 0)
      warnings.push({ path: `contracts[${i}]`, message: `"${label}" guarantee(s) ${uncovered.join(', ')} have no covering scenario` });
    if (!anyCovers && c.guarantees.length > 0 && c.scenarios.length > 0)
      warnings.push({
        path: `contracts[${i}]`,
        message: `"${label}" has no scenario \`covers\`; cannot tell which guarantees are exemplified`,
      });
  });

  const contractedComponents = new Set(m.contracts.map((c) => c.component));
  const machineComponents = new Set(m.stateMachines.map((s) => s.component));
  m.components.forEach((c, i) => {
    if (c.change !== 'remove' && !contractedComponents.has(c.id) && !machineComponents.has(c.id))
      warnings.push({
        path: `components[${i}]`,
        message: `${c.change} component "${c.id}" has no contract or state machine, so no scenarios will be derived for it`,
      });
  });
  if (m.components.length > 1 && !m.edges.some((e) => e.rule === 'allowed'))
    warnings.push({ path: 'edges', message: 'no allowed edges declared; the intended dependencies between components are not shown' });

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
  m.decisions.forEach((x, i) => {
    x.affects.forEach((id, j) => needAny(id, `decisions[${i}].affects[${j}]`));
    if (x.reversibility === 'costly' && x.alternatives.length === 0)
      warnings.push({ path: `decisions[${i}]`, message: `costly decision "${x.id}" lists no rejected alternatives` });
  });
  m.risks.forEach((x, i) => x.relatesTo.forEach((id, j) => needAny(id, `risks[${i}].relatesTo[${j}]`)));
  m.migrations.forEach((x, i) => needAny(x.scenario, `migrations[${i}].scenario`));
  m.reviewFocus.forEach((x, i) => needAny(x.target, `reviewFocus[${i}].target`));
  m.assumptions.forEach((x, i) => {
    if (x.status === 'verified' && !x.evidence)
      issues.push({ path: `assumptions[${i}]`, message: `verified assumption "${x.id}" needs evidence` });
  });

  const locked = isLocked(m.status);
  const blocking = m.openQuestions.filter((q) => q.blocking && !q.resolution);
  if (locked && blocking.length > 0)
    issues.push({
      path: 'openQuestions',
      message: `status "${m.status}" with unresolved blocking questions: ${blocking.map((q) => q.id).join(', ')}`,
    });

  if (locked) {
    if (!m.approval)
      issues.push({
        path: 'approval',
        message: `status "${m.status}" requires an approval record (use the approve command after the user says yes)`,
      });
    else if (m.approval.digest !== computeDigest(m, manifestDir))
      issues.push({ path: 'approval.digest', message: 'manifest content changed since approval; re-review and re-approve (or revert)' });
  } else if (m.approval && m.status !== 'superseded') {
    warnings.push({
      path: 'approval',
      message: `status "${m.status}" but an approval record exists; content edits after approval need re-approval`,
    });
  }

  const unverified = m.assumptions.filter((a) => a.status === 'unverified');
  if (locked && unverified.length > 0)
    warnings.push({
      path: 'assumptions',
      message: `${unverified.length} unverified assumption(s) at status "${m.status}": ${unverified.map((a) => a.id).join(', ')}`,
    });

  const size = reviewSize(m);
  if (size > REVIEW_SIZE_WARN)
    warnings.push({
      path: '(root)',
      message: `review size ${size} items exceeds ${REVIEW_SIZE_WARN}; consider splitting the change into two manifests`,
    });

  return { issues, warnings };
}

/** Filesystem checks: stub files exist, stay inside the manifest directory, and export the named symbols (textual check; verify step does the real one). */
export function checkStubs(m: Formwork, manifestDir: string): Issue[] {
  const issues: Issue[] = [];
  const outside = (f: string) => resolveStub(manifestDir, f) === null;
  m.components.forEach((c, i) =>
    c.stubs.forEach((f) => {
      if (outside(f)) {
        if (!lexicalStubProblem(f))
          issues.push({ path: `components[${i}].stubs`, message: `"${f}" resolves outside the manifest directory` });
      } else if (readStubFile(manifestDir, f) === null)
        issues.push({ path: `components[${i}].stubs`, message: `missing stub file "${f}"` });
    }),
  );
  m.contracts.forEach((c, i) => {
    const src = readStubFile(manifestDir, c.stub.file);
    if (src === null) return;
    if (!src.split('\n').some((l) => declarationRegex(c.stub.symbol).test(l)))
      issues.push({ path: `contracts[${i}].stub`, message: `"${c.stub.symbol}" not exported from "${c.stub.file}"` });
  });
  return issues;
}

export type ValidationResult = { ok: true; manifest: Formwork; warnings: Issue[] } | { ok: false; issues: Issue[]; warnings: Issue[] };

export function validateManifest(json: unknown, opts: { manifestDir?: string } = {}): ValidationResult {
  const parsed = Formwork.safeParse(json);
  if (!parsed.success) return { ok: false, warnings: [], issues: zodIssues(parsed.error) };
  const { issues, warnings } = crossCheck(parsed.data, opts.manifestDir);
  const all = [...issues, ...(opts.manifestDir ? checkStubs(parsed.data, opts.manifestDir) : [])];
  return all.length ? { ok: false, issues: all, warnings } : { ok: true, manifest: parsed.data, warnings };
}

/** Read and parse a JSON file, reporting a missing file or bad JSON as an `Issue` instead of throwing. */
export function readJson(file: string): { ok: true; json: unknown } | { ok: false; issues: Issue[] } {
  try {
    return { ok: true, json: JSON.parse(readFileSync(resolve(file), 'utf8')) };
  } catch (e) {
    const message =
      e instanceof SyntaxError
        ? `not valid JSON: ${e.message}`
        : `cannot read file: ${(e as NodeJS.ErrnoException).code ?? (e as Error).message}`;
    return { ok: false, issues: [{ path: file, message }] };
  }
}

export function validateFile(file: string): ValidationResult {
  const path = resolve(file);
  const read = readJson(path);
  if (!read.ok) return { ok: false, issues: read.issues, warnings: [] };
  return validateManifest(read.json, { manifestDir: dirname(path) });
}
