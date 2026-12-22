import { z } from 'zod';
import { Id } from './common';

/** Something that must stay true. `enforcement` says what will check it. */
export const Invariant = z
  .object({
    id: Id.describe('Unique invariant id.'),
    statement: z.string().min(1).describe('What must always hold, stated so it can be checked.'),
    target: z
      .string()
      .optional()
      .describe('Measurable target when the invariant is a budget or limit (latency, memory, cancellation time).'),
    scope: z.array(Id).default([]).describe('Component ids the invariant applies to; empty means the whole change.'),
    enforcement: z
      .enum(['test', 'lint', 'type', 'review'])
      .describe('What checks it: a derived test, a lint rule, the type system, or human review in the PR.'),
  })
  .describe('A property that must remain true across the change, including non-functional limits.');

export const MAX_ALTERNATIVES = 2;

export const Decision = z
  .object({
    id: Id.describe('Unique decision id; commit/devlog entries refer to it instead of restating it.'),
    choice: z.string().min(1).describe('What was decided.'),
    rationale: z.string().min(1).describe('Why this choice was made.'),
    reversibility: z
      .enum(['easy', 'costly'])
      .describe(
        'How hard this is to undo once code depends on it. `costly` decisions should list the alternatives considered and get the most review attention.',
      ),
    alternatives: z
      .array(
        z
          .object({
            option: z.string().min(1).describe('The alternative that was considered.'),
            rejectedBecause: z.string().min(1).describe('Why it was not chosen.'),
          })
          .describe('A rejected alternative.'),
      )
      .max(MAX_ALTERNATIVES)
      .default([])
      .describe('The most serious options considered and rejected (at most two), so the reasoning survives.'),
    affects: z.array(Id).default([]).describe('Ids of components, contracts or scenarios this decision shapes.'),
  })
  .describe('A design decision with its rationale, reversibility and rejected alternatives.');

export const Risk = z
  .object({
    id: Id.optional().describe('Optional id; only needed if something refers to this risk.'),
    description: z.string().min(1).describe('What could go wrong.'),
    severity: z.enum(['high', 'medium', 'low']).describe('Impact if it happens; weights test effort.'),
    /** Component / contract / scenario ids that carry the risk; test effort weights toward these. */
    relatesTo: z.array(Id).default([]).describe('Ids of components, contracts or scenarios that carry the risk.'),
  })
  .describe('A place where bugs are likely or costly.');

export const Migration = z
  .object({
    id: Id.optional().describe('Optional id.'),
    description: z.string().min(1).describe('What breaks for existing code or data, and what must change.'),
    affectedConsumers: z.array(z.string().min(1)).min(1).describe('Packages, teams or call sites that must adapt.'),
    scenario: Id.optional().describe('Id of the scenario that tests compatibility or the failure mode.'),
  })
  .describe('A BREAKING impact on existing consumers. Do not record non-breaking compatibility notes.');

export const OpenQuestion = z
  .object({
    id: Id.describe('Unique id.'),
    question: z.string().min(1).describe('The unresolved question.'),
    /** Blocking questions prevent status `approved`. */
    blocking: z.boolean().default(true).describe('If true, the manifest cannot be `approved` (or later) until `resolution` is set.'),
    resolution: z.string().optional().describe('The answer, once known. Setting it unblocks approval.'),
  })
  .describe('Something not known, recorded instead of guessed.');

export const Assumption = z
  .object({
    id: Id.describe('Unique id.'),
    statement: z.string().min(1).describe('Something the design takes to be true.'),
    status: z.enum(['verified', 'unverified']).describe('Whether the author checked it against the code or docs.'),
    evidence: z.string().optional().describe('Where it was verified (file:line, doc, command output). Required when `verified`.'),
  })
  .describe(
    'A belief the design depends on. Different from an open question: it is believed, not unknown. Unverified ones get reviewer attention.',
  );

export const ReviewFocus = z
  .object({
    target: Id.describe('Id of the decision, component, contract, scenario or assumption the author wants scrutinized.'),
    concern: z.string().min(1).describe('What the author is unsure about, or what a reviewer might reasonably overturn.'),
    confidence: z.enum(['low', 'medium', 'high']).describe("Author's confidence in the current choice."),
  })
  .describe('Where the author wants the reviewer to look hardest.');
