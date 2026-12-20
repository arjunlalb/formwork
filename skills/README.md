# skills

Agent skills for using change-manifest. Symlink the skill into your Claude config:

```bash
ln -s "$(pwd)/skills/change-manifest" ~/.claude/skills/change-manifest
```

The skill's `scripts/validate.sh` resolves this repo through the symlink, so keep `npm install` done here.
