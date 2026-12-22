import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { combined, DESCRIPTION, reference, template, TRIGGER, workflow } from './instructions';
import { registerManifest } from './registry';
import { renderHtml } from './render';
import { deriveTestPlan } from './testplan';
import { validateFile } from './validate';

const text = (value: unknown) => ({
  content: [{ type: 'text' as const, text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
});
const failure = (value: unknown) => ({ ...text(value), isError: true });
const path = z.string().min(1).describe('Path to the *.formwork.json manifest (absolute, or relative to the server process cwd).');

/**
 * Local stdio MCP server. Deliberately has no `approve` tool: approval is a human decision and stays
 * a CLI step (`formwork-cli approve`), so an agent cannot lock its own spec.
 */
export function createServer(): McpServer {
  const server = new McpServer({ name: 'formwork', version: '0.1.0' }, { instructions: TRIGGER });

  server.registerPrompt('formwork', { title: 'Write a formwork manifest', description: DESCRIPTION }, () => ({
    messages: [{ role: 'user' as const, content: { type: 'text' as const, text: combined() } }],
  }));

  const docs = {
    workflow: ['Formwork workflow', 'text/markdown', workflow],
    reference: ['Formwork field reference', 'text/markdown', reference],
    template: ['Formwork starter manifest', 'application/json', template],
  } as const;
  for (const [name, [title, mimeType, get]] of Object.entries(docs)) {
    const uri = `formwork://${name}`;
    server.registerResource(name, uri, { title, mimeType }, () => ({ contents: [{ uri, mimeType, text: get() }] }));
  }

  server.registerTool(
    'formwork_validate',
    {
      description:
        'Validate a formwork manifest: schema, references, stub files, and approval digest. Returns issues (blocking) and warnings.',
      inputSchema: { path },
    },
    ({ path }) => {
      registerManifest(resolve(path));
      const r = validateFile(resolve(path));
      return r.ok
        ? text({ ok: true, id: r.manifest.id, status: r.manifest.status, warnings: r.warnings })
        : failure({ ok: false, issues: r.issues, warnings: r.warnings });
    },
  );

  server.registerTool(
    'formwork_render',
    {
      description:
        'Render a valid manifest to a self-contained HTML review page and return its path. Share this page with the human reviewer.',
      inputSchema: { path, out: z.string().optional().describe('Output .html path. Defaults to next to the manifest.') },
    },
    ({ path, out }) => {
      const file = resolve(path);
      registerManifest(file);
      const r = validateFile(file);
      if (!r.ok) return failure({ ok: false, issues: r.issues });
      const target = resolve(out ?? file.replace(/\.json$/, '') + '.html');
      writeFileSync(target, renderHtml(r.manifest, { manifestDir: dirname(file), warnings: r.warnings }));
      return text({ ok: true, html: target });
    },
  );

  server.registerTool(
    'formwork_test_plan',
    {
      description:
        'Derive the test plan (scenarios, forbidden/allowed edges, invariants, state transitions, migrations) from a valid manifest. Write tests from this before implementing.',
      inputSchema: { path },
    },
    ({ path }) => {
      const r = validateFile(resolve(path));
      return r.ok ? text(deriveTestPlan(r.manifest)) : failure({ ok: false, issues: r.issues });
    },
  );

  server.registerTool(
    'formwork_guide',
    {
      description:
        'Return authoring guidance. topic: workflow (when and how to use formwork), reference (field guide), template (starter manifest), all.',
      inputSchema: { topic: z.enum(['workflow', 'reference', 'template', 'all']).default('workflow') },
    },
    ({ topic }) => text({ workflow, reference, template, all: combined }[topic]()),
  );

  return server;
}

export async function serveStdio(): Promise<void> {
  await createServer().connect(new StdioServerTransport());
}
