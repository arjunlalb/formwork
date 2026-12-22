import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { dirname } from 'node:path';
import { inventory, keyOf } from '../inventory';
import { loadRegistry, refreshRoots } from '../registry';
import { renderHtml } from '../render';
import { validateFile } from '../validate';
import { shellHtml } from './ui';

/** Uncommon on purpose, to avoid colliding with dev servers (3000, 5173, 8080, ...). */
export const DEFAULT_PORT = 47821;
const HOST = '127.0.0.1';

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
  'X-Frame-Options': 'SAMEORIGIN',
};

function send(res: ServerResponse, status: number, type: string, body: string, extra: Record<string, string> = {}) {
  const base: Record<string, string> = { ...SECURITY };
  if ('Content-Security-Policy' in extra && extra['Content-Security-Policy']!.includes('frame-ancestors')) delete base['X-Frame-Options'];
  res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, ...base, ...extra });
  res.end(body);
}

/** Only answer requests addressed to a loopback name, so a hostile web page cannot reach us via DNS rebinding. */
function hostAllowed(req: IncomingMessage, port: number): boolean {
  const host = (req.headers.host ?? '').toLowerCase();
  return [`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`].includes(host);
}

function problemPage(title: string, lines: string[]): string {
  return `<!doctype html><meta charset="utf-8"><title>${escapeHtml(title)}</title><body style="font:14px/1.6 system-ui;max-width:760px;margin:40px auto;padding:0 20px;color:#18181b"><h1 style="font-size:18px">${escapeHtml(title)}</h1><ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul></body>`;
}

function handle(req: IncomingMessage, res: ServerResponse) {
  const port = req.socket.localPort ?? 0;
  if (!hostAllowed(req, port)) return send(res, 403, 'text/plain', 'forbidden host');
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'text/plain', 'read-only', { Allow: 'GET, HEAD' });

  const url = new URL(req.url ?? '/', `http://${HOST}:${port}`);
  const path = url.pathname;

  if (path === '/')
    return send(res, 200, 'text/html', shellHtml(), {
      'Content-Security-Policy':
        "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-src 'self'; connect-src 'self'",
    });

  if (path === '/api/manifests') {
    if (url.searchParams.get('refresh') === '1') refreshRoots();
    return send(res, 200, 'application/json', JSON.stringify(inventory()));
  }

  const m = /^\/(?:api\/m\/([a-f0-9]{10})\/raw|m\/([a-f0-9]{10})\/review)$/.exec(path);
  if (!m) return send(res, 404, 'text/plain', 'not found');
  // Only registered manifests are served; the key is a hash, never a path from the request.
  const file = loadRegistry().manifests.find((p) => keyOf(p) === (m[1] ?? m[2]));
  if (!file) return send(res, 404, 'text/plain', 'not tracked');

  if (m[1]) {
    try {
      return send(res, 200, 'text/plain', readFileSync(file, 'utf8'));
    } catch {
      return send(res, 404, 'text/plain', 'file no longer exists');
    }
  }

  const r = validateFile(file);
  const csp =
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; frame-ancestors 'self'";
  if (!r.ok) {
    return send(
      res,
      200,
      'text/html',
      problemPage(
        'This manifest has problems',
        r.issues.map((i) => `${i.path}: ${i.message}`),
      ),
      { 'Content-Security-Policy': csp },
    );
  }
  let html = renderHtml(r.manifest, { manifestDir: dirname(file), warnings: r.warnings });
  const theme = url.searchParams.get('theme');
  if (theme === 'dark' || theme === 'light') html = html.replace(/<html(?![^>]*data-theme)/, `<html data-theme="${theme}"`);
  send(res, 200, 'text/html', html, { 'Content-Security-Policy': csp });
}

export function createViewer(): Server {
  return createServer((req, res) => {
    try {
      handle(req, res);
    } catch (e) {
      send(res, 500, 'text/plain', `internal error: ${(e as Error).message}`);
    }
  });
}

export function openInBrowser(url: string): void {
  const [cmd, args] =
    process.platform === 'darwin'
      ? ['open', [url]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', url]]
        : ['xdg-open', [url]];
  try {
    spawn(cmd!, args as string[], { stdio: 'ignore', detached: true })
      .on('error', () => {})
      .unref();
  } catch {
    // opening is a convenience; the URL is printed anyway
  }
}

/** Starts listening on loopback only. Resolves once bound; rejects with a readable message if the port is taken. */
export function startViewer(port = DEFAULT_PORT): Promise<{ server: Server; url: string; port: number }> {
  return new Promise((resolve, reject) => {
    const server = createViewer();
    server.once('error', (e: NodeJS.ErrnoException) =>
      reject(e.code === 'EADDRINUSE' ? new Error(`port ${port} is in use; pick another with --port`) : e),
    );
    server.listen(port, HOST, () => {
      const bound = (server.address() as { port: number }).port;
      resolve({ server, port: bound, url: `http://localhost:${bound}` });
    });
  });
}
