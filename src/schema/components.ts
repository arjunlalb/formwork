import { z } from 'zod';
import { Change, Id } from './common';

export const ComponentKind = z
  .enum(['module', 'package', 'class', 'function', 'object', 'service', 'type'])
  .describe('Kind of unit that has a boundary.');

/**
 * A unit with a boundary. Types and signatures are NOT restated here: `stubs` lists the files that define
 * them, and the exported surface is read from those stubs by the verify step.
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
    /** Stub files (relative to the manifest) that define the public types/signatures. */
    stubs: z
      .array(z.string().min(1))
      .default([])
      .describe(
        'Stub files, relative to the manifest, that define the public types and signatures. Omit for components with no new or changed interface.',
      ),
  })
  .describe('A unit with a boundary: what it is responsible for, where it lives, and where its interface is defined.');
export type Component = z.infer<typeof Component>;

export const EdgeKind = z
  .enum(['calls', 'dependsOn', 'owns', 'emits', 'injects'])
  .describe('Relationship type: runtime call, static dependency, ownership, event emission, or dependency injection.');

/**
 * Directed relationship. Record `forbidden` edges and non-obvious `allowed` ones (injection, events, ownership);
 * plain imports can be derived from code.
 */
export const Edge = z
  .object({
    id: Id.optional().describe('Optional id; only needed if something refers to this specific rule.'),
    from: Id.describe('Component id of the dependent / caller.'),
    to: Id.describe('Component id of the dependency / callee.'),
    kind: EdgeKind,
    rule: z
      .enum(['allowed', 'forbidden'])
      .default('allowed')
      .describe('`allowed` edges become integration tests; `forbidden` edges become architecture (import/dependency) tests.'),
    note: z.string().optional().describe('Why this edge is allowed or forbidden.'),
  })
  .describe('Directed relationship between two components. Prefer recording forbidden or non-obvious edges.');
export type Edge = z.infer<typeof Edge>;
