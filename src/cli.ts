import { validateFile } from './validate';

const file = process.argv[2];
if (!file) {
  console.error('usage: npm run validate -- <manifest.json>');
  process.exit(2);
}
const r = validateFile(file);
if (r.ok) {
  const m = r.manifest;
  const scenarios = m.contracts.reduce((n, c) => n + c.scenarios.length, 0);
  console.log(`OK  ${m.id} [${m.status}]  components=${m.components.length} contracts=${m.contracts.length} scenarios=${scenarios}`);
} else {
  for (const i of r.issues) console.error(`✗ ${i.path}: ${i.message}`);
  process.exit(1);
}
