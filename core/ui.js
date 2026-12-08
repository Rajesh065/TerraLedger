/* TerraLedger UI: shell, tables, forms, detail pages, analytics, dashboard, reports, search, settings */
(function (g) {
  'use strict';
  var AGRO = g.AGRO, U = AGRO.U, S = AGRO.Store, C = AGRO.Charts;
  var esc = U.esc;
  var UI = AGRO.UI = { actions: {}, state: {}, token: 0 };

  /* ---------- badges ---------- */
  var GOOD = /^(active|completed|paid|delivered|approved|valid|online|healthy|resolved|closed|verified|cleared|operational|available|received|settled|disbursed|fulfilled|excellent|good|present|in stock|recommended|reimbursed|published|a|none|stable|controlled|submitted|processed|harvested|running|reviewed|positive|owned|yes|rising|reported|flown|applied|grid|solar|sown|growing)$/i;
  var BAD = /^(critical|high|severe|outbreak|overdue|rejected|expired|offline|fault|bounced|blacklisted|terminated|out of stock|deceased|cancelled|poor|absent|urgent|blocked|suspended|discouraged|negative|delayed|c|falling|outage|abandoned|resigned|no|retired|powe?r fail|temp high|humidity high|door open|follow-up due|action pending)$/i;
  var WARN = /^(pending|open|medium|moderate|low stock|partial|part paid|draft|in progress|fair|probation|under review|on hold|on leave|low battery|maintenance|under maintenance|under repair|scheduled|planned|unpaid|b|neutral|expiring soon|filed|surveyed|acknowledged|treating|under treatment|to do|running low|near full|restructured|half day|leave|dry|fallow|preparing|sent|allowed|reported)$/i;
  UI.badge = function (v) {
    var s = String(v);
    var c = BAD.test(s) ? 'bad' : GOOD.test(s) ? 'good' : WARN.test(s) ? 'warn' : 'neutral';
    return '<span class="badge b-' + c + '">' + esc(s) + '</span>';
  };

  /* ---------- toast / modal ---------- */
  UI.toast = function (msg, type) {
    var host = U.qs('#toasts');
    if (!host) return;
    var d = document.createElement('div');
    d.className = 'toast t-' + (type || 'ok');
    d.setAttribute('role', 'status');
    d.textContent = msg;
    host.appendChild(d);
    setTimeout(function () { d.classList.add('out'); }, 2600);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 3100);
  };
  UI.confirm = function (title, body, okLabel) {
    return new Promise(function (resolve) {
      var host = U.qs('#modal');
      host.innerHTML = '<div class="modal-back" data-act="modalCancel"></div><div class="modal-box" role="dialog" aria-modal="true"><h3>' + esc(title) + '</h3><p>' + esc(body) + '</p><div class="modal-actions"><button class="btn" data-act="modalCancel">Cancel</button><button class="btn btn-danger" id="modalOk" data-act="modalOk">' + esc(okLabel || 'Confirm') + '</button></div></div>';
      host.classList.add('open');
      UI._modalResolve = function (v) { host.classList.remove('open'); host.innerHTML = ''; UI._modalResolve = null; resolve(v); };
      var ok = U.qs('#modalOk'); if (ok) ok.focus();
    });
  };
  UI.actions.modalOk = function () { if (UI._modalResolve) UI._modalResolve(true); };
  UI.actions.modalCancel = function () { if (UI._modalResolve) UI._modalResolve(false); };

  /* ---------- shell ---------- */
  UI.buildShell = function () {
    var app = U.qs('#app');
    var nav = [];
    nav.push(navLink('/', '🏠', 'Dashboard'));
    nav.push(navLink('/reports', '📊', 'Report Builder'));
    nav.push(navLink('/search', '🔎', 'Global Search'));
    AGRO.groups.forEach(function (grp) {
      var mods = AGRO.order.filter(function (id) { return AGRO.modules[id].group === grp; });
      if (!mods.length) return;
      nav.push('<details class="navgrp" open><summary>' + esc(grp) + '<span class="cnt">' + mods.length + '</span></summary>' +
        mods.map(function (id) { var m = AGRO.modules[id]; return navLink('/m/' + id, m.icon, m.title); }).join('') + '</details>');
    });
    nav.push(navLink('/settings', '⚙️', 'Settings & Data'));
    nav.push(navLink('/about', 'ℹ️', 'About'));
    app.innerHTML =
      '<div class="shell">' +
      '<aside class="side" id="side"><a class="brand" href="#/"><span class="logo">🌾</span><span><b>TerraLedger</b><small>Smart Farm Operations</small></span></a><nav id="nav">' + nav.join('') + '</nav></aside>' +
      '<div class="scrim" data-act="toggleSide"></div>' +
      '<div class="main"><header class="top">' +
      '<button class="btn icon" data-act="toggleSide" aria-label="Toggle menu">☰</button>' +
      '<form class="gsearch" id="gsearch" autocomplete="off"><input class="inp" id="gq" type="search" placeholder="Search all records (press /)" aria-label="Global search"><button class="btn" type="submit">Search</button></form>' +
      '<div class="crumbs" id="crumbs"></div>' +
      '<button class="btn icon" data-act="theme" aria-label="Toggle theme" title="Toggle theme">◐</button>' +
      '</header><main id="view" tabindex="-1"></main></div></div>' +
      '<div id="toasts" aria-live="polite"></div><div id="modal" class="modal"></div>';
    U.qs('#gsearch').addEventListener('submit', function (e) {
      e.preventDefault();
      var q = U.qs('#gq').value.trim();
      location.hash = U.link('/search', { q: q });
    });
  };
  function navLink(path, icon, label) {
    return '<a class="navlink" data-path="' + path + '" href="#' + path + '"><span class="ni">' + icon + '</span>' + esc(label) + '</a>';
  }
  UI.markActive = function (path) {
    U.qsa('.navlink').forEach(function (a) {
      var p = a.getAttribute('data-path');
      var on = p === '/' ? path === '/' : (path === p || path.indexOf(p + '/') === 0);
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var side = U.qs('#side'); if (side) document.body.classList.remove('side-open');
  };
  UI.setCrumbs = function (items) {
    var c = U.qs('#crumbs'); if (!c) return;
    c.innerHTML = items.map(function (it, i) {
      return it.href && i < items.length - 1 ? '<a href="' + it.href + '">' + esc(it.label) + '</a>' : '<span>' + esc(it.label) + '</span>';
    }).join('<i>›</i>');
  };
  UI.view = function (html) { var v = U.qs('#view'); v.innerHTML = html; v.scrollTop = 0; window.scrollTo(0, 0); };
  UI.loading = function (msg) { UI.view('<div class="loading"><div class="spin"></div><p>' + esc(msg || 'Loading…') + '</p></div>'); };
  UI.error = function (err) {
    console.error(err);
    UI.view('<div class="card center"><h2>Something went wrong</h2><p class="muted">' + esc(err && err.message ? err.message : err) + '</p><p><a class="btn btn-primary" href="#/">Back to dashboard</a></p></div>');
  };
  UI.notFound = function (what) {
    UI.setCrumbs([{ label: 'Not found' }]);
    UI.view('<div class="card center"><div class="big">🧭</div><h2>' + esc(what || 'Page not found') + '</h2><p class="muted">The page or record you opened does not exist.</p><p><a class="btn btn-primary" href="#/">Go to dashboard</a> <a class="btn" href="javascript:history.back()">Go back</a></p></div>');
  };

  /* ---------- value rendering ---------- */
  UI.cell = function (mod, f, rec) {
    var v = rec[f.k];
    if (v === undefined || v === null || v === '') return '<span class="muted">—</span>';
    if (f.t === 'ref') {
      return '<a href="#/m/' + f.ref + '/' + encodeURIComponent(v) + '">' + esc(S.isLoaded(f.ref) ? S.title(f.ref, v) : v) + '</a>';
    }
    if (f.t === 'bool') return UI.badge(v ? 'Yes' : 'No');
    if (f.t === 'select' && (f.k === 'status' || f.k === 'severity' || f.k === 'priority' || f.k === 'stage' || f.k === 'health' || f.k === 'grade' || f.k === 'payment_status' || f.k === 'quality' || f.k === 'trend' || f.k === 'alert' || f.k === 'anomaly')) return UI.badge(v);
    var fmt = mod.format && mod.format[f.k];
    return esc(fmt ? fmt(v, rec) : v);
  };
  UI.plain = function (mod, f, rec) {
    var v = rec[f.k];
    if (v === undefined || v === null || v === '') return '';
    if (f.t === 'ref') return S.isLoaded(f.ref) ? S.title(f.ref, v) : v;
    if (f.t === 'bool') return v ? 'Yes' : 'No';
    return v;
  };
  function refsOf(mod) {
    var out = [];
    mod.fields.forEach(function (f) { if (f.t === 'ref' && out.indexOf(f.ref) < 0) out.push(f.ref); });
    return out;
  }
  UI.preload = function (mod, extra) {
    var ids = [mod.id].concat(refsOf(mod)).concat(extra || []);
    var seen = {}, uniq = [];
    ids.forEach(function (i) { if (!seen[i]) { seen[i] = 1; uniq.push(i); } });
    return S.loadMany(uniq);
  };

  /* ---------- list view ---------- */
  var hayCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function hay(mod, rec) {
    var h = hayCache && hayCache.get(rec);
    if (h) return h;
    var parts = [rec.id];
    mod.fields.forEach(function (f) {
      var v = rec[f.k];
      if (v === undefined || v === null) return;
      parts.push(String(v));
      if (f.t === 'ref' && S.isLoaded(f.ref)) parts.push(String(S.title(f.ref, v)));
    });
    h = parts.join(' | ').toLowerCase();
    if (hayCache) hayCache.set(rec, h);
    return h;
  }
  function listState(id) {
    return UI.state[id] || (UI.state[id] = { q: '', sort: 'id', dir: 1, page: 1, size: 25, f: {}, ref: null, sel: {} });
  }
  function tableFields(mod) {
    return mod.fields.filter(function (f) { return f.tbl !== false; }).slice(0, 8);
  }
  function filteredRows(mod, st) {
    var rows = S.rows(mod.id);
    if (st.ref) rows = rows.filter(function (r) { return String(r[st.ref.k]) === st.ref.v; });
    Object.keys(st.f).forEach(function (k) {
      if (st.f[k] !== '') rows = rows.filter(function (r) { return String(r[k]) === st.f[k]; });
    });
    if (st.q) {
      var terms = st.q.toLowerCase().split(/\s+/).filter(Boolean);
      rows = rows.filter(function (r) { var h = hay(mod, r); return terms.every(function (t) { return h.indexOf(t) >= 0; }); });
    }
    var key = st.sort, dir = st.dir;
    var f = mod.fields.filter(function (x) { return x.k === key; })[0];
    var numeric = f && (f.t === 'number' || f.t === 'money');
    var isRef = f && f.t === 'ref';
    var out = rows.slice();
    out.sort(function (a, b) {
      var x = a[key], y = b[key];
      if (numeric) { x = Number(x) || 0; y = Number(y) || 0; return (x - y) * dir; }
      if (isRef) { x = S.title(f.ref, x); y = S.title(f.ref, y); }
      x = x === undefined || x === null ? '' : String(x); y = y === undefined || y === null ? '' : String(y);
      return (x < y ? -1 : x > y ? 1 : 0) * dir;
    });
    return out;
  }

  UI.listView = function (id, query) {
    var mod = AGRO.modules[id];
    if (!mod) return UI.notFound('Unknown module "' + id + '"');
    UI.setCrumbs([{ label: 'Home', href: '#/' }, { label: mod.group }, { label: mod.title }]);
    UI.loading('Loading ' + mod.title + '…');
    var token = UI.token;
    return UI.preload(mod).then(function () {
      if (token !== UI.token) return;
      var st = listState(id);
      st.ref = null;
      if (query && query.ref) {
        var ix = query.ref.indexOf(':');
        if (ix > 0) st.ref = { k: query.ref.slice(0, ix), v: query.ref.slice(ix + 1) };
      }
      st.page = 1; st.sel = {};
      var filters = mod.fields.filter(function (f) { return f.filter && f.t === 'select'; }).slice(0, 4);
      var h = [];
      h.push('<div class="page-head"><div><h1>' + esc(mod.icon + ' ' + mod.title) + '</h1><p class="muted" id="subline"></p></div><div class="head-actions">' +
        '<a class="btn" href="#/m/' + id + '/analytics">📈 Analytics</a>' +
        '<button class="btn" data-act="exportCsv" data-id="' + id + '">⬇ Export CSV</button>' +
        '<label class="btn" for="importFile">⬆ Import CSV</label><input type="file" id="importFile" accept=".csv,text/csv" hidden data-id="' + id + '">' +
        '<a class="btn btn-primary" href="#/m/' + id + '/new">＋ New ' + esc(mod.singular) + '</a></div></div>');
      h.push('<div class="card toolbar"><input class="inp" id="lq" type="search" placeholder="Search ' + esc(mod.title.toLowerCase()) + '…" value="' + esc(st.q) + '" aria-label="Search records">');
      filters.forEach(function (f) {
        h.push('<select class="inp" data-filter="' + f.k + '" aria-label="Filter by ' + esc(f.l) + '"><option value="">All ' + esc(f.l) + '</option>' +
          f.v.map(function (o) { return '<option value="' + esc(o) + '"' + (st.f[f.k] === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>');
      });
      h.push('<select class="inp" id="lsize" aria-label="Rows per page">' + [10, 25, 50, 100].map(function (n) { return '<option value="' + n + '"' + (st.size === n ? ' selected' : '') + '>' + n + ' / page</option>'; }).join('') + '</select>' +
        '<button class="btn" data-act="clearFilters" data-id="' + id + '">Reset</button></div>');
      h.push('<div id="refchip"></div><div class="card nopad" id="tbl"></div>');
      UI.view(h.join(''));
      renderTable(id);
    });
  };

  function renderTable(id) {
    var mod = AGRO.modules[id], st = listState(id);
    var rows = filteredRows(mod, st);
    var total = rows.length;
    var pages = Math.max(1, Math.ceil(total / st.size));
    st.page = U.clamp(st.page, 1, pages);
    var slice = rows.slice((st.page - 1) * st.size, st.page * st.size);
    var cols = tableFields(mod);
    var h = [];
    var nsel = Object.keys(st.sel).length;
    var sub = U.qs('#subline');
    if (sub) sub.textContent = U.num(total) + ' of ' + U.num(S.count(id)) + ' records' + (S.changeCount(id) ? ' · ' + S.changeCount(id) + ' local change(s)' : '');
    var chip = U.qs('#refchip');
    if (chip) {
      if (st.ref) {
        var rf = mod.fields.filter(function (f) { return f.k === st.ref.k; })[0];
        var lbl = rf && rf.t === 'ref' && S.isLoaded(rf.ref) ? S.title(rf.ref, st.ref.v) : st.ref.v;
        chip.innerHTML = '<div class="chip">Filtered by ' + esc(rf ? rf.l : st.ref.k) + ': <b>' + esc(lbl) + '</b> <button class="x" data-act="clearRef" data-id="' + id + '" aria-label="Clear filter">×</button></div>';
      } else chip.innerHTML = '';
    }
    if (nsel) h.push('<div class="bulkbar"><b>' + nsel + '</b> selected <button class="btn btn-danger sm" data-act="bulkDelete" data-id="' + id + '">Delete selected</button> <button class="btn sm" data-act="clearSel" data-id="' + id + '">Clear</button></div>');
    h.push('<div class="tscroll"><table class="tbl"><thead><tr><th class="chk"><input type="checkbox" data-act="selPage" data-id="' + id + '" aria-label="Select page"' + (slice.length && slice.every(function (r) { return st.sel[r.id]; }) ? ' checked' : '') + '></th>');
    var cols2 = [{ k: 'id', l: 'ID', t: 'text' }].concat(cols);
    cols2.forEach(function (c) {
      var on = st.sort === c.k;
      h.push('<th><button class="th-sort" data-act="sort" data-id="' + id + '" data-k="' + c.k + '">' + esc(c.l) + '<span class="arr">' + (on ? (st.dir > 0 ? '▲' : '▼') : '') + '</span></button></th>');
    });
    h.push('<th class="act">Actions</th></tr></thead><tbody>');
    if (!slice.length) h.push('<tr><td colspan="' + (cols2.length + 2) + '" class="emptyrow">No records match your filters.</td></tr>');
    slice.forEach(function (r) {
      h.push('<tr' + (st.sel[r.id] ? ' class="sel"' : '') + '><td class="chk"><input type="checkbox" data-act="selRow" data-id="' + id + '" data-rid="' + esc(r.id) + '"' + (st.sel[r.id] ? ' checked' : '') + ' aria-label="Select ' + esc(r.id) + '"></td>');
      h.push('<td><a class="idlink" href="#/m/' + id + '/' + encodeURIComponent(r.id) + '">' + esc(r.id) + '</a></td>');
      cols.forEach(function (f) { h.push('<td>' + UI.cell(mod, f, r) + '</td>'); });
      h.push('<td class="act"><a class="btn sm" href="#/m/' + id + '/' + encodeURIComponent(r.id) + '">View</a> <a class="btn sm" href="#/m/' + id + '/' + encodeURIComponent(r.id) + '/edit">Edit</a> <button class="btn sm btn-danger-ghost" data-act="deleteRow" data-id="' + id + '" data-rid="' + esc(r.id) + '">Delete</button></td></tr>');
    });
    h.push('</tbody></table></div>');
    h.push('<div class="pager"><span class="muted">Page ' + st.page + ' of ' + pages + '</span><div>');
    h.push('<button class="btn sm" data-act="page" data-id="' + id + '" data-p="1"' + (st.page === 1 ? ' disabled' : '') + '>«</button>');
    h.push('<button class="btn sm" data-act="page" data-id="' + id + '" data-p="' + (st.page - 1) + '"' + (st.page === 1 ? ' disabled' : '') + '>Prev</button>');
    var a = Math.max(1, st.page - 2), b = Math.min(pages, st.page + 2);
    for (var p = a; p <= b; p++) h.push('<button class="btn sm' + (p === st.page ? ' btn-primary' : '') + '" data-act="page" data-id="' + id + '" data-p="' + p + '">' + p + '</button>');
    h.push('<button class="btn sm" data-act="page" data-id="' + id + '" data-p="' + (st.page + 1) + '"' + (st.page === pages ? ' disabled' : '') + '>Next</button>');
    h.push('<button class="btn sm" data-act="page" data-id="' + id + '" data-p="' + pages + '"' + (st.page === pages ? ' disabled' : '') + '>»</button>');
    h.push('</div></div>');
    U.qs('#tbl').innerHTML = h.join('');
  }
  UI.renderTable = renderTable;

  UI.actions.sort = function (el) {
    var st = listState(el.dataset.id), k = el.dataset.k;
    if (st.sort === k) st.dir = -st.dir; else { st.sort = k; st.dir = 1; }
    renderTable(el.dataset.id);
  };
  UI.actions.page = function (el) { var st = listState(el.dataset.id); st.page = parseInt(el.dataset.p, 10) || 1; renderTable(el.dataset.id); };
  UI.actions.clearFilters = function (el) {
    var st = listState(el.dataset.id); st.q = ''; st.f = {}; st.page = 1;
    var q = U.qs('#lq'); if (q) q.value = '';
    U.qsa('[data-filter]').forEach(function (s) { s.value = ''; });
    renderTable(el.dataset.id);
  };
  UI.actions.clearRef = function (el) {
    var st = listState(el.dataset.id); st.ref = null; st.page = 1;
    history.replaceState(null, '', '#/m/' + el.dataset.id);
    renderTable(el.dataset.id);
  };
  UI.actions.selRow = function (el) {
    var st = listState(el.dataset.id);
    if (el.checked) st.sel[el.dataset.rid] = 1; else delete st.sel[el.dataset.rid];
    renderTable(el.dataset.id);
  };
  UI.actions.selPage = function (el) {
    var id = el.dataset.id, mod = AGRO.modules[id], st = listState(id);
    var rows = filteredRows(mod, st).slice((st.page - 1) * st.size, st.page * st.size);
    rows.forEach(function (r) { if (el.checked) st.sel[r.id] = 1; else delete st.sel[r.id]; });
    renderTable(id);
  };
  UI.actions.clearSel = function (el) { listState(el.dataset.id).sel = {}; renderTable(el.dataset.id); };
  UI.actions.bulkDelete = function (el) {
    var id = el.dataset.id, st = listState(id), ids = Object.keys(st.sel);
    UI.confirm('Delete ' + ids.length + ' record(s)?', 'They will be removed from this browser\'s copy of the data. You can restore everything from Settings & Data.', 'Delete').then(function (ok) {
      if (!ok) return;
      S.removeMany(id, ids); st.sel = {};
      UI.toast(ids.length + ' record(s) deleted');
      renderTable(id);
    });
  };
  UI.actions.deleteRow = function (el) {
    var id = el.dataset.id, rid = el.dataset.rid;
    UI.confirm('Delete ' + rid + '?', 'This removes the record from this browser\'s copy of the data.', 'Delete').then(function (ok) {
      if (!ok) return;
      S.remove(id, rid); delete listState(id).sel[rid];
      UI.toast(rid + ' deleted');
      var p = U.parseHash();
      if (p.parts[0] === 'm' && p.parts[2] === rid) location.hash = '#/m/' + id; else renderTable(id);
    });
  };
  UI.actions.exportCsv = function (el) {
    var id = el.dataset.id, mod = AGRO.modules[id], st = listState(id);
    var rows = filteredRows(mod, st);
    var cols = [{ k: 'id', l: 'ID' }].concat(mod.fields.map(function (f) { return { k: f.k, l: f.l }; }));
    U.download(id + '-' + U.today() + '.csv', U.toCSV(rows, cols), 'text/csv;charset=utf-8');
    UI.toast('Exported ' + rows.length + ' rows');
  };

  /* ---------- detail view ---------- */
  UI.detailView = function (id, rid) {
    var mod = AGRO.modules[id];
    if (!mod) return UI.notFound('Unknown module "' + id + '"');
    UI.loading();
    var token = UI.token;
    return UI.preload(mod).then(function () {
      if (token !== UI.token) return;
      var rec = S.get(id, rid);
      if (!rec) return UI.notFound(mod.singular + ' "' + rid + '" was not found');
      UI.setCrumbs([{ label: 'Home', href: '#/' }, { label: mod.title, href: '#/m/' + id }, { label: rid }]);
      var h = [];
      var ttl = S.title(id, rid);
      h.push('<div class="page-head"><div><h1>' + esc(mod.icon + ' ' + ttl) + '</h1><p class="muted">' + esc(mod.singular) + ' · ' + esc(rid) + (rec.createdAt ? ' · created ' + esc(U.date(rec.createdAt)) : '') + '</p></div><div class="head-actions">' +
        '<a class="btn" href="#/m/' + id + '">← Back to list</a>' +
        '<a class="btn btn-primary" href="#/m/' + id + '/' + encodeURIComponent(rid) + '/edit">✎ Edit</a>' +
        '<button class="btn btn-danger" data-act="deleteRow" data-id="' + id + '" data-rid="' + esc(rid) + '">Delete</button></div></div>');
      h.push('<div class="card"><dl class="kv">');
      mod.fields.forEach(function (f) {
        h.push('<div><dt>' + esc(f.l) + '</dt><dd>' + UI.cell(mod, f, rec) + '</dd></div>');
      });
      h.push('</dl></div>');
      var rel = [];
      AGRO.order.forEach(function (mid) {
        AGRO.modules[mid].fields.forEach(function (f) { if (f.t === 'ref' && f.ref === id) rel.push({ mid: mid, f: f }); });
      });
      if (rel.length) {
        h.push('<div class="card"><h3>Related records</h3><div class="related" id="related">');
        rel.forEach(function (x, i) {
          h.push('<a class="rel" id="rel' + i + '" href="' + U.link('/m/' + x.mid, { ref: x.f.k + ':' + rid }) + '"><span>' + esc(AGRO.modules[x.mid].icon + ' ' + AGRO.modules[x.mid].title) + '</span><small>' + esc(x.f.l) + '</small><b>…</b></a>');
        });
        h.push('</div></div>');
      }
      UI.view(h.join(''));
      rel.forEach(function (x, i) {
        S.load(x.mid).then(function () {
          var el = U.qs('#rel' + i); if (!el) return;
          var n = S.rows(x.mid).filter(function (r) { return r[x.f.k] === rid; }).length;
          el.querySelector('b').textContent = n;
          if (!n) el.classList.add('zero');
        }).catch(function (e) { console.error(e); });
      });
    });
  };

  /* ---------- form view ---------- */
  function inputHtml(f, val) {
    var v = val === undefined || val === null ? '' : val, fid = 'f_' + f.k;
    var common = ' id="' + fid + '" data-k="' + f.k + '" class="inp"';
    switch (f.t) {
      case 'textarea': return '<textarea' + common + ' rows="3">' + esc(v) + '</textarea>';
      case 'select':
        return '<select' + common + '><option value="">— Select —</option>' + f.v.map(function (o) { return '<option value="' + esc(o) + '"' + (String(v) === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
      case 'ref':
        return '<select' + common + '><option value="">— Select —</option>' + S.rows(f.ref).map(function (r) { return '<option value="' + esc(r.id) + '"' + (String(v) === r.id ? ' selected' : '') + '>' + esc(S.label(f.ref, r.id)) + '</option>'; }).join('') + '</select>';
      case 'bool': return '<label class="switch"><input type="checkbox" id="' + fid + '" data-k="' + f.k + '"' + (v === true ? ' checked' : '') + '><span></span></label>';
      case 'number': return '<input' + common + ' type="number" step="any" value="' + esc(v) + '">';
      case 'money': return '<input' + common + ' type="number" step="1" min="0" value="' + esc(v) + '">';
      case 'date': return '<input' + common + ' type="date" value="' + esc(v) + '">';
      case 'email': return '<input' + common + ' type="text" inputmode="email" value="' + esc(v) + '" placeholder="name@example.com">';
      case 'phone': return '<input' + common + ' type="text" inputmode="numeric" maxlength="10" value="' + esc(v) + '" placeholder="10-digit mobile">';
      default: return '<input' + common + ' type="text" value="' + esc(v) + '">';
    }
  }
  UI.formView = function (id, rid) {
    var mod = AGRO.modules[id];
    if (!mod) return UI.notFound('Unknown module "' + id + '"');
    UI.loading();
    var token = UI.token;
    return UI.preload(mod).then(function () {
      if (token !== UI.token) return;
      var rec = null;
      if (rid) { rec = S.get(id, rid); if (!rec) return UI.notFound(mod.singular + ' "' + rid + '" was not found'); }
      UI.setCrumbs([{ label: 'Home', href: '#/' }, { label: mod.title, href: '#/m/' + id }, { label: rec ? 'Edit ' + rid : 'New ' + mod.singular }]);
      var h = ['<div class="page-head"><div><h1>' + esc(mod.icon + ' ' + (rec ? 'Edit ' + mod.singular : 'New ' + mod.singular)) + '</h1><p class="muted">' + (rec ? esc(rid) : 'Fields marked * are required') + '</p></div></div>'];
      h.push('<form class="card form" id="recform" novalidate data-id="' + id + '" data-rid="' + esc(rid || '') + '"><div class="grid2">');
      mod.fields.forEach(function (f) {
        var def = rec ? rec[f.k] : (f.t === 'bool' ? false : (f.k === 'status' && f.v ? f.v[0] : (f.t === 'date' && /(_on|date)$/.test(f.k) ? U.today() : '')));
        h.push('<div class="fld' + (f.t === 'textarea' ? ' wide' : '') + '"><label for="f_' + f.k + '">' + esc(f.l) + (f.req ? ' <i class="req">*</i>' : '') + '</label>' + inputHtml(f, def) + '<div class="err" id="e_' + f.k + '" role="alert"></div></div>');
      });
      h.push('</div><div class="form-actions"><a class="btn" href="' + (rec ? '#/m/' + id + '/' + encodeURIComponent(rid) : '#/m/' + id) + '">Cancel</a><button class="btn btn-primary" type="submit">' + (rec ? 'Save changes' : 'Create ' + esc(mod.singular)) + '</button></div></form>');
      UI.view(h.join(''));
      U.qs('#recform').addEventListener('submit', function (e) { e.preventDefault(); submitForm(mod, rid); });
    });
  };
  function collect(mod) {
    var rec = {};
    mod.fields.forEach(function (f) {
      var el = U.qs('#f_' + f.k);
      if (!el) return;
      if (f.t === 'bool') rec[f.k] = !!el.checked;
      else if (f.t === 'number' || f.t === 'money') rec[f.k] = el.value === '' ? '' : Number(el.value);
      else rec[f.k] = el.value.trim();
    });
    return rec;
  }
  function submitForm(mod, rid) {
    var rec = collect(mod);
    var errors = mod.validate(rec);
    U.qsa('.err').forEach(function (e) { e.textContent = ''; });
    U.qsa('.inp.invalid').forEach(function (e) { e.classList.remove('invalid'); });
    var keys = Object.keys(errors);
    if (keys.length) {
      keys.forEach(function (k) {
        var e = U.qs('#e_' + k); if (e) e.textContent = errors[k];
        var i = U.qs('#f_' + k); if (i) i.classList.add('invalid');
      });
      var first = U.qs('#f_' + keys[0]); if (first) first.focus();
      UI.toast('Please fix ' + keys.length + ' field(s)', 'err');
      return;
    }
    try {
      var saved = rid ? S.update(mod.id, rid, rec) : S.create(mod.id, rec);
      UI.toast(mod.singular + ' ' + (rid ? 'updated' : 'created'));
      location.hash = '#/m/' + mod.id + '/' + encodeURIComponent(saved.id);
    } catch (err) { UI.toast(err.message, 'err'); }
  }

  /* ---------- module analytics ---------- */
  function monthSeries(rows, dateKey, valFn, limit) {
    var m = {};
    rows.forEach(function (r) {
      var k = U.monthKey(r[dateKey]); if (!k || k.length < 7) return;
      m[k] = (m[k] || 0) + (valFn ? (Number(valFn(r)) || 0) : 1);
    });
    var keys = Object.keys(m).sort();
    if (limit) keys = keys.slice(-limit);
    return keys.map(function (k) { return { label: U.monthLabel(k), value: m[k] }; });
  }
  UI.monthSeries = monthSeries;
  UI.analyticsView = function (id) {
    var mod = AGRO.modules[id];
    if (!mod) return UI.notFound('Unknown module "' + id + '"');
    UI.loading();
    var token = UI.token;
    return UI.preload(mod).then(function () {
      if (token !== UI.token) return;
      var rows = S.rows(id);
      UI.setCrumbs([{ label: 'Home', href: '#/' }, { label: mod.title, href: '#/m/' + id }, { label: 'Analytics' }]);
      var h = ['<div class="page-head"><div><h1>' + esc(mod.icon + ' ' + mod.title + ' analytics') + '</h1><p class="muted">Computed live from ' + U.num(rows.length) + ' records</p></div><div class="head-actions"><a class="btn" href="#/m/' + id + '">← Back to list</a><a class="btn" href="#/reports">Open report builder</a></div></div>'];
      h.push('<div class="kpis">' + mod.summarize(rows).map(function (k) { return '<div class="kpi"><small>' + esc(k.label) + '</small><b>' + esc(k.value) + '</b></div>'; }).join('') + '</div>');
      var cats = mod.fields.filter(function (f) { return f.t === 'select'; }).slice(0, 3);
      h.push('<div class="grid-charts">');
      cats.forEach(function (f, i) {
        var data = U.entries(mod.groupBy[f.k](rows), 'value');
        h.push('<div class="card"><h3>By ' + esc(f.l) + '</h3>' + (i % 2 === 0 ? C.donut(data, { title: f.l }) : C.hbar(data.slice(0, 10), { title: f.l })) + '</div>');
      });
      if (mod.primaryDate) {
        var pn = mod.primaryNumber ? mod.fields.filter(function (f) { return f.k === mod.primaryNumber; })[0] : null;
        h.push('<div class="card wide"><h3>Records per month (' + esc(mod.fields.filter(function (f) { return f.k === mod.primaryDate; })[0].l) + ')</h3>' + C.line(monthSeries(rows, mod.primaryDate, null, 24), { title: 'Monthly records' }) + '</div>');
        if (pn) h.push('<div class="card wide"><h3>' + esc(pn.l) + ' per month (total)</h3>' + C.bar(monthSeries(rows, mod.primaryDate, function (r) { return r[pn.k]; }, 12), { title: pn.l, color: C.palette[1] }) + '</div>');
      }
      var num = mod.fields.filter(function (f) { return f.t === 'number' || f.t === 'money'; });
      if (num.length && cats.length) {
        var nf = num[0], cf = cats[0];
        var sums = U.sumBy(rows, function (r) { return r[cf.k]; }, function (r) { return r[nf.k]; });
        h.push('<div class="card wide"><h3>Total ' + esc(nf.l) + ' by ' + esc(cf.l) + '</h3>' + C.hbar(U.entries(sums, 'value').slice(0, 10), { title: nf.l, fmt: nf.t === 'money' ? U.inrShort : function (v) { return U.num(v, 1); } }) + '</div>');
      }
      h.push('</div>');
      UI.view(h.join(''));
    });
  };

  /* ---------- dashboard ---------- */
  UI.dashboard = function () {
    UI.setCrumbs([{ label: 'Dashboard' }]);
    UI.loading('Crunching farm numbers…');
    var token = UI.token;
    var need = ['farms', 'fields', 'crop_cycles', 'harvests', 'sales_orders', 'sensor_alerts', 'tasks', 'inventory', 'invoices', 'expenses', 'crops'];
    return S.loadMany(need).then(function () {
      if (token !== UI.token) return;
      var R = function (id) { return S.rows(id); };
      var farms = R('farms'), cyc = R('crop_cycles'), alerts = R('sensor_alerts'), tasks = R('tasks'), inv = R('inventory');
      var sumF = function (rows, k) { return rows.reduce(function (s, r) { return s + (Number(r[k]) || 0); }, 0); };
      var activeFarms = farms.filter(function (f) { return f.status === 'Active'; }).length;
      var area = sumF(farms, 'area_ha');
      var activeCycles = cyc.filter(function (c) { return c.status === 'Active'; }).length;
      var harvestT = sumF(R('harvests'), 'quantity_t');
      var rev = sumF(R('sales_orders').filter(function (o) { return o.status === 'Delivered'; }), 'total');
      var openAlerts = alerts.filter(function (a) { return a.status === 'Open'; });
      var pendingTasks = tasks.filter(function (t) { return t.status === 'To Do' || t.status === 'In Progress' || t.status === 'Blocked'; }).length;
      var lowStock = inv.filter(function (i) { return i.status === 'Low Stock' || i.status === 'Out of Stock'; }).length;
      var due = R('invoices').filter(function (i) { return i.status !== 'Paid' && i.status !== 'Draft'; }).reduce(function (s, i) { return s + Math.max(0, (Number(i.amount) || 0) - (Number(i.paid_amount) || 0)); }, 0);
      var revSeries = monthSeries(R('sales_orders').filter(function (o) { return o.status === 'Delivered'; }), 'ordered_on', function (o) { return o.total; }, 12);
      var harSeries = monthSeries(R('harvests'), 'harvested_on', function (r) { return r.quantity_t; }, 12);
      var kp = [
        ['🌾', 'Active farms', U.num(activeFarms) + ' / ' + U.num(farms.length), '#/m/farms'],
        ['📏', 'Total area', U.num(area, 1) + ' ha', '#/m/fields'],
        ['🔄', 'Active crop cycles', U.num(activeCycles), '#/m/crop_cycles'],
        ['🧺', 'Harvested', U.num(harvestT, 1) + ' t', '#/m/harvests'],
        ['💰', 'Delivered revenue', U.inrShort(rev), '#/m/sales_orders'],
        ['💳', 'Invoices outstanding', U.inrShort(due), '#/m/invoices'],
        ['🚨', 'Open sensor alerts', U.num(openAlerts.length), '#/m/sensor_alerts'],
        ['✅', 'Tasks pending', U.num(pendingTasks), '#/m/tasks'],
        ['📦', 'Low / out of stock', U.num(lowStock), '#/m/inventory']
      ];
      var h = ['<div class="page-head"><div><h1>Farm operations dashboard</h1><p class="muted">Live summary across ' + AGRO.order.length + ' modules. Data is stored in your browser.</p></div><div class="head-actions"><a class="btn btn-primary" href="#/m/tasks/new">＋ New task</a><a class="btn" href="#/m/harvests/new">＋ Record harvest</a><a class="btn" href="#/m/sales_orders/new">＋ Sales order</a></div></div>'];
      h.push('<div class="kpis">' + kp.map(function (k) { return '<a class="kpi" href="' + k[3] + '"><span class="ki">' + k[0] + '</span><small>' + esc(k[1]) + '</small><b>' + esc(k[2]) + '</b></a>'; }).join('') + '</div>');
      h.push('<div class="grid-charts">');
      h.push('<div class="card wide"><h3>Delivered revenue by month</h3>' + C.line(revSeries, { title: 'Revenue', fmt: U.inrShort, color: C.palette[0] }) + '</div>');
      h.push('<div class="card"><h3>Crop cycles by stage</h3>' + C.donut(U.entries(U.group(cyc, function (c) { return c.stage; }), 'value'), { title: 'Stages' }) + '</div>');
      h.push('<div class="card"><h3>Task status</h3>' + C.donut(U.entries(U.group(tasks, function (t) { return t.status; }), 'value'), { title: 'Tasks' }) + '</div>');
      h.push('<div class="card wide"><h3>Harvest quantity by month (t)</h3>' + C.bar(harSeries, { title: 'Harvest', color: C.palette[1] }) + '</div>');
      h.push('<div class="card"><h3>Alert severity</h3>' + C.hbar(U.entries(U.group(alerts, function (a) { return a.severity; }), 'value'), { title: 'Alert severity' }) + '</div>');
      h.push('<div class="card"><h3>Spend by category</h3>' + C.hbar(U.entries(U.sumBy(R('expenses'), function (e) { return e.category; }, function (e) { return e.amount; }), 'value').slice(0, 7), { fmt: U.inrShort, title: 'Spend' }) + '</div>');
      h.push('</div>');
      var crit = openAlerts.filter(function (a) { return a.severity === 'Critical' || a.severity === 'High'; }).sort(function (a, b) { return a.raised_on < b.raised_on ? 1 : -1; }).slice(0, 6);
      h.push('<div class="card"><div class="row-between"><h3>Latest critical / high open alerts</h3><a class="btn sm" href="' + U.link('/m/sensor_alerts', {}) + '">All alerts</a></div>');
      if (!crit.length) h.push('<p class="muted">No open critical alerts. Nice.</p>');
      else {
        h.push('<div class="tscroll"><table class="tbl"><thead><tr><th>Alert</th><th>Type</th><th>Severity</th><th>Raised</th><th></th></tr></thead><tbody>');
        crit.forEach(function (a) { h.push('<tr><td><a class="idlink" href="#/m/sensor_alerts/' + a.id + '">' + esc(a.id) + '</a></td><td>' + esc(a.type) + '</td><td>' + UI.badge(a.severity) + '</td><td>' + esc(U.date(a.raised_on)) + '</td><td class="act"><a class="btn sm" href="#/m/sensor_alerts/' + a.id + '/edit">Resolve</a></td></tr>'); });
        h.push('</tbody></table></div>');
      }
      h.push('</div>');
      h.push('<div class="card"><h3>Explore modules</h3><div class="modgrid">' + AGRO.order.map(function (id) { var m = AGRO.modules[id]; return '<a class="modtile" href="#/m/' + id + '"><span>' + m.icon + '</span><b>' + esc(m.title) + '</b><small>' + esc(m.group) + '</small></a>'; }).join('') + '</div></div>');
      UI.view(h.join(''));
    });
  };

  /* ---------- report builder ---------- */
  UI.reportState = { mod: 'sales_orders', group: '', measure: 'count', chart: 'bar' };
  UI.reportsView = function () {
    UI.setCrumbs([{ label: 'Home', href: '#/' }, { label: 'Report Builder' }]);
    var rs = UI.reportState;
    UI.loading();
    var token = UI.token;
    var mod = AGRO.modules[rs.mod];
    return UI.preload(mod).then(function () {
      if (token !== UI.token) return;
      var groupable = mod.fields.filter(function (f) { return f.t === 'select' || f.t === 'ref' || f.t === 'date' || f.t === 'bool'; });
      if (!groupable.some(function (f) { return f.k === rs.group; })) rs.group = groupable.length ? groupable[0].k : '';
      var nums = mod.fields.filter(function (f) { return f.t === 'number' || f.t === 'money'; });
      if (rs.measure !== 'count' && !nums.some(function (f) { return rs.measure.split(':')[1] === f.k; })) rs.measure = 'count';
      var h = ['<div class="page-head"><div><h1>📊 Report builder</h1><p class="muted">Pick a module, group it and measure it. Export the result as CSV.</p></div></div>'];
      h.push('<div class="card toolbar"><label class="lbl">Module<select class="inp" data-rep="mod">' + AGRO.order.map(function (id) { return '<option value="' + id + '"' + (id === rs.mod ? ' selected' : '') + '>' + esc(AGRO.modules[id].title) + '</option>'; }).join('') + '</select></label>');
      h.push('<label class="lbl">Group by<select class="inp" data-rep="group">' + groupable.map(function (f) { return '<option value="' + f.k + '"' + (f.k === rs.group ? ' selected' : '') + '>' + esc(f.l + (f.t === 'date' ? ' (by month)' : '')) + '</option>'; }).join('') + '</select></label>');
      var mopts = ['<option value="count">Count of records</option>'];
      nums.forEach(function (f) { ['sum', 'avg'].forEach(function (a) { var v = a + ':' + f.k; mopts.push('<option value="' + v + '"' + (rs.measure === v ? ' selected' : '') + '>' + (a === 'sum' ? 'Sum' : 'Average') + ' of ' + esc(f.l) + '</option>'); }); });
      h.push('<label class="lbl">Measure<select class="inp" data-rep="measure">' + mopts.join('') + '</select></label>');
      h.push('<label class="lbl">Chart<select class="inp" data-rep="chart">' + ['bar', 'hbar', 'donut', 'line'].map(function (c) { return '<option value="' + c + '"' + (rs.chart === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></label></div>');
      h.push('<div id="repout"></div>');
      UI.view(h.join(''));
      renderReport();
    });
  };
  function renderReport() {
    var rs = UI.reportState, mod = AGRO.modules[rs.mod], rows = S.rows(rs.mod);
    var gf = mod.fields.filter(function (f) { return f.k === rs.group; })[0];
    var out = U.qs('#repout'); if (!out) return;
    if (!gf) { out.innerHTML = '<div class="card center muted">This module has nothing to group by.</div>'; return; }
    var keyFn = function (r) {
      var v = r[gf.k];
      if (gf.t === 'date') return U.monthKey(v);
      if (gf.t === 'ref') return S.title(gf.ref, v);
      if (gf.t === 'bool') return v ? 'Yes' : 'No';
      return v === undefined || v === null || v === '' ? '(blank)' : String(v);
    };
    var data, nf = null, mode = rs.measure.split(':')[0];
    if (mode === 'count') data = U.group(rows, keyFn);
    else {
      nf = mod.fields.filter(function (f) { return f.k === rs.measure.split(':')[1]; })[0];
      var sums = U.sumBy(rows, keyFn, function (r) { return r[nf.k]; });
      if (mode === 'avg') { var cnt = U.group(rows, keyFn); Object.keys(sums).forEach(function (k) { sums[k] = sums[k] / (cnt[k] || 1); }); }
      data = sums;
    }
    var list = U.entries(data, gf.t === 'date' ? 'label' : 'value');
    if (gf.t === 'date') list = list.slice(-24);
    else if (gf.t === 'ref') list = list.slice(0, 15);
    var money = nf && nf.t === 'money';
    var fmt = money ? U.inrShort : function (v) { return U.num(v, mode === 'avg' ? 2 : 1); };
    var shown = gf.t === 'date' ? list.map(function (d) { return { label: U.monthLabel(d.label), value: d.value, raw: d.label }; }) : list.map(function (d) { return { label: d.label, value: d.value, raw: d.label }; });
    var ch = rs.chart === 'donut' ? C.donut(shown, { fmt: fmt }) : rs.chart === 'hbar' ? C.hbar(shown.slice(0, 15), { fmt: fmt }) : rs.chart === 'line' ? C.line(shown, { fmt: fmt }) : C.bar(shown.slice(0, 24), { fmt: fmt });
    var h = ['<div class="card"><div class="row-between"><h3>' + esc((mode === 'count' ? 'Count' : (mode === 'sum' ? 'Sum of ' : 'Average ') + nf.l) + ' by ' + gf.l) + '</h3><button class="btn sm" data-act="exportReport">⬇ Export CSV</button></div>' + ch + '</div>'];
    h.push('<div class="card nopad"><div class="tscroll"><table class="tbl"><thead><tr><th>' + esc(gf.l) + '</th><th>' + esc(mode === 'count' ? 'Count' : nf.l) + '</th></tr></thead><tbody>');
    shown.forEach(function (d) { h.push('<tr><td>' + esc(d.label) + '</td><td>' + esc(money ? U.inr(d.value) : U.num(d.value, 2)) + '</td></tr>'); });
    h.push('</tbody></table></div></div>');
    out.innerHTML = h.join('');
    UI._lastReport = { name: rs.mod + '-' + rs.group + '-' + rs.measure.replace(':', '-'), head: [gf.l, mode === 'count' ? 'Count' : nf.l], rows: shown };
  }
  UI.actions.exportReport = function () {
    var r = UI._lastReport; if (!r) return;
    var csv = [r.head.map(U.csvCell).join(',')].concat(r.rows.map(function (x) { return U.csvCell(x.label) + ',' + U.csvCell(x.value); })).join('\r\n');
    U.download(r.name + '.csv', csv, 'text/csv;charset=utf-8');
    UI.toast('Report exported');
  };

  /* ---------- global search ---------- */
  UI.searchView = function (query) {
    var q = (query.q || '').trim();
    UI.setCrumbs([{ label: 'Home', href: '#/' }, { label: 'Search' }]);
    var gq = U.qs('#gq'); if (gq && gq !== document.activeElement) gq.value = q;
    if (!q) {
      UI.view('<div class="page-head"><div><h1>🔎 Global search</h1><p class="muted">Search every record in every module at once.</p></div></div><div class="card center"><p class="muted">Type something in the search box above, e.g. <a href="' + U.link('/search', { q: 'wheat' }) + '">wheat</a>, <a href="' + U.link('/search', { q: 'Nashik' }) + '">Nashik</a> or <a href="' + U.link('/search', { q: 'Critical' }) + '">Critical</a>.</p></div>');
      return Promise.resolve();
    }
    var token = UI.token;
    UI.view('<div class="page-head"><div><h1>Search: “' + esc(q) + '”</h1><p class="muted" id="sprog">Searching…</p></div></div><div id="sres"></div>');
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    var ids = AGRO.order.slice(), done = 0, total = 0, shownMods = 0;
    function one(id) {
      return S.load(id).then(function () {
        if (token !== UI.token) return;
        var mod = AGRO.modules[id], hits = [];
        var rows = S.rows(id);
        for (var i = 0; i < rows.length; i++) {
          var h = hay(mod, rows[i]);
          if (terms.every(function (t) { return h.indexOf(t) >= 0; })) hits.push(rows[i]);
        }
        done++;
        var p = U.qs('#sprog'); if (p) p.textContent = 'Searched ' + done + ' of ' + ids.length + ' modules… ' + total + ' match(es)';
        if (!hits.length) return;
        total += hits.length; shownMods++;
        var box = U.qs('#sres'); if (!box) return;
        var cols = tableFields(mod).slice(0, 3);
        var html = '<div class="card"><div class="row-between"><h3>' + esc(mod.icon + ' ' + mod.title) + ' <small class="muted">(' + hits.length + ')</small></h3><a class="btn sm" href="#/m/' + id + '">Open module</a></div><ul class="hits">' +
          hits.slice(0, 5).map(function (r) { return '<li><a href="#/m/' + id + '/' + encodeURIComponent(r.id) + '"><b>' + esc(r.id) + '</b> ' + cols.map(function (f) { return esc(UI.plain(mod, f, r)); }).filter(Boolean).join(' · ') + '</a></li>'; }).join('') + '</ul>' +
          (hits.length > 5 ? '<p class="muted">+ ' + (hits.length - 5) + ' more in this module</p>' : '') + '</div>';
        box.insertAdjacentHTML('beforeend', html);
      });
    }
    var queue = ids.slice();
    function worker() {
      if (token !== UI.token || !queue.length) return Promise.resolve();
      return one(queue.shift()).then(worker);
    }
    return Promise.all([worker(), worker(), worker(), worker()]).then(function () {
      if (token !== UI.token) return;
      var p = U.qs('#sprog'); if (p) p.textContent = total ? total + ' match(es) in ' + shownMods + ' module(s)' : 'No matches found.';
      if (!total) { var b = U.qs('#sres'); if (b) b.innerHTML = '<div class="card center muted">Nothing matched “' + esc(q) + '”. Try a shorter term.</div>'; }
    });
  };

  /* ---------- settings ---------- */
  UI.settingsView = function () {
    UI.setCrumbs([{ label: 'Home', href: '#/' }, { label: 'Settings & Data' }]);
    var theme = document.documentElement.getAttribute('data-theme') || 'light';
    var dens = document.documentElement.getAttribute('data-density') || 'comfortable';
    var h = ['<div class="page-head"><div><h1>⚙️ Settings &amp; data</h1><p class="muted">Everything you create or edit is stored only in this browser.</p></div></div>'];
    h.push('<div class="card"><h3>Appearance</h3><div class="toolbar"><label class="lbl">Theme<select class="inp" data-setting="theme"><option value="light"' + (theme === 'light' ? ' selected' : '') + '>Light</option><option value="dark"' + (theme === 'dark' ? ' selected' : '') + '>Dark</option></select></label>' +
      '<label class="lbl">Density<select class="inp" data-setting="density"><option value="comfortable"' + (dens === 'comfortable' ? ' selected' : '') + '>Comfortable</option><option value="compact"' + (dens === 'compact' ? ' selected' : '') + '>Compact</option></select></label></div></div>');
    h.push('<div class="card"><h3>Backup &amp; restore</h3><p class="muted">Export your changes as JSON, or restore them on another browser.</p><div class="toolbar"><button class="btn" data-act="exportOverlay">⬇ Export my changes</button><label class="btn" for="overlayFile">⬆ Import changes</label><input type="file" id="overlayFile" accept=".json,application/json" hidden><button class="btn btn-danger" data-act="resetAll">Reset all data</button></div></div>');
    h.push('<div class="card nopad"><div class="tscroll"><table class="tbl"><thead><tr><th>Module</th><th>Seed records</th><th>Local changes</th><th class="act">Reset</th></tr></thead><tbody>');
    AGRO.order.forEach(function (id) {
      var m = AGRO.modules[id], n = S.changeCount(id);
      h.push('<tr><td><a href="#/m/' + id + '">' + esc(m.icon + ' ' + m.title) + '</a></td><td>' + U.num(m.baseCount) + '</td><td>' + n + '</td><td class="act"><button class="btn sm"' + (n ? '' : ' disabled') + ' data-act="resetOne" data-id="' + id + '">Reset</button></td></tr>');
    });
    h.push('</tbody></table></div></div>');
    UI.view(h.join(''));
    var f = U.qs('#overlayFile');
    if (f) f.addEventListener('change', function () {
      var file = f.files[0]; if (!file) return;
      var rd = new FileReader();
      rd.onload = function () {
        try { var n = S.importOverlay(JSON.parse(rd.result)); UI.toast('Imported changes for ' + n + ' module(s)'); UI.settingsView(); }
        catch (e) { UI.toast('That file is not a valid TerraLedger backup', 'err'); }
      };
      rd.readAsText(file);
    });
  };
  UI.actions.exportOverlay = function () {
    U.download('terraledger-backup-' + U.today() + '.json', JSON.stringify(S.exportOverlay(), null, 2), 'application/json');
    UI.toast('Backup downloaded');
  };
  UI.actions.resetAll = function () {
    UI.confirm('Reset all data?', 'All records you created, edited or deleted will be discarded and the original seed data restored.', 'Reset everything').then(function (ok) {
      if (!ok) return;
      S.resetAll(); UI.state = {}; UI.toast('All data reset'); UI.settingsView();
    });
  };
  UI.actions.resetOne = function (el) { S.reset(el.dataset.id); delete UI.state[el.dataset.id]; UI.toast('Module reset'); UI.settingsView(); };

  /* ---------- about ---------- */
  UI.aboutView = function () {
    UI.setCrumbs([{ label: 'Home', href: '#/' }, { label: 'About' }]);
    var total = AGRO.order.reduce(function (s, id) { return s + AGRO.modules[id].baseCount; }, 0);
    UI.view('<div class="page-head"><div><h1>ℹ️ About TerraLedger</h1><p class="muted">Version ' + AGRO.version + '</p></div></div>' +
      '<div class="card"><p>TerraLedger is a farm and agri-supply operations platform covering land, crops, people, supply chain, market sales, compliance, finance and livestock. It runs entirely in the browser with no server and no build step.</p>' +
      '<div class="kpis"><div class="kpi"><small>Modules</small><b>' + AGRO.order.length + '</b></div><div class="kpi"><small>Seed records</small><b>' + U.num(total) + '</b></div><div class="kpi"><small>Groups</small><b>' + AGRO.groups.length + '</b></div></div>' +
      '<h3>Tips</h3><ul><li>Press <kbd>/</kbd> to jump to global search.</li><li>Open any record to see related records in other modules.</li><li>Use the report builder for quick group-by charts.</li><li>All edits live in your browser; export a backup from Settings.</li></ul></div>');
  };

  /* ---------- delegated events ---------- */
  UI.actions.toggleSide = function () { document.body.classList.toggle('side-open'); };
  UI.actions.theme = function () {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    UI.setTheme(cur);
  };
  UI.setTheme = function (t) { document.documentElement.setAttribute('data-theme', t); U.storageSet('terraledger:theme', t); };
  UI.setDensity = function (d) { document.documentElement.setAttribute('data-density', d); U.storageSet('terraledger:density', d); };

  UI.bindEvents = function () {
    document.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!el) return;
      var fn = UI.actions[el.getAttribute('data-act')];
      if (!fn) return;
      if (el.tagName !== 'INPUT') e.preventDefault();
      if (el.tagName === 'INPUT' && el.type !== 'checkbox') return;
      fn(el, e);
    });
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t.matches && t.matches('input[type=checkbox][data-act]')) return; /* handled by click */
      if (t.id === 'lsize') { var p = U.parseHash(); var st = listState(p.parts[1]); st.size = parseInt(t.value, 10); st.page = 1; renderTable(p.parts[1]); }
      else if (t.dataset && t.dataset.filter !== undefined) { var p2 = U.parseHash(); var s2 = listState(p2.parts[1]); s2.f[t.dataset.filter] = t.value; s2.page = 1; renderTable(p2.parts[1]); }
      else if (t.dataset && t.dataset.rep) { UI.reportState[t.dataset.rep] = t.value; if (t.dataset.rep === 'mod') { UI.reportState.group = ''; UI.reportState.measure = 'count'; UI.reportsView(); } else renderReport(); }
      else if (t.dataset && t.dataset.setting === 'theme') UI.setTheme(t.value);
      else if (t.dataset && t.dataset.setting === 'density') UI.setDensity(t.value);
      else if (t.id === 'importFile') importCsv(t);
    });
    document.addEventListener('input', U.debounce(function (e) {
      if (e.target.id === 'lq') { var p = U.parseHash(); var st = listState(p.parts[1]); st.q = e.target.value.trim(); st.page = 1; renderTable(p.parts[1]); }
    }, 180));
    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      if (e.key === '/' && tag !== 'input' && tag !== 'textarea' && tag !== 'select') { e.preventDefault(); var g2 = U.qs('#gq'); if (g2) g2.focus(); }
      if (e.key === 'Escape' && UI._modalResolve) UI._modalResolve(false);
    });
  };

  function importCsv(input) {
    var id = input.dataset.id, mod = AGRO.modules[id], file = input.files[0];
    if (!file) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var rows = U.parseCSV(rd.result);
        if (rows.length < 2) throw new Error('The CSV has no data rows');
        var head = rows[0].map(function (x) { return x.trim().toLowerCase(); });
        var map = {};
        mod.fields.forEach(function (f) {
          var ix = head.indexOf(f.l.toLowerCase()); if (ix < 0) ix = head.indexOf(f.k.toLowerCase());
          if (ix >= 0) map[f.k] = ix;
        });
        if (!Object.keys(map).length) throw new Error('No matching columns. Use the exported CSV as a template.');
        var good = [], bad = 0;
        rows.slice(1).forEach(function (r) {
          var rec = {};
          mod.fields.forEach(function (f) {
            if (map[f.k] === undefined) { rec[f.k] = f.t === 'bool' ? false : ''; return; }
            var v = (r[map[f.k]] || '').trim();
            if (f.t === 'number' || f.t === 'money') rec[f.k] = v === '' ? '' : Number(v);
            else if (f.t === 'bool') rec[f.k] = /^(yes|true|1)$/i.test(v);
            else rec[f.k] = v;
          });
          if (Object.keys(mod.validate(rec)).length) bad++; else good.push(rec);
        });
        S.importRows(id, good);
        UI.toast('Imported ' + good.length + ' row(s)' + (bad ? ', skipped ' + bad + ' invalid' : ''), bad && !good.length ? 'err' : 'ok');
        input.value = '';
        renderTable(id);
      } catch (e) { UI.toast(e.message, 'err'); }
    };
    rd.readAsText(file);
  }
})(window);
