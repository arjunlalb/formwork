import { z } from 'zod';
import { Id } from './common';

/** Something that must stay true. `enforcement` says what will check it. */
export const Invariant = z
  .object({
    id: Id.describe('Unique invariant id.'),
    statement: z.string().min(1).describe('What must always hold, stated so it can be checked.'),
    scope: z.array(Id).default([]).describe('Component ids the invariant applies to; empty means the whole change.'),
    enforcement: z
      .enum(['test', 'lint', 'type', 'review'])
      .describe('What checks it: a derived test, a lint rule, the type system, or human review in the PR.'),
  })
  .describe('A property that must remain true across the change.');

export const Decision = z
  .object({
    id: Id.describe('Unique decision id; commit/devlog entries refer to it instead of restating it.'),
    choice: z.string().min(1).describe('What was decided.'),
    rationale: z.string().min(1).describe('Why this choice was made.'),
    alternatives: z
      .array(
        z
          .object({
            option: z.string().min(1).describe('The alternative that was considered.'),
            rejectedBecause: z.string().min(1).describe('Why it was not chosen.'),
          })
          .describe('A rejected alternative.'),
      )
      .default([])
      .describe('Options considered and rejected, so the reasoning survives.'),
    affects: z.array(Id).default([]).describe('Ids of components, contracts or scenarios this decision shapes.'),
  })
  .describe('A design decision with its rationale and rejected alternatives.');

export const Risk = z
  .object({
    id: Id.describe('Unique risk id.'),
    description: z.string().min(1).describe('What could go wrong.'),
    severity: z.enum(['high', 'medium', 'low']).describe('Impact if it happens; weights test effort.'),
    /** Component / contract / scenario ids that carry the risk; test effort weights toward these. */
    relatesTo: z.array(Id).default([]).describe('Ids of components, contracts or scenarios that carry the risk.'),
  })
  .describe('A place where bugs are likely or costly.');

export const NonFunctional = z
  .object({
    id: Id.describe('Unique id.'),
    statement: z.string().min(1).describe('The requirement, e.g. "cancels in-flight work on abort". Only record ones that matter.'),
    target: z.string().optional().describe('Measurable target, e.g. a latency or memory budget.'),
    relatesTo: z.array(Id).default([]).describe('Ids of components or contracts it constrains.'),
  })
  .describe('A non-functional expectation (performance, resource, cancellation, etc.).');

export const Migration = z
  .object({
    id: Id.describe('Unique id.'),
    description: z.string().min(1).describe('What changes for existing code or data.'),
    affectedConsumers: z.array(z.string()).default([]).describe('Packages, teams or call sites that must adapt.'),
    breaking: z.boolean().default(false).describe('True if existing consumers break without changes.'),
    scenario: Id.optional().describe('Id of the scenario that tests compatibility.'),
  })
  .describe('A compatibility or migration impact of the change.');

export const OpenQuestion = z
  .object({
    id: Id.describe('Unique id.'),
    question: z.string().min(1).describe('The unresolved question.'),
    /** Blocking questions prevent status `approved`. */
    blocking: z
      .boolean()
      .default(true)
      .describe('If true, the manifest cannot be `approved` (or later) until `resolution` is set.'),
    resolution: z.string().optional().describe('The answer, once known. Setting it unblocks approval.'),
  })
  .describe('Something not yet known, recorded instead of guessed.');
