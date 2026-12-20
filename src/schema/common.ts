import { z } from 'zod';

/** Stable, human-readable identifier, e.g. `JA-S1`, `join-advisor`. Referenced by tests and edges. */
export const Id = z
  .string()
  .regex(/^[A-Za-z][A-Za-z0-9_.-]*$/, 'ids start with a letter and use [A-Za-z0-9_.-]')
  .describe('Stable identifier, unique across the whole manifest. Referenced by other sections and by test names (e.g. `JA-S1`).');
export type Id = z.infer<typeof Id>;

/** Path relative to the manifest file's directory. Points at a code stub. */
export const StubRef = z
  .object({
    file: z.string().min(1).describe('Stub file path, relative to the manifest file.'),
    /** Exported symbol inside `file` (interface, type, function, class, const). */
    symbol: z.string().min(1).describe('Exported symbol in `file` (interface, type, class, function, const or enum).'),
  })
  .describe('Pointer to a symbol defined in a code stub. Types and signatures live in the stub, never in the manifest.');
export type StubRef = z.infer<typeof StubRef>;

export const Change = z
  .enum(['add', 'modify', 'remove'])
  .describe('What this change does to the unit: create it, alter it, or delete it.');
export type Change = z.infer<typeof Change>;

export const TestLevel = z
  .enum(['unit', 'integration', 'contract'])
  .describe('Level of the derived test: isolated unit, several real components together, or interface conformance.');
export type TestLevel = z.infer<typeof TestLevel>;

export const nonEmpty = <T extends z.ZodType>(t: T) => z.array(t).min(1);
