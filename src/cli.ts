import { writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { approveManifest } from './approve';
import { TARGETS, writeDist, type Target } from './dist';
import { combined, PACKAGE_ROOT, reference, template } from './instructions';
import { applyInstall, planInstall } from './install';
import { updateSelf } from './update';
import { inventory, listTable } from './inventory';
import { homeDir, registerManifest, trackDir, untrack } from './registry';
import { DEFAULT_PORT, openInBrowser, startViewer } from './viewer/server';
import { serveStdio } from './mcp';
import { renderHtml } from './render';
import { setupPath } from './setup';
import { deriveTestPlan, testPlanMarkdown } from './testplan';
import { readJson, validateFile, type Issue } from './validate';

const USAGE = `formwork-cli: design records for multi-file changes

usage:
  formwork-cli validate <manifest> [--json]          check schema, references, stubs and approval digest (default command)
  formwork-cli render <manifest> [--out f.html]      write a self-contained HTML review page
  formwork-cli tests <manifest> [--json]             derive the test plan (scenarios, edges, invariants, transitions)
  formwork-cli approve <manifest> --by <name>        lock as approved (human step; only after the user says yes)
  formwork-cli dist [--out dist] [--target t ...]    generate copyable agent instructions; targets: ${TARGETS.join(', ')} (default: all)
  formwork-cli install [--target t ...] [--yes | --check]   write the instructions where your agent reads them (dry run unless --yes)
  formwork-cli update                                pull the latest formwork (git), then see install --check
  formwork-cli track <dir...>                        find *.formwork.json under folders and remember them (registry in ~/.formwork)
  formwork-cli untrack <path...> | --missing         forget manifests or folders (files are never touched)
  formwork-cli list [--json]                         every tracked manifest with status and health
  formwork-cli serve [--port ${DEFAULT_PORT}] [--open]         local web viewer for tracked manifests (127.0.0.1 only)
  formwork-cli setup [--print]                       add formwork-cli to PATH via your shell rc file
  formwork-cli mcp                                   run the local MCP server over stdio (no network)
  formwork-cli template | reference | guide          print the starter manifest, field guide, or full authoring guide

exit codes: 0 ok, 1 manifest problems, 2 bad usage`;

/** Exit codes: 0 ok, 1 manifest problems, 2 bad usage. */
const fail = (code: number, ...lines: string[]): never => {
  for (const l of lines) console.error(l);
  process.exit(code);
};
const showIssues = (issues: Issue[]) => issues.map((i) => `✗ ${i.path}: ${i.message}`);
const showWarnings = (warnings: Issue[]) => warnings.forEach((w) => console.warn(`! ${w.path}: ${w.message}`));

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string' },
      by: { type: 'string' },
      target: { type: 'string', multiple: true },
      json: { type: 'boolean' },
      print: { type: 'boolean' },
      port: { type: 'string' },
      open: { type: 'boolean' },
      missing: { type: 'boolean' },
      yes: { type: 'boolean' },
      check: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
} catch (e) {
  fail(2, `error: ${(e as Error).message}`, USAGE);
}
const { values, positionals } = parsed!;
if (values.help || positionals[0] === 'help') {
  console.log(USAGE);
  process.exit(0);
}

const COMMANDS = [
  'validate',
  'render',
  'tests',
  'approve',
  'dist',
  'install',
  'update',
  'setup',
  'track',
  'untrack',
  'list',
  'serve',
  'mcp',
  'template',
  'reference',
  'guide',
];
const command = COMMANDS.includes(positionals[0] ?? '') ? positionals.shift()! : 'validate';

