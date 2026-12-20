import { z } from 'zod';
import { Change, Id } from './common';

export const ComponentKind = z.enum(['module', 'package', 'class', 'function', 'object', 'service', 'type']);

/**
 * A unit with a boundary. Types and signatures are NOT restated here:
 * `surface` lists exported symbol names, and `stubs` lists the files that define them.
 */
export const Component = z.object({
  id: Id,
  name: z.string().min(1),
  kind: ComponentKind,
  change: Change,
  /** One sentence. If it needs "and", consider splitting the component. */
  responsibility: z.string().min(1),
  /** Where the real code lives (or will live), relative to the target repo root. */
  location: z.string().min(1),
  /** Exported symbol names that other components may depend on. */
  surface: z.array(z.string().min(1)).default([]),
  /** Stub files (relative to the manifest) that define the surface types/signatures. */
  stubs: z.array(z.string().min(1)).default([]),
  /** Optional parent, for grouping (e.g. a module containing classes). */
  parent: Id.optional(),
  /** Who owns the lifecycle/state of this component. */
  owner: Id.optional(),
});
export type Component = z.infer<typeof Component>;

export const EdgeKind = z.enum(['calls', 'dependsOn', 'owns', 'emits', 'injects']);

/** Directed relationship. `forbidden` edges become architecture tests; `allowed` ones become integration tests. */
export const Edge = z.object({
  id: Id.optional(),
  from: Id,
  to: Id,
  kind: EdgeKind,
  rule: z.enum(['allowed', 'forbidden']).default('allowed'),
  /** For allowed edges: how the callee is replaced in the caller's unit tests. */
  double: z.enum(['real', 'fake', 'stub', 'mock']).optional(),
  note: z.string().optional(),
});
export type Edge = z.infer<typeof Edge>;
