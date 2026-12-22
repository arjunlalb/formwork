# skills

Agent skills for using formwork.

| Skill                        | Purpose                                                                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `formwork`                   | Write, validate, render and (after the user says yes) approve a formwork before changes that span multiple files or modules. |
| `custom-commit-and-document` | Commit plus devlog skill that links the formwork when one applies.                                                           |

## Install

Copy (works anywhere) or symlink (stays in sync with this repo):

```bash
# copy
cp -R skills/formwork ~/.claude/skills/formwork

# or symlink
ln -s "$(pwd)/skills/formwork" ~/.claude/skills/formwork
```

If a skill folder already exists at the destination (for example an older `change-manifest` from before the rename), back it up or remove it first.

## Scripts

The `formwork` skill ships three wrappers in `skills/formwork/scripts/`. They locate this repo through `_resolve.sh`: the symlink target first, then `$FORMWORK_HOME`, then `~/Work/formwork` (for copy installs). Run `npm install` in this repo once.

| Script        | Usage                                    | Notes                                                              |
| ------------- | ---------------------------------------- | ------------------------------------------------------------------ |
| `validate.sh` | `validate.sh <x.formwork.json>`          | Errors block; warnings inform.                                     |
| `render.sh`   | `render.sh <x.formwork.json> [out.html]` | Self-contained review page; defaults to next to the manifest.      |
| `approve.sh`  | `approve.sh <x.formwork.json> <name>`    | Run only after the user explicitly says yes. Locks spec and stubs. |
