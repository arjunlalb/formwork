# skills

Agent skills for using formwork. Symlink the skill into your Claude config:

```bash
ln -s "$(pwd)/skills/formwork" ~/.claude/skills/formwork
```

The skill's `scripts/validate.sh` and `scripts/approve.sh` (both via `_resolve.sh`) find this repo via the symlink, else `$FORMWORK_HOME`, else `~/Work/formwork` (for copy installs). Keep `npm install` done here.

Also included: `custom-commit-and-document`, a commit + devlog skill that links the formwork when one applies.

```bash
ln -s "$(pwd)/skills/custom-commit-and-document" ~/.claude/skills/custom-commit-and-document
```

Note: `~/.claude/skills/custom-commit-and-document` already exists as a regular directory on this machine; back it up or remove it before symlinking.
