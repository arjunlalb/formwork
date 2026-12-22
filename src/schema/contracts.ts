import { z } from 'zod';
import { Id, StubRef, TestLevel } from './common';

/**
 * One concrete, named example. Becomes (nearly) one test. Use real values, not placeholders.
 * Keep to the contract level: do not assert on internals.
 */
export const Scenario = z
  .object({
    id: Id.describe("Unique scenario id; include it in the derived test's name for traceability."),
    name: z.string().min(1).describe('Short name of the behavior being shown.'),
    kind: z
      .enum(['happy', 'edge', 'error', 'regression'])
      .describe('Normal path, boundary condition, declared error behavior, or a previously observed bug.'),
    given: z.string().min(1).describe('Starting state and inputs, with concrete values rather than placeholders.'),
    when: z.string().min(1).describe('The action under test.'),
    then: z.string().min(1).describe('Observable outcome at the contract level; do not assert on internals.'),
    level: TestLevel.default('unit'),
    /** 1-based positions in the contract's `guarantees` that this scenario demonstrates. */
    covers: z
      .array(z.number().int().positive())
      .optional()
      .describe(
        '1-based positions of the contract guarantees this scenario demonstrates. Lets reviewers see which guarantees have no example. Omit for scenarios that only cover a declared error.',
      ),
    /** Test-plan weight; omit for default. */
    priority: z.enum(['high', 'normal', 'low']).optional().describe('Test-plan weight. Omit for normal.'),
  })
  .describe('One concrete Given/When/Then example of a contract. Becomes roughly one test.');
export type Scenario = z.infer<typeof Scenario>;

export const ErrorBehavior = z
  .object({
    condition: z.string().min(1).describe('Input or state that triggers the error.'),
    /** throws X / returns Result.err / resolves undefined / aborts ... */
    behavior: z.string().min(1).describe('What the caller observes: throws X, returns an error value, resolves undefined, aborts, etc.'),
  })
  .describe('A declared failure mode. Each one needs an `error` scenario in the same contract.');

export const MAX_SCENARIOS_PER_CONTRACT = 5;

/** Behavioral contract for one stubbed symbol. The signature itself lives in the stub. */
export const Contract = z
  .object({
    id: Id.optional().describe('Optional id; only needed if a decision, risk or focus item refers to this contract.'),
    component: Id.describe('Id of the component that owns the symbol.'),
    stub: StubRef.describe("The stubbed symbol this contract describes. The file must be one of the component's `stubs`."),
    guarantees: z
      .array(z.string())
      .default([])
      .describe(
        "What callers must provide and what is guaranteed after a call, as short statements. Put plain signature docs in the stub's JSDoc instead.",
      ),
    errors: z.array(ErrorBehavior).default([]).describe('Declared failure modes and how they surface.'),
    sideEffects: z.array(z.string()).default([]).describe('Only effects that are not obvious from the signature (I/O, mutation, events).'),
    scenarios: z
      .array(Scenario)
      .max(MAX_SCENARIOS_PER_CONTRACT)
      .default([])
      .describe('Concrete examples that define non-obvious or risky behavior. Capped; the agent derives routine tests itself.'),
  })
  .describe('Behavioral contract for one stubbed symbol. The signature itself lives in the stub, not here.');
export type Contract = z.infer<typeof Contract>;

/** For components with lifecycle. Transitions become state-machine tests. */
export const StateMachine = z
  .object({
    id: Id.describe('Unique state machine id.'),
    component: Id.describe('Id of the component whose lifecycle this describes.'),
    states: z.array(z.string().min(1)).min(2).describe('All states the component can be in (at least two).'),
    initial: z.string().min(1).describe('Starting state; must be one of `states`.'),
    transitions: z
      .array(
        z
          .object({
            from: z.string().min(1).describe('Source state; must be one of `states`.'),
            to: z.string().min(1).describe('Target state; must be one of `states`.'),
            trigger: z.string().min(1).describe('Event or call that causes the transition.'),
            guard: z.string().optional().describe('Condition that must hold for the transition to occur.'),
            scenario: Id.optional().describe('Id of the scenario that exercises this transition.'),
          })
          .describe('One allowed state change. Anything not listed is disallowed.'),
      )
      .describe('Allowed transitions; each becomes a state-machine test.'),
  })
  .describe('Lifecycle of a stateful component.');
export type StateMachine = z.infer<typeof StateMachine>;
