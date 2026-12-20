# change-manifest

Draft (v0.2) schema for design-level change records. Used between **plan** and **code** for changes that span more than one file.

**Hybrid by design**
- Types and signatures live as real code **stubs** (`stubs/*.ts`), compiler-checked.
- The **manifest** (`*.change.json`, Zod schema in `src/schema/`) holds what code can't say: component boundaries, allowed/forbidden edges, behavioral contracts, concrete scenarios, state machines, invariants, decisions, risks, migrations, open questions.

**Intended workflow:** explore → design (manifest + stubs) → human review → lock (`approved`) → derive tests from scenarios (red against stubs) → implement → verify drift and spec/test traceability.

## Agent skill
See `skills/README.md`: symlink `skills/change-manifest` into `~/.claude/skills/` so agents use this for plans and large changes.

## Try it
```bash
npm install
npm run validate -- examples/join-advisor/join-advisor.change.json
npm test && npm run typecheck
```

## What's implemented
- Zod schema (`src/schema/`) with review aids: `reviewBrief`, `reviewFocus`, `assumptions`, decision `reversibility`, caps (5 scenarios/contract, 2 alternatives) and a review-size warning.
- Cross-reference checks (unique ids, edge/contract/state refs, stub file + exported symbol exist, each declared error has an error scenario).
- Approval lock: `approve` (CLI / `skills/change-manifest/scripts/approve.sh`) records a content digest; any edit after approval fails validation until re-approved. The shipped example is approved, so edit-then-re-approve it.

## Not yet (pilot first)
- Verify step: compare real exported surface / import graph to the manifest (ts-morph, dependency-cruiser).
- Test-plan derivation and `scenario id ↔ test name` traceability check.
- Rendered review view (component diagram + interface diff).
- Skill tuning after the pilot (thresholds, review-summary format).
