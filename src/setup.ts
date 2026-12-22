import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const MARKER = '# >>> formwork-cli >>>';
const END = '# <<< formwork-cli <<<';

export type ShellKind = 'zsh' | 'bash' | 'fish' | 'other';

export function detectShell(shellEnv = process.env.SHELL ?? ''): ShellKind {
  const name = shellEnv.split('/').pop() ?? '';
  return name === 'zsh' || name === 'bash' || name === 'fish' ? name : 'other';
}

export function rcFile(shell: ShellKind, home: string): string | undefined {
  switch (shell) {
    case 'zsh':
      return join(home, '.zshrc');
    case 'bash':
      // macOS login shells read .bash_profile; Linux interactive shells read .bashrc.
      return process.platform === 'darwin' ? join(home, '.bash_profile') : join(home, '.bashrc');
    case 'fish':
      return join(home, '.config', 'fish', 'config.fish');
    default:
      return undefined;
  }
}

export function exportLine(shell: ShellKind, binDir: string): string {
  return shell === 'fish' ? `fish_add_path "${binDir}"` : `export PATH="${binDir}:$PATH"`;
}

export interface SetupResult {
  ok: boolean;
  /** What happened, in plain words. */
  message: string;
  /** Manual instructions, present whenever the automatic step did not complete. */
  fallback?: string;
}

function fallbackText(shell: ShellKind, binDir: string, rc?: string): string {
  const line = exportLine(shell, binDir);
  return [
    'Add formwork-cli to your PATH manually:',
    '',
    `  ${line}`,
    '',
    rc
      ? `Put that line in ${rc}, then open a new terminal (or run: source ${rc}).`
      : 'Put that line in your shell startup file, then open a new terminal.',
    `Or skip PATH changes and call it directly: ${join(binDir, 'formwork-cli')}`,
  ].join('\n');
}

/** Appends a marked PATH block to the shell rc file. Idempotent; never throws, falls back to instructions. */
export function setupPath(opts: { binDir: string; home: string; shell?: ShellKind; print?: boolean }): SetupResult {
  const shell = opts.shell ?? detectShell();
  const rc = rcFile(shell, opts.home);
  if (opts.print) return { ok: true, message: exportLine(shell, opts.binDir) };
  if (!rc) return { ok: false, message: `Unrecognized shell; no startup file was changed.`, fallback: fallbackText(shell, opts.binDir) };

  try {
    const existing = existsSync(rc) ? readFileSync(rc, 'utf8') : '';
    if (existing.includes(MARKER))
      return { ok: true, message: `Already configured in ${rc}. Open a new terminal if the command is not found yet.` };
    mkdirSync(dirname(rc), { recursive: true });
    const sep = existing === '' || existing.endsWith('\n') ? '' : '\n';
    appendFileSync(rc, `${sep}${MARKER}\n${exportLine(shell, opts.binDir)}\n${END}\n`);
    return { ok: true, message: `Added ${opts.binDir} to PATH in ${rc}. Open a new terminal or run: source ${rc}` };
  } catch (e) {
    return { ok: false, message: `Could not update ${rc}: ${(e as Error).message}`, fallback: fallbackText(shell, opts.binDir, rc) };
  }
}
