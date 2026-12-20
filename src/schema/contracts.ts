import { z } from 'zod';
import { Id, StubRef, TestLevel } from './common';

/**
 * One concrete, named example. Becomes (nearly) one test. Use real values, not placeholders.
 * Keep to the contract level: do not assert on internals.
 */
export const Scenario = z.object({
  id: Id,
  name: z.string().min(1),
  kind: z.enum(['happy', 'edge', 'error', 'regression']),
  given: z.string().min(1),
  when: z.string().min(1),
  then: z.string().min(1),
  level: TestLevel.default('unit'),
  /** Test-plan weight; omit for default. */
  priority: z.enum(['high', 'normal', 'low']).optional(),
});
export type Scenario = z.infer<typeof Scenario>;

export const ErrorBehavior = z.object({
  condition: z.string().min(1),
  /** throws X / returns Result.err / resolves undefined / aborts ... */
  behavior: z.string().min(1),
});

/** Behavioral contract for one stubbed symbol. The signature itself lives in the stub. */
export const Contract = z.object({
  id: Id,
  component: Id,
  stub: StubRef,
  summary: z.string().min(1),
  preconditions: z.array(z.string()).default([]),
  postconditions: z.array(z.string()).default([]),
  errors: z.array(ErrorBehavior).default([]),
  sideEffects: z.array(z.string()).default([]),
  scenarios: z.array(Scenario).default([]),
});
export type Contract = z.infer<typeof Contract>;

/** For components with lifecycle. Transitions become state-machine tests. */
export const StateMachine = z.object({
  id: Id,
  component: Id,
  states: z.array(z.string().min(1)).min(2),
  initial: z.string().min(1),
  transitions: z.array(
    z.object({
      from: z.string().min(1),
      to: z.string().min(1),
      trigger: z.string().min(1),
      guard: z.string().optional(),
      scenario: Id.optional(),
    }),
  ),
});
export type StateMachine = z.infer<typeof StateMachine>;
