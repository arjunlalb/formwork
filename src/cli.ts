import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { approveManifest } from './approve';
import { renderHtml } from './render';
import { readJson, validateFile, type Issue } from './validate';

const USAGE = `usage:
  cli.ts <manifest.json>                        validate
  cli.ts approve <manifest.json> --by <name>    lock as approved (only after the user says yes)
  cli.ts render <manifest.json> [--out f.html]  write a self-contained HTML review page`;

/** Exit codes: 0 ok, 1 manifest problems, 2 bad usage. */
const fail = (code: number, ...lines: string[]): never => {
  for (const l of lines) console.error(l);
  process.exit(code);
};
const showIssues = (issues: Issue[]) => issues.map((i) => `✗ ${i.path}: ${i.message}`);
const showWarnings = (warnings: Issue[]) => warnings.forEach((w) => console.warn(`! ${w.path}: ${w.message}`));

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: { out: { type: 'string' }, by: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
  });
} catch (e) {
  fail(2, `error: ${(e as Error).message}`, USAGE);
}
const { values, positionals } = parsed!;
if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

const command = ['render', 'approve'].includes(positionals[0] ?? '') ? positionals.shift() : 'validate';
const file = positionals[0];
if (!file || positionals.length > 1) fail(2, USAGE);
const path = resolve(file!);

if (command === 'render') {
  if (values.by) fail(2, 'error: --by only applies to approve', USAGE);
  const r = validateFile(path);
  if (!r.ok) fail(1, ...showIssues(r.issues));
  else {
    const out = resolve(values.out ?? path.replace(/\.json$/, '') + '.html');
    writeFileSync(out, renderHtml(r.manifest, { manifestDir: dirname(path), warnings: r.warnings }));
    console.log(`RENDERED ${out}`);
  }
} else if (command === 'approve') {
  if (!values.by) fail(2, 'error: approve needs --by <name>', USAGE);
  if (values.out) fail(2, 'error: --out only applies to render', USAGE);
  const read = readJson(path);
  if (!read.ok) fail(1, ...showIssues(read.issues));
  else {
    const r = approveManifest(read.json as Record<string, unknown>, values.by!, { manifestDir: dirname(path) });
    if (!r.ok) fail(1, ...showIssues(r.issues));
    else {
      writeFileSync(path, JSON.stringify(r.manifest, null, 2) + '\n');
      showWarnings(r.warnings);
      console.log(`APPROVED ${path} by ${values.by}`);
    }
  }
} else {
  if (values.by || values.out) fail(2, 'error: --by / --out do not apply to validate', USAGE);
  const r = validateFile(path);
  showWarnings(r.warnings);
  if (!r.ok) fail(1, ...showIssues(r.issues));
  else {
    const m = r.manifest;
    const scenarios = m.contracts.reduce((n, c) => n + c.scenarios.length, 0);
    console.log(`OK  ${m.id} [${m.status}]  components=${m.components.length} contracts=${m.contracts.length} scenarios=${scenarios}`);
  }
}
