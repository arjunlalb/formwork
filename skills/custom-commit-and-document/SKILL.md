---
name: custom-commit-and-document
description: Commit current work and write a devlog entry when user says "custom commit and document". If the work was driven by a change-manifest spec, links the spec in the devlog and commit.
---

# custom-commit-and-document

Use the cheapest model and subagent for this task

When the user says "custom-commit-and-document", do the following in order:

1. Run `git branch --show-current` to get the current branch name.
2. If the current branch is main, switch to a new branch with appropriate name. Never commit to main. If not main, continue.
3. **Find the change manifest, if any** (see "Change manifest link" below) and check its status.
4. Run prettier and lint fixes before committing.
5. Stage and commit all relevant changes with a meaningful commit message summarizing the work done. If a manifest applies, include it and its stubs in the commit (they are repo artifacts, unlike the devlog) and add a `Change-Manifest: <repo-relative path>` trailer to the commit message.
6. Run `git rev-parse HEAD` to get the full commit hash.
7. Create or append to `~/.claude/docs/devlog/<branch-name>.md`.

The devlog entry must follow this structure:

---

## [<YYYY-MM-DD>] <Short title of the feature/change>

**Branch:** `<branch-name>`  
**Commit:** `<full-commit-hash>`  
**Related branches:** `<comma-separated list of related branches if this is a follow-up, otherwise omit this line>`
**Related plan documents:** `<plan document links or names used, if any. If no plan document used, omit this line>`
**Change manifest:** `<repo-relative path to the *.change.json> (id: <id>, status: <status>)` — omit this line if no manifest applies

### What was built
<2–4 sentence factual summary of the feature or change implemented>

### Key decisions made
<Bullet list of non-obvious decisions, tradeoffs, or approaches chosen and why. If a manifest applies, reference its decision ids (e.g. `JA-D1`) rather than restating them, and list only decisions made during implementation that are NOT in the manifest.>

### Files changed
<List of primary files touched and what changed in each>

### Known issues / follow-ups
<Any TODOs, edge cases deferred, or things to revisit. If a manifest applies, include: scenarios with no test, divergences from the approved spec, and unresolved open questions (by id).>

---

8. If the user mentions this work continues from a prior branch, populate the "Related branches" field. Otherwise omit that line entirely.
9. Do not commit the devlog file. Its intended for local consumption only. /docs/devlog is gitignored.

## Change manifest link

A change manifest is the design record produced by the `change-manifest` skill: `<id>.change.json` plus `stubs/`, normally under `docs/changes/<id>/` in the repo.

Locate it, in order:
1. A path or id the user mentioned.
2. `Change-Manifest:` trailers on earlier commits of this branch (`git log main..HEAD --format=%B`).
3. Manifests added or modified on this branch or in the working tree: `git status --porcelain` and `git diff --name-only main...HEAD` filtered to `*.change.json`.

If exactly one applies, use it. If several, link the ones whose components overlap the changed files and say so. If none, omit the "Change manifest" line and do everything else as usual; do not create a manifest here.

When a manifest applies:
- Read its `status`. If it is `approved` or `implementing` and the work is complete, tell the user and ask whether to set it to `implemented` before committing (do not change status silently). If it is still `draft` or `in-review`, say the work is being committed ahead of spec approval and note it under Known issues.
- Run the manifest validator from the change-manifest skill folder (`scripts/validate.sh <path>`) and report failures; do not block the commit on them, but record them under Known issues.
- Do not edit the manifest's content here beyond what the user approves; divergence from the spec is reported, not fixed, by this skill.
