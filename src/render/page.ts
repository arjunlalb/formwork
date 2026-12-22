import type { Formwork } from '../schema/manifest';
import { createCtx, type Ctx, type RenderOptions } from './context';
import { CSS } from './styles';
import { esc, pill } from './util';
import { approvalBanner, sizeBanner, warnBanner } from './sections/banners';
import { attention, attentionCount, brief, scope } from './sections/brief';
import { components } from './sections/components';
import { contracts } from './sections/contracts';
import { invariants, stateMachines } from './sections/behavior';
import { assumptions, decisions, migrations, questions, risks } from './sections/rationale';
import { stubs } from './sections/stubs';

const THEME_INIT = `<script>try{var t=localStorage.getItem('fw-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>`;

const THEME_BUTTON = `<button class="theme" type="button" id="theme" aria-label="Toggle light and dark theme" title="Toggle light / dark (saved in this browser)"><svg class="i-moon" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><span id="theme-l">Theme</span></button>`;

const THEME_SCRIPT = `(function(){var b=document.getElementById('theme'),r=document.documentElement,mq=matchMedia('(prefers-color-scheme:dark)');function cur(){return r.dataset.theme||(mq.matches?'dark':'light')}function lab(){document.getElementById('theme-l').textContent=cur()==='dark'?'Light':'Dark'}lab();mq.addEventListener&&mq.addEventListener('change',lab);b.addEventListener('click',function(){var n=cur()==='dark'?'light':'dark';r.dataset.theme=n;try{localStorage.setItem('fw-theme',n)}catch(e){}lab()})})();`;

/** Opens the <details> around a hash target (collapsed stub files) before scrolling to it. */
const HASH_SCRIPT = `(function(){function o(){var t=document.getElementById(location.hash.slice(1));if(!t)return;var d=t.closest&&t.closest('details');if(d&&!d.open){d.open=true;t.scrollIntoView()}}addEventListener('hashchange',o);o()})()`;

type NavEntry = [id: string, title: string, count: number | null];

/** Collects the sidebar nav while emitting each `<h2>` section. */
class Sections {
  readonly nav: NavEntry[] = [];
  add(id: string, title: string, count: number | null, body: string): string {
    this.nav.push([id, title, count]);
    return `<h2 id="s-${id}">${esc(title)}${count === null ? '' : ` <span class="pill">${count}</span>`}</h2>${body}`;
  }
}

function sectionList(ctx: Ctx): { html: string; nav: NavEntry[] } {
  const { m, stubFiles } = ctx;
  const s = new Sections();
  const html = [
    s.add('brief', 'Review brief', null, brief(ctx)),
    s.add(
      'attention',
      'Needs your attention',
      attentionCount(ctx),
      attention(ctx) || '<div class="empty">Nothing flagged by the author.</div>',
    ),
    s.add('scope', 'Scope', null, scope(ctx)),
    s.add('components', 'Components & edges', m.components.length, components(ctx)),
    s.add('contracts', 'Contracts & scenarios', m.contracts.length, contracts(ctx)),
    stubFiles.length ? s.add('stubs', 'Stubs (full source)', stubFiles.length, stubs(ctx)) : '',
    m.stateMachines.length ? s.add('states', 'State machines', m.stateMachines.length, stateMachines(ctx)) : '',
    m.invariants.length ? s.add('invariants', 'Invariants', m.invariants.length, invariants(ctx)) : '',
    s.add('decisions', 'Decisions', m.decisions.length, decisions(ctx) || '<div class="empty">None recorded.</div>'),
    s.add('assumptions', 'Assumptions', m.assumptions.length, assumptions(ctx) || '<div class="empty">None recorded.</div>'),
    m.risks.length ? s.add('risks', 'Risks', m.risks.length, risks(ctx)) : '',
    m.migrations.length ? s.add('migrations', 'Breaking migrations', m.migrations.length, migrations(ctx)) : '',
    s.add('questions', 'Open questions', m.openQuestions.length, questions(ctx) || '<div class="empty">None.</div>'),
  ].join('\n');
  return { html, nav: s.nav };
}

const navHtml = (m: Formwork, nav: NavEntry[]): string =>
  `<nav><div class="t">${esc(m.id)}</div>${nav.map(([id, t, n]) => `<a href="#s-${id}">${esc(t)}${n === null ? '' : `<span class="cnt">${n}</span>`}</a>`).join('')}</nav>`;

function header(ctx: Ctx): string {
  const { m, locked } = ctx;
  return `<h1>${esc(m.title)}</h1>
<div class="meta"><span class="id">${esc(m.id)}</span>${pill(m.status, locked ? 'ok' : m.status === 'in-review' ? 'warn' : 'draft')}<span>schema v${esc(m.schemaVersion)}</span>${m.supersedes ? `<span>supersedes <span class="id">${esc(m.supersedes)}</span></span>` : ''}</div>
${approvalBanner(ctx)}${sizeBanner(ctx)}${warnBanner(ctx)}`;
}

export function renderHtml(m: Formwork, opts: RenderOptions = {}): string {
  const ctx = createCtx(m, opts);
  const { html, nav } = sectionList(ctx);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(m.title)} — formwork</title>${THEME_INIT}<style>${CSS}</style></head><body>
${THEME_BUTTON}<div class="wrap">
${navHtml(m, nav)}
<main>
${header(ctx)}
${html}
<p class="empty" style="margin-top:40px">Generated from <code>${esc(m.id)}.formwork.json</code>. Read-only view; edit the JSON and regenerate.</p>
</main></div><script>${THEME_SCRIPT}${HASH_SCRIPT}</script></body></html>`;
}
