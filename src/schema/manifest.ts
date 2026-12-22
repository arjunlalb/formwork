import { z } from 'zod';
import { Id } from './common';
import { Component, Edge } from './components';
import { Contract, StateMachine } from './contracts';
import { Assumption, Decision, Invariant, Migration, OpenQuestion, ReviewFocus, Risk } from './rationale';

export const SCHEMA_VERSION = '0.2' as const;

export const Status = z
  .enum(['draft', 'in-review', 'approved', 'implementing', 'implemented', 'superseded'])
  .describe(
    'Lifecycle: draft (being written), in-review (awaiting user approval), approved (locked spec; set only by the approve command after the user says yes), implementing, implemented, superseded.',
  );

export const ReviewBrief = z
  .object({
    summary: z
      .string()
      .min(1)
      .max(800)
      .describe('What changes and for whom, in a few sentences, written for a reviewer who has not read the rest.'),
    judge: z
      .array(z.string().min(1))
      .min(1)
      .max(3)
      .describe('The one to three things the reviewer most needs to judge (boundary, interface, risky decision).'),
    blastRadius: z.string().optional().describe('Who or what is affected if this is wrong: packages, consumers, data.'),
  })
  .describe('Top-of-page brief for the human reviewer. Written by hand; the rendered view leads with it.');

export const Approval = z
  .object({
    by: z.string().min(1).describe('Who approved.'),
    at: z.string().min(1).describe('ISO timestamp of approval.'),
    digest: z
      .string()
      .min(1)
      .describe(
        'sha256 of the manifest content (excluding `status` and `approval`) at approval time. A mismatch means the spec changed after approval.',
      ),
  })
  .describe('Record of human approval. Written by the approve command, never by hand.');

export const Formwork = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION).describe('Version of this schema the manifest was written against.'),
    id: Id.describe('Id of this change; also names its docs folder and file.'),
    title: z.string().min(1).describe('Short human title.'),
    status: Status.default('draft'),
    supersedes: Id.optional().describe('Id of an earlier manifest this one replaces.'),
    /** Why this change exists. */
    intent: z.string().min(1).describe('Why this change exists, in one or two sentences.'),
    reviewBrief: ReviewBrief,
    scope: z
      .object({
        in: z.array(z.string().min(1)).min(1).describe('What this change covers.'),
        out: z.array(z.string().min(1)).default([]).describe('What it deliberately does not cover; anything here needs its own manifest.'),
      })
      .describe('Boundaries of the change.'),
    components: z.array(Component).min(1).describe('Units with boundaries that are added, modified or removed.'),
    contracts: z.array(Contract).default([]).describe('Behavioral contracts with scenarios; source of the test plan.'),
    decisions: z
      .array(Decision)
      .default([])
      .describe('Design decisions with reversibility and rejected alternatives. Expected for any non-trivial change.'),
    openQuestions: z.array(OpenQuestion).default([]).describe('Unknowns recorded instead of guessed.'),
    reviewFocus: z.array(ReviewFocus).default([]).describe('Items the author wants the reviewer to scrutinize, with confidence.'),
    assumptions: z.array(Assumption).default([]).describe('Beliefs the design relies on, with whether they were verified.'),
    // Optional sections: include only when they apply.
    edges: z.array(Edge).default([]).describe('Optional. Forbidden or non-obvious relationships between components.'),
    stateMachines: z.array(StateMachine).default([]).describe('Optional. Lifecycles for stateful components.'),
    invariants: z.array(Invariant).default([]).describe('Optional. Properties that must stay true, including non-functional limits.'),
    risks: z.array(Risk).default([]).describe('Optional. Likely or costly failure points.'),
    migrations: z.array(Migration).default([]).describe('Optional. Breaking impacts on existing consumers only.'),
    approval: Approval.optional(),
  })
  .describe(
    'Design-level record of a multi-file change: boundaries, contracts and scenarios. Types and signatures live in code stubs referenced from here. Keep it reviewable in about ten minutes; if not, split the change.',
  );
export type Formwork = z.infer<typeof Formwork>;
