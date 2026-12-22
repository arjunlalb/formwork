# formwork

Design-level specs for changes that span more than one file. A formwork sits between **plan** and **code**: a human reviews and approves it, agents build against it, and its scenarios become the test plan.

This repo is an AI-assistant toolkit, not a library: agent instructions plus the CLI and local MCP server they call.

## How it works

**Hybrid by design**

- Types and signatures live as real code **stubs** (`stubs/*.ts`), compiler-checked.
- The **manifest** (`*.formwork.json`, Zod schema in `src/schema/`) holds what code can't say: component boundaries, allowed/forbidden edges, behavioral contracts, concrete scenarios, state machines, invariants, decisions, risks, migrations, open questions.

**Intended workflow:** explore → design (manifest + stubs) → render and human review → lock (`approved`) → derive tests from scenarios (red against stubs) → implement → verify drift and spec/test traceability.

## Install

```bash
npm install
./bin/formwork-cli setup     # adds bin/ to PATH in your shell rc (prints manual steps if it can't)
formwork-cli --help
```

`setup --print` only prints the line to add. It supports zsh, bash and fish; anything else gets manual instructions.

## CLI

```bash
formwork-cli validate <manifest> [--json]      # errors block (exit 1), warnings inform
formwork-cli render <manifest> [--out f.html]  # self-contained HTML review page
formwork-cli tests <manifest> [--json]         # derive the test plan (see below)
formwork-cli approve <manifest> --by "Name"    # human step: lock after the user says yes
formwork-cli install [--target t ...] [--yes] # put the instructions where your agent reads them
formwork-cli dist [--out dist] [--target t]    # generate agent instructions to copy (see below)
formwork-cli track [dir...] | untrack <path...> # register manifests in the local registry
formwork-cli list [--json]                     # tracked manifests with status and health
formwork-cli serve [--port 47821] [--open]     # local read-only viewer (see below)
formwork-cli setup [--print]                   # PATH setup
formwork-cli mcp                               # local MCP server over stdio
formwork-cli template | reference | guide      # starter manifest, field guide, full authoring guide
```

Exit codes: `0` ok, `1` the manifest has problems (or can't be read), `2` bad usage. Without installing, `npm run validate -- <args>` runs the same CLI.

`tests` turns scenarios, forbidden/allowed edges, invariants, state-machine transitions and breaking migrations into a checklist (markdown or `--json`) with a suggested test name (`JA-S3: ...`), level and priority. It derives the plan; it does not run your test suite.

## Using it with your agent

Agent-agnostic by design: one canonical set of instructions in [instructions/](instructions/), plus the CLI and MCP server. `formwork-cli dist` renders them for each tool into `dist/` (gitignored):

| Target      | Output                                                  | Copy to                                                    |
| ----------- | ------------------------------------------------------- | ---------------------------------------------------------- |
| `claude`    | `claude/skills/{formwork,custom-commit-and-document}/`  | `~/.claude/skills/` or `<repo>/.claude/skills/`            |
| `agents-md` | `agents-md/AGENTS.formwork.md`                          | append to `AGENTS.md` (Codex, Gemini CLI, Amp, Aider, ...) |
| `cursor`    | `cursor/.cursor/rules/formwork.mdc`                     | `<repo>/.cursor/rules/`                                    |
| `copilot`   | `copilot/.github/instructions/formwork.instructions.md` | `<repo>/.github/instructions/`                             |
| `mcp`       | `mcp/mcp.json`                                          | merge into your agent's MCP config                         |

`custom-commit-and-document` ([extras/claude/](extras/claude/)) is a Claude-only add-on that links the formwork into commits and devlogs.

### Install

```bash
formwork-cli install            # dry run: shows what would be written
formwork-cli install --yes      # Claude skill to ~/.claude/skills; AGENTS.md block, cursor, copilot rules in the repo
formwork-cli install --yes --target claude            # only the Claude skill, under ~/.claude
formwork-cli install --yes --target mcp               # merge the server into <repo>/.mcp.json
```

It only writes files it owns: skill/rule files are overwritten with the current version, `AGENTS.md` gets a block between `formwork` markers (the rest is untouched), and `.mcp.json` keeps its other servers (an unparseable one is left alone). Nothing is written without `--yes`. If a write fails (permissions, read-only folder), the rest still go ahead, the command exits 1, and the generated file is saved under `dist/install/<target>/` in the formwork install (gitignored), or `~/.formwork/fallback/<target>/` if that isn't writable either, and its path is printed so you can copy it by hand.

### MCP

`formwork-cli mcp` is a local stdio server (no network, no hosted service). Tools: `formwork_validate`, `formwork_render`, `formwork_test_plan`, `formwork_guide`. There is deliberately **no approve tool**: approval is a human decision, so an agent cannot lock its own spec. It also sends the trigger as server `instructions`, a `formwork` prompt, and `formwork://workflow|reference|template` resources, so an MCP-only setup gets the workflow without copying any files. Config:

```json
{ "mcpServers": { "formwork": { "command": "formwork-cli", "args": ["mcp"] } } }
```

## Registry and viewer

Manifests live wherever you keep them in your repos. formwork never copies them; it keeps a registry of **references** (absolute paths and tracked folders) in `~/.formwork/registry.json`. Set `FORMWORK_HOME` to move it.

- `validate`, `render`, `approve` and `tests` register the manifest they were given, and the MCP validate/render tools do too. This writes to your home directory, not your repo.
- `formwork-cli track [dir]` scans a folder (default: cwd) for `*.formwork.json`, skipping `node_modules`, `.git`, `dist`, `build` and similar. `track --missing` and `untrack` prune; neither deletes files.
- `formwork-cli list` prints id, status, health (ok / invalid / missing), drift since approval, and counts.
- `formwork-cli serve` starts a viewer at `http://localhost:47821` (an uncommon port; change with `--port`, open it with `--open`). It lists every tracked manifest grouped by repo, with search and status filters, a "needs attention" overview, and per manifest a rendered Review page, a collapsible JSON tree and the validation issues.

The viewer is read-only (GET/HEAD only), binds to `127.0.0.1`, rejects foreign `Host` headers, serves only registered manifests by key (never a path from the request) and shows the review page under a locked-down CSP.

## Updating

formwork is used from a git checkout, so updating is a pull:

```bash
formwork-cli update          # git pull --ff-only, plus npm install if dependencies changed
formwork-cli install --check # are the copies I installed still current? (exit 1 if not)
formwork-cli install --yes   # refresh them
```

Restart any running MCP server or viewer afterwards. Files copied by `install` (the Claude skill, the `AGENTS.md` block, cursor/copilot rules, `.mcp.json`) do not update on their own, so run `install --check` after each update.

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
- **CLI, `dist` generator and stdio MCP server** (`src/cli.ts`, `src/dist.ts`, `src/mcp.ts`).
- **Renderer** (`src/render/`): one self-contained HTML file (inline CSS and SVG, light/dark toggle) with the component graph, contracts, scenarios, state machines, decisions and cross-linked stub source. See [src/render/](src/render/) (`graph/`, `sections/`, `styles/` are small modules).
