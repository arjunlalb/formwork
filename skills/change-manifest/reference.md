# change-manifest field guide (schema v0.1)

Source of truth: `src/schema/*.ts` in the change-manifest repo. This is a quick guide.

| Section | Purpose | Notes |
|---|---|---|
| `schemaVersion` | `"0.1"` | literal; validator rejects others |
| `id`, `title`, `status` | identity + lifecycle | `draft → in-review → approved → implementing → implemented` (or `superseded`) |
| `intent`, `scope.in/out` | why + boundaries of the change | `scope.in` ≥ 1 item |
| `components[]` | units with a boundary | `kind`: module/package/class/function/object/service/type; `change`: add/modify/remove; `surface` = exported names; `stubs` = files defining them (required if `surface` non-empty and not removed); `owner`/`parent` optional |
| `edges[]` | directed relationships | `kind`: calls/dependsOn/owns/emits/injects; `rule`: allowed/forbidden; `double` only on allowed edges |
| `contracts[]` | behavior of one stubbed symbol | `stub {file, symbol}` must be in the component's `stubs` and `surface`; pre/postconditions, `errors[]`, `sideEffects[]`, `scenarios[]` |
| `scenarios[]` (in contract) | concrete Given/When/Then | `kind`: happy/edge/error/regression; `level`: unit/integration/contract; `priority` optional |
| `stateMachines[]` | lifecycle | `initial` and transition states must be in `states`; transitions may link a `scenario` id |
| `invariants[]` | must stay true | `enforcement`: test/lint/type/review; `scope` = component ids |
| `decisions[]` | choice + `alternatives[{option, rejectedBecause}]` | `affects` = any ids |
| `risks[]` | where bugs are likely/costly | `relatesTo` = any ids |
| `migrations[]` | compatibility | `breaking`, `affectedConsumers`, optional `scenario` |
| `nonFunctional[]` | budgets/constraints | only when they matter |
| `openQuestions[]` | unknowns | `blocking` (default true) blocks `approved` until `resolution` is set |

Validator checks: unique ids across all sections; all references resolve; stub files exist and export the named symbol; each declared contract error has an error scenario; no self-edges; `approved`+ requires no unresolved blocking questions.
