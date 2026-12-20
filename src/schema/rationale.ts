import { z } from 'zod';
import { Id } from './common';

/** Something that must stay true. `enforcement` says what will check it. */
export const Invariant = z.object({
  id: Id,
  statement: z.string().min(1),
  scope: z.array(Id).default([]), // component ids; empty = whole change
  enforcement: z.enum(['test', 'lint', 'type', 'review']),
});

export const Decision = z.object({
  id: Id,
  choice: z.string().min(1),
  rationale: z.string().min(1),
  alternatives: z
    .array(z.object({ option: z.string().min(1), rejectedBecause: z.string().min(1) }))
    .default([]),
  affects: z.array(Id).default([]),
});

export const Risk = z.object({
  id: Id,
  description: z.string().min(1),
  severity: z.enum(['high', 'medium', 'low']),
  /** Component / contract / scenario ids that carry the risk; test effort weights toward these. */
  relatesTo: z.array(Id).default([]),
});

export const NonFunctional = z.object({
  id: Id,
  statement: z.string().min(1),
  target: z.string().optional(),
  relatesTo: z.array(Id).default([]),
});

export const Migration = z.object({
  id: Id,
  description: z.string().min(1),
  affectedConsumers: z.array(z.string()).default([]),
  breaking: z.boolean().default(false),
  scenario: Id.optional(),
});

export const OpenQuestion = z.object({
  id: Id,
  question: z.string().min(1),
  /** Blocking questions prevent status `approved`. */
  blocking: z.boolean().default(true),
  resolution: z.string().optional(),
});