/** Reject flags that do not belong to the command, so typos fail loudly instead of being ignored. */
const allowed: Record<string, string[]> = {
  validate: ['json'],
  render: ['out'],
  tests: ['json'],
  approve: ['by'],
  dist: ['out', 'target'],
  install: ['target', 'yes', 'check'],
  update: [],
  setup: ['print'],
  track: [],
  untrack: ['missing'],
  list: ['json'],
  serve: ['port', 'open'],
  mcp: [],
  template: [],
  reference: [],
  guide: [],
};
for (const [flag, v] of Object.entries(values)) {
  if (v !== undefined && flag !== 'help' && !allowed[command]!.includes(flag))
    fail(2, `error: --${flag} does not apply to ${command}`, USAGE);
}

const needsManifest = ['validate', 'render', 'tests', 'approve'].includes(command);
const multi = ['track', 'untrack'].includes(command);
if (multi ? positionals.length === 0 && !values.missing : needsManifest ? positionals.length !== 1 : positionals.length > 0) fail(2, USAGE);
const path = needsManifest ? resolve(positionals[0]!) : '';
if (needsManifest) registerManifest(path);

switch (command) {
  case 'render': {
    const r = validateFile(path);
    if (!r.ok) fail(1, ...showIssues(r.issues));
    else {
      const out = resolve(values.out ?? path.replace(/\.json$/, '') + '.html');
      writeFileSync(out, renderHtml(r.manifest, { manifestDir: dirname(path), warnings: r.warnings }));
      console.log(`RENDERED ${out}`);
    }
    break;
  }
  case 'approve': {
    if (!values.by) fail(2, 'error: approve needs --by <name>', USAGE);
    const read = readJson(path);
    if (!read.ok) fail(1, ...showIssues(read.issues));
    else {
      const r = approveManifest(read.json as Record<string, unknown>, values.by!, { manifestDir: dirname(path) });
      if (!r.ok) fail(1, ...showIssues(r.issues));
      else {
        writeFileSync(path, JSON.stringify(r.manifest, null, 2) + '\n');
        showWarnings(r.warnings);
        console.log(`APPROVED ${path} by ${values.by}`);
      }
    }
    break;
  }
  case 'tests': {
    const r = validateFile(path);
    if (!r.ok) fail(1, ...showIssues(r.issues));
    else {
      const plan = deriveTestPlan(r.manifest);
      process.stdout.write(values.json ? JSON.stringify(plan, null, 2) + '\n' : testPlanMarkdown(plan));
    }
    break;
  }
  case 'dist': {
    const picked = values.target ?? [...TARGETS];
    const bad = picked.filter((t) => !(TARGETS as readonly string[]).includes(t));
    if (bad.length) fail(2, `error: unknown target ${bad.join(', ')} (choose from ${TARGETS.join(', ')})`);
    const out = resolve(values.out ?? 'dist');
    const files = writeDist(out, picked as Target[]);
    console.log(`Wrote ${files.length} files to ${out}:`);
    files.forEach((f) => console.log(`  ${f}`));
    console.log(
      [
        '',
        'Copy what your agent uses:',
        '  claude     -> ~/.claude/skills/ (or <repo>/.claude/skills/)',
        '  agents-md  -> append AGENTS.formwork.md to <repo>/AGENTS.md (Codex, Gemini CLI, Amp, Aider, ...)',
        '  cursor     -> <repo>/.cursor/rules/',
        '  copilot    -> <repo>/.github/instructions/',
        "  mcp        -> merge mcp/mcp.json into your agent's MCP config",
      ].join('\n'),
    );
    break;
  }
  case 'install': {
    const picked = values.target ?? TARGETS.filter((t) => t !== 'mcp');
    const bad = picked.filter((t) => !(TARGETS as readonly string[]).includes(t));
    if (bad.length) fail(2, `error: unknown target ${bad.join(', ')} (choose from ${TARGETS.join(', ')})`);
    const { actions, skipped } = planInstall(picked as Target[], { cwd: process.cwd(), home: homedir() });
    for (const a of actions) console.log(`${a.status.padEnd(9)} ${a.path}${a.note ? `  (${a.note})` : ''}`);
    skipped.forEach((s) => console.warn(`! ${s}`));
    if (values.check) {
      const stale = actions.filter((a) => a.status !== 'unchanged');
      console.log(
        stale.length ? `\n${stale.length} file(s) differ from this formwork version. Run: formwork-cli install --yes` : '\nUp to date.',
      );
      process.exitCode = stale.length ? 1 : 0;
    } else if (values.yes) {
      const { written, failed } = applyInstall(actions, [join(PACKAGE_ROOT, 'dist', 'install'), join(homeDir(), 'fallback')]);
      console.log(written.length ? `Wrote ${written.length} file(s).` : failed.length ? '' : 'Nothing to change.');
      for (const f of failed) {
        console.error(`✗ could not write ${f.action.path}: ${f.error}`);
        console.error(f.fallback ? `  saved a copy to copy by hand: ${f.fallback}` : '  could not save a fallback copy either');
      }
      if (failed.length) process.exitCode = 1;
    } else if (actions.some((a) => a.status !== 'unchanged')) console.log('\nDry run. Re-run with --yes to write these files.');
    if (!picked.includes('mcp'))
      console.log('MCP tools are separate: add --target mcp (writes .mcp.json), or see `formwork-cli dist --target mcp`.');
    break;
  }
  case 'update': {
    const r = updateSelf(PACKAGE_ROOT);
    r.steps.forEach((s) => console.log(s));
    if (!r.ok) fail(1, `error: update failed: ${r.error}`);
    if (r.changed) console.log('Restart any running MCP server or viewer, then check installed copies: formwork-cli install --check');
    break;
  }
  case 'track': {
    for (const dir of positionals) {
      try {
        const t = trackDir(dir);
        console.log(`${t.root}: ${t.found.length} manifest(s) found, ${t.added} new`);
      } catch (e) {
        fail(1, `error: ${(e as Error).message}`);
      }
    }
    break;
  }
  case 'untrack': {
    const removed = untrack(positionals, { missing: values.missing });
    console.log(removed.length ? removed.map((p) => `untracked ${p}`).join('\n') : 'nothing to untrack');
    break;
  }
  case 'list': {
    const entries = inventory();
    process.stdout.write(values.json ? JSON.stringify(entries, null, 2) + '\n' : listTable(entries));
    break;
  }
  case 'serve': {
    const port = values.port === undefined ? DEFAULT_PORT : Number(values.port);
    if (!Number.isInteger(port) || port < 0 || port > 65535) fail(2, `error: invalid --port ${values.port}`);
    try {
      const v = await startViewer(port);
      console.log(`formwork viewer: ${v.url}  (read-only, 127.0.0.1 only; Ctrl-C to stop)`);
      if (values.open) openInBrowser(v.url);
    } catch (e) {
      fail(1, `error: ${(e as Error).message}`);
    }
    break;
  }
  case 'setup': {
    const r = setupPath({ binDir: join(PACKAGE_ROOT, 'bin'), home: homedir(), print: values.print });
    console.log(r.message);
    if (!r.ok) fail(1, '', r.fallback ?? '');
    break;
  }
  case 'mcp':
    await serveStdio();
    break;
  case 'template':
    process.stdout.write(template());
    break;
  case 'reference':
    process.stdout.write(reference());
    break;
  case 'guide':
    process.stdout.write(combined());
    break;
  default: {
    const r = validateFile(path);
    if (values.json) {
      console.log(JSON.stringify({ ok: r.ok, issues: r.ok ? [] : r.issues, warnings: r.warnings }, null, 2));
      process.exit(r.ok ? 0 : 1);
    }
    showWarnings(r.warnings);
    if (!r.ok) fail(1, ...showIssues(r.issues));
    else {
      const m = r.manifest;
      const scenarios = m.contracts.reduce((n, c) => n + c.scenarios.length, 0);
      console.log(`OK  ${m.id} [${m.status}]  components=${m.components.length} contracts=${m.contracts.length} scenarios=${scenarios}`);
    }
  }
}
