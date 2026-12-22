/** The viewer's single-page shell: markup, styles and script as plain strings (no build step, no network). */

const CSS = `
:root{--bg:#fff;--fg:#09090b;--card:#fff;--muted:#f4f4f5;--mfg:#71717a;--border:#e4e4e7;--ring:#a1a1aa;--primary:#18181b;--pfg:#fafafa;--hover:#f4f4f5;--sel:#eeeef0;
--ok-bg:#dcfce7;--ok-fg:#166534;--warn-bg:#fef3c7;--warn-fg:#92400e;--bad-bg:#fee2e2;--bad-fg:#991b1b;--info-bg:#dbeafe;--info-fg:#1e40af;--zinc-bg:#f4f4f5;--zinc-fg:#52525b;
--k:#0550ae;--s:#0a7f3f;--n:#b4540a;--b:#8250df;--code:#fafafa;
--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
:root[data-theme=dark]{--bg:#09090b;--fg:#fafafa;--card:#0c0c0f;--muted:#18181b;--mfg:#a1a1aa;--border:#27272a;--ring:#52525b;--primary:#fafafa;--pfg:#18181b;--hover:#18181b;--sel:#222226;
--ok-bg:#052e16;--ok-fg:#86efac;--warn-bg:#3b2a05;--warn-fg:#fcd34d;--bad-bg:#3f1214;--bad-fg:#fca5a5;--info-bg:#10264d;--info-fg:#93c5fd;--zinc-bg:#27272a;--zinc-fg:#d4d4d8;
--k:#79c0ff;--s:#7ee787;--n:#ffa657;--b:#d2a8ff;--code:#101013}
*{box-sizing:border-box}html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 var(--sans);display:grid;grid-template-columns:340px 1fr;overflow:hidden}
button{font:inherit;color:inherit;cursor:pointer}
a{color:inherit}
aside{border-right:1px solid var(--border);display:flex;flex-direction:column;min-height:0;background:var(--bg)}
.brand{padding:16px 16px 8px;display:flex;align-items:baseline;gap:8px}
.brand a{font-weight:650;font-size:16px;letter-spacing:-.01em;text-decoration:none}
.brand span{color:var(--mfg);font-size:12px}
.tools{padding:4px 12px 8px;display:grid;gap:8px}
input[type=search]{width:100%;padding:7px 10px;border:1px solid var(--border);border-radius:6px;background:var(--bg);color:var(--fg);font:inherit;outline:none}
input[type=search]:focus{border-color:var(--ring);box-shadow:0 0 0 3px color-mix(in srgb,var(--ring) 25%,transparent)}
.chips{display:flex;flex-wrap:wrap;gap:4px}
.chip{border:1px solid var(--border);background:transparent;border-radius:999px;padding:1px 9px;font-size:12px;color:var(--mfg)}
.chip[aria-pressed=true]{background:var(--primary);color:var(--pfg);border-color:var(--primary)}
.list{overflow:auto;flex:1;padding:0 8px 8px}
.repo{padding:12px 8px 4px;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--mfg);font-weight:600;display:flex;justify-content:space-between}
.item{display:block;width:100%;text-align:left;border:0;background:transparent;border-radius:6px;padding:8px;margin:1px 0;text-decoration:none}
.item:hover{background:var(--hover)}.item.sel{background:var(--sel)}
.item .t{font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.item .m{display:flex;gap:6px;align-items:center;margin-top:3px;color:var(--mfg);font-size:12px;flex-wrap:wrap}
.badge{display:inline-flex;align-items:center;border-radius:999px;padding:0 8px;font-size:11.5px;font-weight:550;line-height:18px;background:var(--zinc-bg);color:var(--zinc-fg);white-space:nowrap}
.b-approved,.b-implemented,.b-ok{background:var(--ok-bg);color:var(--ok-fg)}
.b-in-review,.b-warn{background:var(--warn-bg);color:var(--warn-fg)}
.b-implementing{background:var(--info-bg);color:var(--info-fg)}
.b-bad{background:var(--bad-bg);color:var(--bad-fg)}
.foot{border-top:1px solid var(--border);padding:8px 12px;display:flex;gap:8px;align-items:center;justify-content:space-between}
.btn{border:1px solid var(--border);background:var(--bg);border-radius:6px;padding:4px 10px;font-size:13px}
.btn:hover{background:var(--hover)}
main{display:flex;flex-direction:column;min-width:0;min-height:0}
.head{padding:16px 24px 0;border-bottom:1px solid var(--border)}
.head h1{margin:0;font-size:20px;letter-spacing:-.01em;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.meta{color:var(--mfg);font-size:12.5px;margin:6px 0 10px;display:flex;gap:6px 14px;flex-wrap:wrap;align-items:center}
.meta code{font-family:var(--mono);font-size:12px}
.tabs{display:flex;gap:2px;margin-bottom:-1px}
.tab{border:0;background:transparent;padding:8px 12px;color:var(--mfg);border-bottom:2px solid transparent;font-weight:500}
.tab:hover{color:var(--fg)}.tab[aria-selected=true]{color:var(--fg);border-bottom-color:var(--primary)}
.pane{flex:1;min-height:0;overflow:auto}
iframe{width:100%;height:100%;border:0;display:block;background:var(--bg)}
.pad{padding:24px;max-width:1100px}
h2{font-size:15px;margin:24px 0 8px}h2:first-child{margin-top:0}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.card{border:1px solid var(--border);border-radius:8px;padding:12px 14px;background:var(--card)}
.card b{display:block;font-size:24px;letter-spacing:-.02em}.card span{color:var(--mfg);font-size:12.5px}
.attn{display:grid;gap:6px}
.row{display:flex;gap:10px;align-items:center;border:1px solid var(--border);border-radius:8px;padding:8px 12px;background:var(--card);text-decoration:none}
.row:hover{background:var(--hover)}.row .grow{flex:1;min-width:0}.row small{color:var(--mfg)}
.empty{color:var(--mfg);padding:24px 8px}
.json{display:grid;grid-template-columns:200px 1fr;height:100%}
.outline{border-right:1px solid var(--border);padding:12px 8px;overflow:auto}
.outline button{display:flex;width:100%;justify-content:space-between;border:0;background:transparent;text-align:left;padding:3px 8px;border-radius:5px;color:var(--mfg);font-family:var(--mono);font-size:12px}
.outline button:hover{background:var(--hover);color:var(--fg)}
.treewrap{overflow:auto;padding:12px 16px}
.bar{display:flex;gap:6px;margin-bottom:10px}
.tree,pre.raw{font:12.5px/1.6 var(--mono);background:var(--code);border:1px solid var(--border);border-radius:8px;padding:12px 14px;margin:0}
pre.raw{white-space:pre-wrap;word-break:break-word}
.tree details{margin-left:16px}.tree>details,.tree>div{margin-left:0}
.tree summary{cursor:pointer;list-style:none;margin-left:-14px;padding-left:14px;position:relative}
.tree summary::-webkit-details-marker{display:none}
.tree summary::before{content:"\\25B8";position:absolute;left:0;color:var(--mfg)}
.tree details[open]>summary::before{content:"\\25BE"}
.tree .leaf{margin-left:16px;word-break:break-word}
.k{color:var(--k)}.s{color:var(--s)}.n{color:var(--n)}.bo{color:var(--b)}.dim{color:var(--mfg)}
.issue{border:1px solid var(--border);border-radius:8px;padding:8px 12px;margin:6px 0;background:var(--card)}
.issue code{font-family:var(--mono);font-size:12px;color:var(--mfg)}
kbd{font:11px var(--mono);border:1px solid var(--border);border-radius:4px;padding:0 4px;color:var(--mfg)}
@media (max-width:820px){body{grid-template-columns:1fr;overflow:auto}aside{max-height:45vh}}
`;

