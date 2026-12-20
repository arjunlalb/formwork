import { z } from 'zod';
import { Change, Id } from './common';

export const ComponentKind = z
  .enum(['module', 'package', 'class', 'function', 'object', 'service', 'type'])
  .describe('Kind of unit that has a boundary.');

/**
 * A unit with a boundary. Types and signatures are NOT restated here:
 * `surface` lists exported symbol names, and `stubs` lists the files that define them.
 */
export const Component = z
  .object({
    id: Id.describe('Unique id of this component; edges, contracts and invariants refer to it.'),
    name: z.string().min(1).describe('Human-readable name, usually the primary exported symbol or module name.'),
    kind: ComponentKind,
    change: Change,
    /** One sentence. If it needs "and", consider splitting the component. */
    responsibility: z
      .string()
      .min(1)
      .describe('What this component is responsible for, in one sentence. If it needs "and", consider splitting it.'),
    /** Where the real code lives (or will live), relative to the target repo root. */
    location: z.string().min(1).describe('Path of the real code (existing or planned), relative to the target repo root.'),
    /** Exported symbol names that other components may depend on. */
    surface: z
      .array(z.string().min(1))
      .default([])
      .describe('Exported symbol names other components may depend on. Each should be defined in one of `stubs`.'),
    /** Stub files (relative to the manifest) that define the surface types/signatures. */
    stubs: z
      .array(z.string().min(1))
      .default([])
      .describe('Stub files, relative to the manifest, that define the surface types and signatures. Required when `surface` is non-empty.'),
    /** Optional parent, for grouping (e.g. a module containing classes). */
    parent: Id.optional().describe('Id of the containing component, for grouping (e.g. the module that holds a class).'),
    /** Who owns the lifecycle/state of this component. */
    owner: Id.optional().describe('Id of the component that owns this one\'s lifecycle or state.'),
  })
  .describe('A unit with a boundary: what it is responsible for, where it lives, and what it exposes.');
export type Component = z.infer<typeof Component>;

export const EdgeKind = z
  .enum(['calls', 'dependsOn', 'owns', 'emits', 'injects'])
  .describe('Relationship type: runtime call, static dependency, ownership, event emission, or dependency injection.');

/** Directed relationship. `forbidden` edges become architecture tests; `allowed` ones become integration tests. */
export const Edge = z
  .object({
    id: Id.optional().describe('Optional id, useful when a test or note needs to refer to this specific rule.'),
    from: Id.describe('Component id of the dependent / caller.'),
    to: Id.describe('Component id of the dependency / callee.'),
    kind: EdgeKind,
    rule: z
      .enum(['allowed', 'forbidden'])
      .default('allowed')
      .describe('`allowed` edges become integration tests; `forbidden` edges become architecture (import/dependency) tests.'),
    /** For allowed edges: how the callee is replaced in the caller's unit tests. */
    double: z
      .enum(['real', 'fake', 'stub', 'mock'])
      .optional()
      .describe('How the callee is replaced in the caller\'s unit tests. Only valid on allowed edges.'),
    note: z.string().optional().describe('Why this edge is allowed or forbidden.'),
  })
  .describe('Directed relationship between two components, with a rule that the verify step and tests can enforce.');
export type Edge = z.infer<typeof Edge>;
