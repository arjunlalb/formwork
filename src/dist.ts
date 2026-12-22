import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { combined, DESCRIPTION, extrasFor, reference, template, workflow } from './instructions';

export const TARGETS = ['claude', 'agents-md', 'cursor', 'copilot', 'mcp'] as const;
export type Target = (typeof TARGETS)[number];

const MCP_CONFIG = { mcpServers: { formwork: { command: 'formwork-cli', args: ['mcp'] } } };

const q = (s: string) => `"${s.replace(/"/g, '\\"')}"`;

/** Pure: target -> relative file path -> content. Nothing is written here. */
export function buildTarget(target: Target): Record<string, string> {
  switch (target) {
    case 'claude': {
      const files: Record<string, string> = {
        'claude/skills/formwork/SKILL.md': `---\nname: formwork\ndescription: ${DESCRIPTION}\n---\n\n${workflow()}`,
        'claude/skills/formwork/reference.md': reference(),
        'claude/skills/formwork/template.formwork.json': template(),
      };
      for (const e of extrasFor('claude')) files[join('claude/skills', e.rel)] = e.content;
      return files;
    }
    case 'agents-md':
      // Read by Codex, Gemini CLI, Amp, Aider, Copilot agents and others. Append to an existing AGENTS.md.
      return { 'agents-md/AGENTS.formwork.md': `## Formwork: design record before multi-file changes\n\n${DESCRIPTION}\n\n${combined()}` };
    case 'cursor':
      return {
        'cursor/.cursor/rules/formwork.mdc': `---\ndescription: ${q(DESCRIPTION)}\nalwaysApply: false\n---\n\n${combined()}`,
      };
    case 'copilot':
      return { 'copilot/.github/instructions/formwork.instructions.md': `---\napplyTo: "**"\n---\n\n${combined()}` };
    case 'mcp':
      return {
        'mcp/mcp.json': JSON.stringify(MCP_CONFIG, null, 2) + '\n',
        'mcp/README.md':
          "Add the `mcpServers` entry from `mcp.json` to your agent's MCP configuration (Claude Code: `.mcp.json`, Cursor: `.cursor/mcp.json`, others: see their docs).\nIt starts a local stdio server (`formwork-cli mcp`); no network service is involved. `formwork-cli` must be on PATH (`formwork-cli setup`).\n",
      };
  }
}

export function buildDist(targets: readonly Target[]): Record<string, string> {
  return Object.assign({}, ...targets.map(buildTarget));
}

/** Writes the generated files under `out`. Returns the written paths, relative to `out`. */
export function writeDist(out: string, targets: readonly Target[]): string[] {
  const files = buildDist(targets);
  for (const [rel, content] of Object.entries(files)) {
    const full = join(out, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return Object.keys(files).sort();
}
