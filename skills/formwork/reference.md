# formwork field guide (schema v0.2)

Source of truth: `src/schema/*.ts` in the formwork repo (every field has a `.describe()`). Quick guide only.

**Required core**: `reviewBrief`, `scope`, `components`. **Defaulted core** (may be empty): `contracts`, `decisions`, `openQuestions`, `reviewFocus`, `assumptions`. **Optional**: `edges`, `stateMachines`, `invariants`, `risks`, `migrations`, `supersedes`, `approval`.

| Section | Purpose | Notes |
|---|---|---|
| `schemaVersion` | `"0.2"` | literal |
| `id`, `title`, `status`, `intent` | identity + lifecycle | `draft → in-review → approved → implementing → implemented` (or `superseded`). Only the user approves |
| `reviewBrief` | the reviewer's entry point | `summary` ≤ 800 chars, `judge` 1–3 items, optional `blastRadius` |
| `scope` | `in` (≥1) / `out` | boundaries of the change |
| `components[]` | units with a boundary | `kind`: module/package/class/function/object/service/type; `change`: add/modify/remove; one-sentence `responsibility`; `location`; `stubs` = files defining its types/signatures |
| `edges[]` | non-obvious relationships | `kind`: calls/dependsOn/owns/emits/injects; `rule`: allowed (default)/forbidden; optional `id`, `note`. Record forbidden rules, not every import |
| `contracts[]` | behavior of one stubbed symbol | `stub {file, symbol}` (file must be in the component's `stubs`); `guarantees[]` (pre- and postconditions); `errors[{condition, behavior}]`; `sideEffects[]` (non-obvious only); `scenarios[]` max 5 |
| scenarios | concrete Given/When/Then | `kind`: happy/edge/error/regression; `level`: unit (default)/integration/contract; every declared error needs an error scenario; optional `covers: [n]` = 1-based guarantees it demonstrates |
| `stateMachines[]` | lifecycle | states/transitions must reference declared states |
| `invariants[]` | must stay true | `enforcement`: test/lint/type/review; optional `target`; covers non-functional limits |
| `decisions[]` | choice + rationale | required `reversibility` (easy/costly); `alternatives` max 2; `affects` = ids |
| `reviewFocus[]` | where the author is unsure | `target`, `concern`, `confidence` |
| `assumptions[]` | things taken as true | `status`: verified (needs `evidence`) / unverified |
| `risks[]` | where bugs are likely/costly | `relatesTo` = ids |
| `migrations[]` | breaking-only impacts | `affectedConsumers` ≥ 1 |
| `openQuestions[]` | unknowns | `blocking` (default true) must be resolved before approval |
| `approval` | written by `approve.sh` only | `{by, at, digest}`; digest covers everything except `status` and `approval`, so any content edit after approval fails validation until re-approved |

Validator: unique ids; references resolve; stub files exist and export the symbol; behavior needs scenarios; errors need error scenarios; no self-edges; locked statuses (approved/implementing/implemented) need no blocking questions, an approval record and a matching digest. Warnings: guarantees no scenario `covers`, add/modify components with no contract or state machine, no allowed edges declared, review size > 40 items, unverified assumptions after approval, costly decision with no alternatives.
