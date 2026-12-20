# skills

Agent skills for using change-manifest. Symlink the skill into your Claude config:

```bash
ln -s "$(pwd)/skills/change-manifest" ~/.claude/skills/change-manifest
```

The skill's `scripts/validate.sh` resolves this repo through the symlink, so keep `npm install` done here.

Also included: `custom-commit-and-document`, a commit + devlog skill that links the change manifest when one applies.

```bash
ln -s "$(pwd)/skills/custom-commit-and-document" ~/.claude/skills/custom-commit-and-document
```

Note: `~/.claude/skills/custom-commit-and-document` already exists as a regular directory on this machine; back it up or remove it before symlinking.
