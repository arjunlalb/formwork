import { z } from 'zod';
import { Id } from './common';
import { Component, Edge } from './components';
import { Contract, StateMachine } from './contracts';
import { Decision, Invariant, Migration, NonFunctional, OpenQuestion, Risk } from './rationale';

export const SCHEMA_VERSION = '0.1' as const;

export const Status = z.enum(['draft', 'in-review', 'approved', 'implementing', 'implemented', 'superseded']);

export const ChangeManifest = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: Id,
  title: z.string().min(1),
  status: Status.default('draft'),
  supersedes: Id.optional(),
  /** Why this change exists. */
  intent: z.string().min(1),
  scope: z.object({
    in: z.array(z.string().min(1)).min(1),
    out: z.array(z.string().min(1)).default([]),
  }),
  components: z.array(Component).min(1),
  edges: z.array(Edge).default([]),
  contracts: z.array(Contract).default([]),
  stateMachines: z.array(StateMachine).default([]),
  invariants: z.array(Invariant).default([]),
  decisions: z.array(Decision).default([]),
  migrations: z.array(Migration).default([]),
  risks: z.array(Risk).default([]),
  nonFunctional: z.array(NonFunctional).default([]),
  openQuestions: z.array(OpenQuestion).default([]),
});
export type ChangeManifest = z.infer<typeof ChangeManifest>;
