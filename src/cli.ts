import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { approveManifest } from './approve';
import { renderHtml } from './render';
import { validateFile } from './validate';

const USAGE = 'usage:\n  cli.ts <manifest.json>                     validate\n  cli.ts approve <manifest.json> --by <name>  lock as approved (only after the user says yes)\n  cli.ts render <manifest.json> [--out f.html]  write a self-contained HTML review page';
const args = process.argv.slice(2);

if (args[0] === 'render') {
  const file = args[1];
  if (!file) {
    console.error(USAGE);
    process.exit(2);
  }
  const path = resolve(file);
  const r = validateFile(path);
  if (!r.ok) {
    for (const i of r.issues) console.error(`✗ ${i.path}: ${i.message}`);
    process.exit(1);
  }
  const oi = args.indexOf('--out');
  const outArg = oi > 0 ? args[oi + 1] : undefined;
  const out = resolve(outArg ?? path.replace(/\.json$/, '') + '.html');
  writeFileSync(out, renderHtml(r.manifest, { manifestDir: dirname(path), warnings: r.warnings }));
  console.log(`RENDERED ${out}`);
} else if (args[0] === 'approve') {
  const file = args[1];
  const by = args[args.indexOf('--by') + 1];
  if (!file || args.indexOf('--by') < 0 || !by) {
    console.error(USAGE);
    process.exit(2);
  }
  const path = resolve(file);
  const r = approveManifest(JSON.parse(readFileSync(path, 'utf8')), by, { manifestDir: dirname(path) });
  if (!r.ok) {
    for (const i of r.issues) console.error(`✗ ${i.path}: ${i.message}`);
    process.exit(1);
  }
  writeFileSync(path, JSON.stringify(r.manifest, null, 2) + '\n');
  for (const w of r.warnings) console.warn(`! ${w.path}: ${w.message}`);
  console.log(`APPROVED ${path} by ${by}`);
} else {
  const file = args[0];
  if (!file) {
    console.error(USAGE);
    process.exit(2);
  }
  const r = validateFile(file);
  for (const w of r.warnings) console.warn(`! ${w.path}: ${w.message}`);
  if (r.ok) {
    const m = r.manifest;
    const scenarios = m.contracts.reduce((n, c) => n + c.scenarios.length, 0);
    console.log(`OK  ${m.id} [${m.status}]  components=${m.components.length} contracts=${m.contracts.length} scenarios=${scenarios}`);
  } else {
    for (const i of r.issues) console.error(`✗ ${i.path}: ${i.message}`);
    process.exit(1);
  }
}
