---
name: change-manifest
description: Use BEFORE implementing any change that spans multiple files/modules, adds or alters an exported interface, public API, service or component boundary, or makes a hard-to-reverse architectural decision; also when asked to write a plan for such work. Produces a reviewable design record (code stubs for types/signatures + a schema-validated manifest of boundaries, edges, contracts, scenarios, decisions) that is approved by the user before any implementation, and that drives test-first implementation. Skip for single-file edits, local bugfixes, in-module refactors, docs and test-only changes.
---

# change-manifest

A design record that sits between **plan** and **code**. Types and signatures live as real code **stubs**; everything else (boundaries, allowed/forbidden edges, behavior, scenarios, decisions) lives in a validated `*.change.json` manifest. The user reviews the manifest and stubs *before* implementation; tests are derived from its scenarios.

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
2. **Create the record** in the *target repo* at `docs/changes/<id>/` (use the repo's existing docs location if it clearly has a convention, and say so):
   - `<id>.change.json` — start from `template.change.json` in this skill's folder.
   - `stubs/*.ts` (or the repo's language) — the real types/interfaces/signatures as compilable declarations (`export interface …`, `export declare function …`). No implementations.
3. **Validate**: run `scripts/validate.sh docs/changes/<id>/<id>.change.json` from this skill's folder (resolve the skill's real path; it locates the change-manifest repo itself). Fix every issue; do not edit the validator to pass.
4. **Typecheck the stubs** with the target repo's compiler (or at least confirm they parse). Stubs are not wired into the build.
5. **Set `status: "in-review"` and STOP.** Present a short review summary (see below) and ask the user to approve. Do not write implementation code or tests-against-real-code until the user explicitly approves. Only the user moves status to `approved`; then you set it.
6. **Derive the test plan** from the manifest and write tests first, against the stubs (red). Rules below.
7. **Implement** until green, setting `status: "implementing"`. Work slice by slice; each component's contracts are its definition of done.
8. **Close out**: re-read the manifest against what you built, update it for any divergence, set `status: "implemented"`, and report any scenario without a test or test without a scenario.

## Authoring rules (keep it small and decisive)

- **Specify boundaries and contracts, not internals.** Include something only if it is expensive to reverse or visible to another module. A manifest that restates the implementation will not get reviewed.
- **Never restate types in the manifest.** Reference stubs via `components[].stubs`, `components[].surface`, `contracts[].stub {file, symbol}`.
- **Responsibility is one sentence.** If it needs "and", split the component.
- **Edges encode rules.** Mark undesirable couplings `forbidden` (they become architecture tests); mark `allowed` edges with the test `double` (real/fake/stub/mock).
- **Scenarios use concrete values**, not "valid input". Cover happy, edge and every declared error. Only write scenarios where behavior is non-obvious or risky; cap at what a human will read.
- **Every error behavior needs an error scenario** (the validator enforces this).
- **Record decisions with rejected alternatives**, and record risks so test effort weights toward them.
- **Unknowns go in `openQuestions`**, not guessed. Mark `blocking: true` if the design depends on the answer; blocking questions must be resolved before `approved`.
- **Stable ids.** Prefix scenario/invariant ids per change (e.g. `JA-S1`, `JA-I1`). They are referenced from tests.
- Look at `examples/join-advisor/` in the change-manifest repo for a filled example, and `reference.md` here for field meanings.

## Review summary to show the user (step 5)

Keep it under ~25 lines, in this order: intent + scope in/out; components (add/modify/remove, one line each); the dependency rules (especially `forbidden` edges); the key contracts/signatures (point at stub files); decisions with rejected alternatives; risks; **open questions needing their answer**; the path to the manifest and stubs. Then ask for approval or changes.

## Deriving tests (step 6)

- Each **scenario** → one test. Put the scenario id in the test name (`it('JA-S3: empty field list is not joinable', …)`), use its `level` (unit/integration/contract) and the edge `double` for collaborators.
- Each **forbidden edge** → an architecture/import test (or a lint rule if the repo has one). Each **invariant** → a test, lint, or type check per its `enforcement`; `review` means call it out in the PR instead.
- Each **state machine transition** → a test; each **migration** marked breaking → a compatibility test.
- Tests are written against the stubs and must **fail for the right reason** before implementing. Follow the target repo's own test conventions.
- Do not assert on internals. Do not add tests unrelated to a manifest id without labeling them as extra.

## Guardrails

- **The approved manifest is the spec.** Do not weaken, delete, or skip a scenario to get green. If a scenario is wrong, stop, update the manifest with the reason, and get re-approval for any change to a contract, edge, or invariant.
- **Drift is a decision.** If implementation requires a different boundary, signature, or dependency than approved, stop and surface it; minor internal changes need no update.
- **Do not expand scope.** Anything in `scope.out` stays out; propose a new manifest instead.
- Never mark `approved` yourself on the user's behalf, and never mark `implemented` while scenarios lack tests or tests fail.
- If the validator or schema cannot express something you need, note it in `openQuestions` and tell the user; this is feedback for the schema, not something to work around silently.
