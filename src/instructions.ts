import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

/** Package root, found relative to this file so it works from the repo and from an installed copy. */
export const PACKAGE_ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (name: string) => readFileSync(join(PACKAGE_ROOT, 'instructions', name), 'utf8');

export const DESCRIPTION =
  'Use BEFORE implementing any change that spans multiple files/modules, adds or alters an exported interface, public API, service or component boundary, or makes a hard-to-reverse architectural decision; also when asked to write a plan for such work. Produces a reviewable design record (code stubs for types/signatures + a schema-validated manifest of boundaries, edges, contracts, scenarios, decisions) that is approved by the user before any implementation, and that drives test-first implementation. Skip for single-file edits, local bugfixes, in-module refactors, docs and test-only changes.';

/** One-paragraph trigger for MCP clients that surface server instructions. */
export const TRIGGER = `Before any change that spans several files or modules, adds or alters an exported interface or service boundary, or makes a hard-to-reverse architectural decision, write a formwork manifest first (\`formwork-cli guide\`), run \`formwork-cli validate\`, and wait for the user to approve it before implementing. Skip this for single-file edits, local bug fixes and docs.`;

export const workflow = () => read('workflow.md');
export const reference = () => read('reference.md');
export const template = () => read('template.formwork.json');

/** Workflow, field guide and template in one self-contained markdown body (no front matter). */
export function combined(): string {
  return [
    workflow().trimEnd(),
    '',
    '---',
    '',
    reference().trimEnd(),
    '',
    '---',
    '',
    '## Manifest template',
    '',
    '```json',
    template().trimEnd(),
    '```',
    '',
  ].join('\n');
}

/** Extra add-ons that only apply to one agent, keyed by target (extras/<target>/<name>/...). */
export function extrasFor(target: string): { rel: string; content: string }[] {
  const base = join(PACKAGE_ROOT, 'extras', target);
  const out: { rel: string; content: string }[] = [];
  const walk = (dir: string, rel: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full, join(rel, name));
      else out.push({ rel: join(rel, name), content: readFileSync(full, 'utf8') });
    }
  };
  try {
    walk(base, '');
  } catch {
    // no extras for this target
  }
  return out;
}
