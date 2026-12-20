import { z } from 'zod';
import { Id } from './common';
import { Component, Edge } from './components';
import { Contract, StateMachine } from './contracts';
import { Decision, Invariant, Migration, NonFunctional, OpenQuestion, Risk } from './rationale';

export const SCHEMA_VERSION = '0.1' as const;

export const Status = z
  .enum(['draft', 'in-review', 'approved', 'implementing', 'implemented', 'superseded'])
  .describe(
    'Lifecycle: draft (being written), in-review (awaiting user approval), approved (locked spec; only the user approves), implementing, implemented, superseded.',
  );

export const ChangeManifest = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION).describe('Version of this schema the manifest was written against.'),
    id: Id.describe('Id of this change; also names its docs folder and file.'),
    title: z.string().min(1).describe('Short human title.'),
    status: Status.default('draft'),
    supersedes: Id.optional().describe('Id of an earlier manifest this one replaces.'),
    /** Why this change exists. */
    intent: z.string().min(1).describe('Why this change exists, in one or two sentences.'),
    scope: z
      .object({
        in: z.array(z.string().min(1)).min(1).describe('What this change covers.'),
        out: z.array(z.string().min(1)).default([]).describe('What it deliberately does not cover; anything here needs its own manifest.'),
      })
      .describe('Boundaries of the change.'),
    components: z.array(Component).min(1).describe('Units with boundaries that are added, modified or removed.'),
    edges: z.array(Edge).default([]).describe('Allowed and forbidden relationships between components.'),
    contracts: z.array(Contract).default([]).describe('Behavioral contracts with scenarios; source of the test plan.'),
    stateMachines: z.array(StateMachine).default([]).describe('Lifecycles for stateful components.'),
    invariants: z.array(Invariant).default([]).describe('Properties that must stay true.'),
    decisions: z.array(Decision).default([]).describe('Design decisions with rejected alternatives.'),
    migrations: z.array(Migration).default([]).describe('Compatibility and migration impacts.'),
    risks: z.array(Risk).default([]).describe('Likely or costly failure points.'),
    nonFunctional: z.array(NonFunctional).default([]).describe('Non-functional expectations that matter.'),
    openQuestions: z.array(OpenQuestion).default([]).describe('Unknowns recorded instead of guessed.'),
  })
  .describe(
    'Design-level record of a multi-file change: boundaries, edges, contracts and scenarios. Types and signatures live in code stubs referenced from here.',
  );
export type ChangeManifest = z.infer<typeof ChangeManifest>;
