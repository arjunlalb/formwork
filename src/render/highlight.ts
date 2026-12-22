import { esc } from './util';

/** Pulls the declaration of `symbol` (with its leading JSDoc) out of a stub's source text. */
export function extractStub(src: string, symbol: string): string | null {
  const re = new RegExp(`^[ \\t]*export\\s+(?:declare\\s+)?(?:abstract\\s+)?(interface|type|class|function|const|enum)\\s+${symbol}\\b`, 'm');
  const m = re.exec(src);
  if (!m) return null;
  const kind = m[1] ?? '';
  let start = m.index;
  // include a directly preceding JSDoc block
  const before = src.slice(0, start).replace(/[ \t]*$/, '');
  if (/\*\/\s*$/.test(before)) {
    const open = before.lastIndexOf('/**');
    if (open >= 0) start = open;
  }
  let depth = 0;
  let end = src.length;
  for (let i = m.index + m[0].length; i < src.length; i++) {
    const c = src[i] ?? '';
    if ('{(['.includes(c)) depth++;
    else if ('})]'.includes(c)) {
      depth--;
      if (depth === 0 && c === '}' && ['interface', 'class', 'enum'].includes(kind)) {
        end = i + 1;
        break;
      }
    } else if (c === ';' && depth <= 0) {
      end = i + 1;
      break;
    }
  }
  return src.slice(start, end).split('\n').slice(0, 60).join('\n').trimEnd();
}

/** Single-pass TypeScript highlighter (comments, strings, keywords). */
export function colorizeTs(code: string): string {
  // single pass over the raw text so keywords inside comments are never re-wrapped, and our own markup is never re-scanned
  const re = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|('[^'\n]*'|"[^"\n]*"|`[^`\n]*`)|\b(import|export|declare|interface|type|class|function|const|enum|readonly|extends|implements|async|abstract|keyof|typeof|new|return)\b|\bfrom(?=\s*['"])/g;
  let out = '', last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    // comments are wrapped per line so every '\n' sits between balanced spans (line-numbered view splits on it)
    out +=
      m[1] !== undefined
        ? m[1].split('\n').map((l) => `<span class="cm">${esc(l)}</span>`).join('\n')
        : m[2] !== undefined
          ? esc(m[2])
          : `<span class="kw">${esc(m[3] ?? 'from')}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}
