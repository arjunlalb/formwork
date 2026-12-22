---
name: formwork
description: Use BEFORE implementing any change that spans multiple files/modules, adds or alters an exported interface, public API, service or component boundary, or makes a hard-to-reverse architectural decision; also when asked to write a plan for such work. Produces a reviewable design record (code stubs for types/signatures + a schema-validated manifest of boundaries, edges, contracts, scenarios, decisions) that is approved by the user before any implementation, and that drives test-first implementation. Skip for single-file edits, local bugfixes, in-module refactors, docs and test-only changes.
---

# formwork

A design record that sits between **plan** and **code**. Types and signatures live as real code **stubs**; everything else (boundaries, allowed/forbidden edges, behavior, scenarios, decisions) lives in a validated `*.formwork.json` manifest. The user reviews the manifest and stubs _before_ implementation; tests are derived from its scenarios.

## When to use it

Use it when ANY of these hold:

- The change touches **3+ files across 2+ modules/packages**.
- It **adds or changes an exported interface, public API, type contract, or wire format** other code depends on.
- It introduces a **new component, service, or ownership/lifecycle boundary**, or changes allowed dependencies between them.
- It makes a **decision that is costly to reverse** (data shape, layering, injection strategy).
- The work will be **split across sessions or agents** (the manifest is their shared contract).
- You are asked to **write a plan** for work meeting the above.

Do NOT use it for: single-file edits, bugfixes within one module, behavior-preserving refactors that keep exports unchanged, renames, dependency bumps, docs, config, test-only changes. If you are unsure, say so in one line and ask the user whether to write a manifest; do not silently skip or silently start one.

## Workflow

1. **Explore first.** Read the code the change touches. Do not design from assumptions.
2. **Create the record** in the _target repo_ at `docs/changes/<id>/` (use the repo's existing docs location if it clearly has a convention, and say so):
   - `<id>.formwork.json` — start from `template.formwork.json` in this skill's folder.
   - `stubs/*.ts` (or the repo's language) — the real types/interfaces/signatures as compilable declarations (`export interface …`, `export declare function …`). No implementations. Document signatures with JSDoc here, not in the manifest.
3. **Validate**: run `scripts/validate.sh docs/changes/<id>/<id>.formwork.json` from this skill's folder. Fix every issue; do not edit the validator to pass. Read the warnings: a size warning means split the change.
4. **Typecheck the stubs** with the target repo's compiler (or at least confirm they parse). Stubs are not wired into the build.
5. **Set `status: "in-review"` and STOP.** Run `scripts/render.sh <manifest>` to produce a self-contained `<id>.formwork.html` next to it, and point the user at that page. Present the review summary (below) and ask the user to approve. Do not write implementation code or tests-against-real-code until the user explicitly approves.
6. **On the user's explicit yes**, run `scripts/approve.sh <manifest> "<user's name>"`. It sets `status: approved` and records a content digest. Never run it without that yes, never write the `approval` block by hand.
7. **Derive the test plan** from the manifest and write tests first, against the stubs (red). Rules below.
8. **Implement** until green. You may set `status: "implementing"` (status is not part of the digest). Work slice by slice; each component's contracts are its definition of done.
9. **Close out**: re-run validate (a digest failure means the spec was edited after approval), update the manifest for any divergence (which requires re-approval), set `status: "implemented"`, and report any scenario without a test or test without a scenario.

## Authoring rules (keep it small and decisive)

The manifest should be reviewable in about ten minutes. Include something only if (a) a human must judge it, (b) it cannot be derived from the stubs or code, and (c) a test or later session will use it.

- **Write the `reviewBrief` by hand and well.** Summary for someone who has not read the rest, plus the one to three things to judge. It leads the review.
- **Use `reviewFocus` honestly.** List where you are unsure or where a reviewer might reasonably overturn you, with a confidence level. Do not claim high confidence to look finished.
- **Mark `reversibility` on every decision.** `costly` decisions list the one or two most serious rejected alternatives (max 2).
- **List `assumptions`.** Mark `verified` only with evidence (file:line, doc, command). Check what you can cheaply; leave the rest `unverified` so the reviewer sees them.
- **Specify boundaries and contracts, not internals.** Never restate types in the manifest: reference stubs via `components[].stubs` and `contracts[].stub {file, symbol}`.
- **Responsibility is one sentence.** If it needs "and", split the component.
- **Edges: record `forbidden` rules and non-obvious relationships** (injection, events, ownership). Do not list every import.
- **Scenarios: concrete values, only where behavior is non-obvious or risky, max 5 per contract.** Cover every declared error. Routine tests are derived later without review.
- **Optional sections** (`edges`, `stateMachines`, `invariants`, `risks`, `migrations`): include only when they apply. `migrations` are for breaking impacts only. Non-functional limits are `invariants` with a `target`.
- **Unknowns go in `openQuestions`**, not guessed. `blocking: true` questions must be resolved before approval.
- **Stable ids** only where something refers to the item. Prefix per change (e.g. `JA-S1`); scenario ids appear in test names.
- Too big to review in ten minutes, or the validator warns about size? **Split into two manifests.**
- See `examples/join-advisor/` in the formwork repo for a filled example, and `reference.md` here for field meanings.

## Review summary to show the user (step 5)

Keep it under ~25 lines, in this order: the `reviewBrief` (summary, what to judge, blast radius); `reviewFocus` items with confidence; unverified assumptions and open questions needing their answer; components (add/modify/remove, one line each); forbidden edges; key signatures (point at stub files); costly decisions with rejected alternatives. End with the path to the manifest and stubs and ask for approval or changes.

## Deriving tests (step 7)

- Each **scenario** → one test. Put the scenario id in the test name (`it('JA-S3: empty field list is not joinable', …)`), use its `level` (unit/integration/contract); fake collaborators as the stubs/fakes dictate.
- Each **forbidden edge** → an architecture/import test (or a lint rule if the repo has one). Each **invariant** → a test, lint, or type check per its `enforcement`; `review` means call it out in the PR instead.
- Each **state machine transition** → a test; each **migration** marked breaking → a compatibility test.
- Tests are written against the stubs and must **fail for the right reason** before implementing. Follow the target repo's own test conventions.
- Do not assert on internals. Do not add tests unrelated to a manifest id without labeling them as extra.

## Guardrails

- **The approved manifest is the spec.** Do not weaken, delete, or skip a scenario to get green. If a scenario is wrong, stop, update the manifest with the reason, and get re-approval for any change to a contract, edge, or invariant.
- **Drift is a decision.** If implementation requires a different boundary, signature, or dependency than approved, stop and surface it; minor internal changes need no update.
- **Do not expand scope.** Anything in `scope.out` stays out; propose a new manifest instead.
- Never run `approve.sh` or set `approved` without the user's explicit yes in chat, and never hand-edit `approval`, and never mark `implemented` while scenarios lack tests or tests fail.
- If the validator or schema cannot express something you need, note it in `openQuestions` and tell the user; this is feedback for the schema, not something to work around silently.
