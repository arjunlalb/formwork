import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const exampleDir = resolve(__dirname, '../examples/join-advisor');
export const examplePath = resolve(exampleDir, 'join-advisor.formwork.json');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const example = (): any => JSON.parse(readFileSync(examplePath, 'utf8'));

/** Example in draft status without approval, so content edits do not trip the digest check. */
export const draftExample = () => {
  const m = example();
  m.status = 'draft';
  delete m.approval;
  return m;
};
