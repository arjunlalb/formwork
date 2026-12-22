import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export interface UpdateResult {
  ok: boolean;
  /** Short human-readable log of what happened. */
  steps: string[];
  /** True when new commits were pulled. */
  changed: boolean;
  error?: string;
}

const git = (root: string, ...args: string[]) =>
  execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/**
 * Updates a git checkout of formwork: fast-forward pull only (never merges or discards local work), then
 * reinstalls dependencies if the lockfile or package.json changed. Never throws.
 */
export function updateSelf(root: string): UpdateResult {
  const steps: string[] = [];
  if (!existsSync(join(root, '.git')))
    return { ok: false, steps, changed: false, error: `${root} is not a git checkout; update it however you installed it` };
  try {
    const before = git(root, 'rev-parse', 'HEAD');
    git(root, 'pull', '--ff-only');
    const after = git(root, 'rev-parse', 'HEAD');
    if (before === after) {
      steps.push('already up to date');
      return { ok: true, steps, changed: false };
    }
    steps.push(`pulled ${git(root, 'rev-list', '--count', `${before}..${after}`)} commit(s): ${before.slice(0, 7)}..${after.slice(0, 7)}`);
    const deps = git(root, 'diff', '--name-only', before, after, '--', 'package.json', 'package-lock.json');
    if (deps) {
      execFileSync('npm', ['install', '--no-audit', '--no-fund'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
      steps.push('dependencies changed: ran npm install');
    }
    return { ok: true, steps, changed: true };
  } catch (e) {
    const err = e as Error & { stderr?: Buffer | string };
    const detail = (err.stderr ? String(err.stderr) : err.message).trim().split('\n').slice(-3).join(' | ');
    return { ok: false, steps, changed: false, error: detail };
  }
}