const SCRIPT = String.raw`
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function h(tag, props, kids) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) e.append(c); });
    return e;
  }
  var STATUSES = ['draft', 'in-review', 'approved', 'implementing', 'implemented', 'superseded'];
  var state = { entries: [], q: '', status: null };
  var root = document.documentElement;

  function theme() { return root.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'); }
  try { var saved = localStorage.getItem('fw-theme'); if (saved === 'dark' || saved === 'light') root.dataset.theme = saved; } catch (e) {}
  if (!root.dataset.theme) root.dataset.theme = theme();

  function badge(text, cls) { return h('span', { class: 'badge ' + (cls || ''), text: text }); }
  function statusBadge(e) { return badge(e.status || 'unknown', 'b-' + (e.status || 'x')); }
  function healthBadges(e) {
    var out = [];
    if (e.health === 'missing') out.push(badge('missing', 'b-bad'));
    else if (e.drift) out.push(badge('drift', 'b-bad'));
    else if (e.health === 'invalid') out.push(badge('invalid', 'b-bad'));
    if (e.blockingQuestions) out.push(badge(e.blockingQuestions + ' blocking', 'b-warn'));
    return out;
  }
  function when(x) { return x ? new Date(x).toLocaleString() : ''; }
  function route() {
    var m = /^#\/m\/([a-f0-9]+)(?:\/(\w+))?/.exec(location.hash);
    return m ? { key: m[1], tab: m[2] || 'review' } : null;
  }
  function find(key) { return state.entries.filter(function (e) { return e.key === key; })[0]; }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

  function visible() {
    var q = state.q.toLowerCase();
    return state.entries.filter(function (e) {
      if (state.status && e.status !== state.status) return false;
      if (!q) return true;
      return [e.id, e.title, e.repoName, e.relPath, e.intent].join(' ').toLowerCase().indexOf(q) >= 0;
    });
  }

  function renderList() {
    var list = $('.list'); list.textContent = '';
    var rows = visible();
    if (!rows.length) { list.append(h('div', { class: 'empty', text: state.entries.length ? 'No matches.' : 'Nothing tracked yet. Run: formwork-cli track <dir>' })); return; }
    var sel = route(), groups = {}, order = [];
    rows.forEach(function (e) { if (!groups[e.repo]) { groups[e.repo] = []; order.push(e.repo); } groups[e.repo].push(e); });
    order.forEach(function (repo) {
      var g = groups[repo];
      list.append(h('div', { class: 'repo', title: repo }, [h('span', { text: g[0].repoName }), h('span', { text: String(g.length) })]));
      g.forEach(function (e) {
        list.append(h('a', { class: 'item' + (sel && sel.key === e.key ? ' sel' : ''), href: '#/m/' + e.key + '/' + (sel && sel.key === e.key ? sel.tab : 'review') }, [
          h('div', { class: 't', text: e.title || e.id || e.relPath }),
          h('div', { class: 'm' }, [statusBadge(e)].concat(healthBadges(e), [h('span', { text: e.id || '' })]))
        ]));
      });
    });
  }

  function renderChips() {
    var c = $('.chips'); c.textContent = '';
    STATUSES.forEach(function (s) {
      var n = state.entries.filter(function (e) { return e.status === s; }).length;
      if (!n) return;
      c.append(h('button', { class: 'chip', 'aria-pressed': String(state.status === s), text: s + ' ' + n, onclick: function () { state.status = state.status === s ? null : s; renderChips(); renderList(); } }));
    });
  }

  function home() {
    var pane = $('.pane'); pane.textContent = '';
    $('.head').replaceChildren(h('h1', { text: 'Overview' }), h('div', { class: 'meta', text: state.entries.length + ' tracked formworks across ' + new Set(state.entries.map(function (e) { return e.repo; })).size + ' repos' }));
    var pad = h('div', { class: 'pad' });
    var counts = h('div', { class: 'cards' });
    STATUSES.forEach(function (s) {
      var n = state.entries.filter(function (e) { return e.status === s; }).length;
      counts.append(h('div', { class: 'card' }, [h('b', { text: String(n) }), h('span', { text: s })]));
    });
    pad.append(h('h2', { text: 'By status' }), counts);

    var locked = ['approved', 'implementing', 'implemented'];
    var items = [];
    state.entries.forEach(function (e) {
      if (e.health === 'missing') items.push([e, 'bad', 'File no longer exists. Untrack it with: formwork-cli untrack --missing']);
      else if (e.drift) items.push([e, 'bad', 'Approval drift: the spec or a stub changed after approval. Re-review and re-approve, or revert.']);
      else if (e.health === 'invalid') items.push([e, 'bad', e.issues.length + ' validation issue(s)']);
      else if (e.status === 'in-review') items.push([e, 'warn', 'Waiting for approval' + (e.blockingQuestions ? ' (' + e.blockingQuestions + ' blocking question(s))' : '')]);
      else if (e.blockingQuestions && locked.indexOf(e.status) < 0) items.push([e, 'warn', e.blockingQuestions + ' blocking question(s) to resolve before approval']);
      else if (e.unverifiedAssumptions && locked.indexOf(e.status) >= 0) items.push([e, 'warn', e.unverifiedAssumptions + ' unverified assumption(s) in a locked spec']);
    });
    pad.append(h('h2', { text: 'Needs attention (' + items.length + ')' }));
    if (!items.length) pad.append(h('div', { class: 'empty', text: state.entries.length ? 'Everything tracked looks healthy.' : 'Nothing tracked yet. Run: formwork-cli track <dir>' }));
    var box = h('div', { class: 'attn' });
    items.forEach(function (it) {
      var e = it[0];
      box.append(h('a', { class: 'row', href: '#/m/' + e.key + '/' + (it[1] === 'bad' ? 'issues' : 'review') }, [
        badge(it[1] === 'bad' ? 'problem' : 'todo', 'b-' + it[1]),
        h('div', { class: 'grow' }, [h('div', { text: e.title || e.id || e.relPath }), h('small', { text: e.repoName + ' · ' + it[2] })]),
        statusBadge(e)
      ]));
    });
    pad.append(box);
    pane.append(pad);
  }

  function detail(e, tab) {
    var head = $('.head');
    var meta = h('div', { class: 'meta' }, [
      h('span', { text: e.repoName }), h('code', { text: e.relPath })
    ]);
    if (e.approvedBy) meta.append(h('span', { text: 'approved by ' + e.approvedBy + ' · ' + when(e.approvedAt) }));
    meta.append(h('span', { text: e.counts.components + ' components · ' + e.counts.contracts + ' contracts · ' + e.counts.scenarios + ' scenarios' }));
    meta.append(h('button', { class: 'btn', text: 'Copy path', onclick: function (ev) { navigator.clipboard.writeText(e.path); ev.target.textContent = 'Copied'; setTimeout(function () { ev.target.textContent = 'Copy path'; }, 1200); } }));
    var tabs = h('div', { class: 'tabs', role: 'tablist' });
    [['review', 'Review'], ['json', 'JSON'], ['issues', 'Issues' + (e.issues.length + e.warnings.length ? ' (' + (e.issues.length + e.warnings.length) + ')' : '')]].forEach(function (t) {
      tabs.append(h('button', { class: 'tab', role: 'tab', 'aria-selected': String(tab === t[0]), text: t[1], onclick: function () { go('#/m/' + e.key + '/' + t[0]); } }));
    });
    head.replaceChildren(h('h1', {}, [h('span', { text: e.title || e.id || e.relPath }), statusBadge(e)].concat(healthBadges(e))), meta, tabs);
    var pane = $('.pane'); pane.textContent = '';
    if (tab === 'json') return jsonView(e, pane);
    if (tab === 'issues') return issuesView(e, pane);
    pane.append(h('iframe', { sandbox: 'allow-scripts allow-same-origin', src: '/m/' + e.key + '/review?theme=' + theme(), title: 'Review page for ' + (e.id || e.relPath) }));
  }

  function issuesView(e, pane) {
    var pad = h('div', { class: 'pad' });
    function section(title, list, cls) {
      pad.append(h('h2', { text: title + ' (' + list.length + ')' }));
      if (!list.length) pad.append(h('div', { class: 'empty', text: 'None.' }));
      list.forEach(function (i) { pad.append(h('div', { class: 'issue' }, [badge(cls === 'bad' ? 'error' : 'warning', 'b-' + cls), ' ', h('code', { text: i.path }), h('div', { text: i.message })])); });
    }
    if (e.drift) pad.append(h('div', { class: 'issue' }, [badge('drift', 'b-bad'), h('div', { text: 'The approval digest no longer matches. The manifest or a referenced stub file changed after approval.' })]));
    section('Errors', e.issues, 'bad');
    section('Warnings', e.warnings, 'warn');
    pane.append(pad);
  }

  function jsonView(e, pane) {
    pane.textContent = 'Loading…';
    fetch('/api/m/' + e.key + '/raw').then(function (r) { return r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)); }).then(function (text) {
      var data; try { data = JSON.parse(text); } catch (err) { pane.replaceChildren(h('div', { class: 'treewrap' }, [h('pre', { class: 'raw', text: text })])); return; }
      var tree = h('div', { class: 'tree' });
      var outline = h('div', { class: 'outline' });
      var raw = h('pre', { class: 'raw', text: text, hidden: true });
      function leaf(v) {
        if (typeof v === 'string') return h('span', { class: 's', text: JSON.stringify(v) });
        if (typeof v === 'number') return h('span', { class: 'n', text: String(v) });
        return h('span', { class: 'bo', text: String(v) });
      }
      function build(key, v, depth, id) {
        var label = key === null ? [] : [h('span', { class: 'k', text: JSON.stringify(String(key)) }), h('span', { class: 'dim', text: ': ' })];
        if (v !== null && typeof v === 'object') {
          var isArr = Array.isArray(v), keys = Object.keys(v);
          var d = h('details', { id: id, open: depth < 1 });
          d.append(h('summary', {}, label.concat([h('span', { class: 'dim', text: isArr ? '[' + keys.length + ']' : '{' + keys.length + '}' })])));
          keys.forEach(function (k) { d.append(build(isArr ? null : k, v[k], depth + 1)); });
          return d;
        }
        return h('div', { class: 'leaf' }, label.concat([leaf(v)]));
      }
      Object.keys(data).forEach(function (k) {
        var id = 'k-' + k, v = data[k];
        tree.append(build(k, v, 0, id));
        outline.append(h('button', { text: k, onclick: function () { var t = document.getElementById(id); if (t && t.tagName === 'DETAILS') t.open = true; if (t) t.scrollIntoView({ block: 'start' }); } }, []));
      });
      var all = function (open) { tree.querySelectorAll('details').forEach(function (d) { d.open = open; }); };
      var bar = h('div', { class: 'bar' }, [
        h('button', { class: 'btn', text: 'Expand all', onclick: function () { raw.hidden = true; tree.hidden = false; all(true); } }),
        h('button', { class: 'btn', text: 'Collapse all', onclick: function () { raw.hidden = true; tree.hidden = false; all(false); } }),
        h('button', { class: 'btn', text: 'Raw', onclick: function () { raw.hidden = !raw.hidden; tree.hidden = !raw.hidden; } }),
        h('button', { class: 'btn', text: 'Copy JSON', onclick: function (ev) { navigator.clipboard.writeText(text); ev.target.textContent = 'Copied'; setTimeout(function () { ev.target.textContent = 'Copy JSON'; }, 1200); } })
      ]);
      pane.replaceChildren(h('div', { class: 'json' }, [outline, h('div', { class: 'treewrap' }, [bar, tree, raw])]));
    }).catch(function (err) { pane.replaceChildren(h('div', { class: 'pad empty', text: 'Could not load: ' + err.message })); });
  }

  function render() {
    renderList();
    var r = route();
    if (!r) return home();
    var e = find(r.key);
    if (!e) { $('.head').replaceChildren(h('h1', { text: 'Not found' })); $('.pane').replaceChildren(h('div', { class: 'pad empty', text: 'That manifest is no longer tracked.' })); return; }
    detail(e, r.tab);
  }

  function load(refresh) {
    return fetch('/api/manifests' + (refresh ? '?refresh=1' : '')).then(function (r) { return r.json(); }).then(function (d) {
      var changed = JSON.stringify(d) !== JSON.stringify(state.entries);
      state.entries = d;
      renderChips();
      if (changed || refresh) render();
    });
  }

  $('#q').addEventListener('input', function (ev) { state.q = ev.target.value; renderList(); });
  $('#refresh').addEventListener('click', function () { load(true); });
  $('#theme').addEventListener('click', function () {
    var n = theme() === 'dark' ? 'light' : 'dark'; root.dataset.theme = n;
    try { localStorage.setItem('fw-theme', n); } catch (e) {}
    $('#theme').textContent = n === 'dark' ? 'Light' : 'Dark';
    var r = route(); if (r && r.tab === 'review') render();
  });
  $('#theme').textContent = theme() === 'dark' ? 'Light' : 'Dark';
  window.addEventListener('hashchange', render);
  window.addEventListener('focus', function () { load(false); });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === '/' && document.activeElement.id !== 'q') { ev.preventDefault(); $('#q').focus(); }
    else if (ev.key === 'Escape') { $('#q').blur(); }
  });
  load(false);
})();
`;

export function shellHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>formwork</title>
<script>try{var t=localStorage.getItem('fw-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>
<style>${CSS}</style>
</head>
<body>
<aside>
  <div class="brand"><a href="#/">formwork</a><span>local viewer</span></div>
  <div class="tools">
    <input id="q" type="search" placeholder="Search id, title, repo, path  ( / )" autocomplete="off" aria-label="Search">
    <div class="chips"></div>
  </div>
  <div class="list"></div>
  <div class="foot"><button class="btn" id="theme">Dark</button><button class="btn" id="refresh" title="Rescan tracked folders">Rescan</button></div>
</aside>
<main>
  <div class="head"></div>
  <div class="pane"></div>
</main>
<script>${SCRIPT}</script>
</body>
</html>
`;
}
