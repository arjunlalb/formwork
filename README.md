# formwork

Design-level specs for changes that span more than one file. A formwork sits between **plan** and **code**: a human reviews and approves it, agents build against it, and its scenarios become the test plan.

This repo is an AI-assistant toolkit, not a library: an agent skill plus the CLI the skill calls (validate, approve, render).

## How it works

**Hybrid by design**

- Types and signatures live as real code **stubs** (`stubs/*.ts`), compiler-checked.
- The **manifest** (`*.formwork.json`, Zod schema in `src/schema/`) holds what code can't say: component boundaries, allowed/forbidden edges, behavioral contracts, concrete scenarios, state machines, invariants, decisions, risks, migrations, open questions.

**Intended workflow:** explore → design (manifest + stubs) → render and human review → lock (`approved`) → derive tests from scenarios (red against stubs) → implement → verify drift and spec/test traceability.

## Agent skill

See [skills/README.md](skills/README.md) for installing the `formwork` skill into `~/.claude/skills/` so agents use it for plans and large changes.

## Commands

```bash
npm install

# validate (errors block, warnings inform)
npm run validate -- examples/join-advisor/join-advisor.formwork.json

# render a self-contained HTML review page (written next to the manifest unless --out is given)
npm run validate -- render examples/join-advisor/join-advisor.formwork.json [--out review.html]

# lock after the user has said yes; writes status + approval record into the file
npm run validate -- approve path/to/x.formwork.json --by "Name"
```

Exit codes: `0` ok, `1` the manifest has problems (or can't be read), `2` bad usage.

## Development

```bash
npm run check        # typecheck + lint + format check + tests
npm run lint:fix     # ESLint autofix
npm run format       # Prettier write
```

Dependencies use caret ranges and are kept at their latest versions (`npm outdated` should be empty). `tsc` is TypeScript 7 (`@typescript/native`); `typescript` is aliased to `@typescript/typescript6` because typescript-eslint needs the TS 6 API until it supports TS 7.1.

## What's implemented

- **Schema** (`src/schema/`) with review aids: `reviewBrief`, `reviewFocus`, `assumptions`, decision `reversibility`, caps (5 scenarios per contract, 2 alternatives per decision) and a review-size warning.
- **Cross-reference checks** (`src/validate.ts`): unique ids, edge/contract/state refs, stub file exists and exports the symbol, every declared error has an error scenario, guarantee coverage via scenario `covers`, components without a contract.
- **Stub containment**: stub paths must be relative and stay inside the manifest's directory (`..`, absolute paths and escaping symlinks are rejected), so a manifest cannot pull other files into a rendered page.
- **Approval lock**: `approve` records a sha256 digest of the manifest **and the contents of every referenced stub**. Editing the spec or a signature after approval fails validation until it is re-reviewed and re-approved. `status` and `approval` are excluded, so moving to `implementing` is fine. The shipped example is approved: edit it, then re-approve.
- **Renderer** (`src/render/`): one self-contained HTML file (inline CSS and SVG, light/dark toggle) with the component graph, contracts, scenarios, state machines, decisions and cross-linked stub source. See [src/render/](src/render/) (`graph/`, `sections/`, `styles/` are small modules).

## Not yet (pilot first)

- Verify step: compare real exported surface / import graph to the manifest (ts-morph, dependency-cruiser).
- Test-plan derivation and `scenario id ↔ test name` traceability check.
- Interface diff in the rendered view.
- Skill tuning after the pilot (thresholds, review-summary format).
