/* TerraLedger core: namespace + utilities */
(function (g) {
  'use strict';
  var AGRO = g.AGRO = g.AGRO || { modules: {}, order: [] };
  AGRO.groups = AGRO.groups || [];
  AGRO.registerModule = function (cfg) {
    if (!AGRO.modules[cfg.id]) AGRO.order.push(cfg.id);
    AGRO.modules[cfg.id] = cfg;
  };
  AGRO.version = '1.0.0';

  var U = AGRO.U = {};

  U.esc = function (s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  var nf0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  U.num = function (n, d) {
    n = Number(n);
    if (isNaN(n)) return '0';
    d = d || 0;
    return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: d }).format(n);
  };
  U.inr = function (n) {
    n = Number(n);
    if (isNaN(n)) return '₹0';
    return '₹' + nf0.format(Math.round(n));
  };
  U.inrShort = function (n) {
    n = Number(n);
    if (isNaN(n)) return '₹0';
    var a = Math.abs(n);
    if (a >= 1e7) return '₹' + (n / 1e7).toFixed(2) + ' Cr';
    if (a >= 1e5) return '₹' + (n / 1e5).toFixed(2) + ' L';
    if (a >= 1e3) return '₹' + (n / 1e3).toFixed(1) + ' K';
    return '₹' + Math.round(n);
  };
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  U.MONTHS = MONTHS;
  U.date = function (iso) {
    if (!iso) return '—';
    var p = String(iso).slice(0, 10).split('-');
    if (p.length !== 3) return String(iso);
    return parseInt(p[2], 10) + ' ' + MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  };
  U.monthKey = function (iso) { return String(iso || '').slice(0, 7); };
  U.monthLabel = function (key) {
    var p = String(key).split('-');
    return MONTHS[parseInt(p[1], 10) - 1] + " '" + String(p[0]).slice(2);
  };
  U.today = function () { return new Date().toISOString().slice(0, 10); };
  U.debounce = function (fn, ms) {
    var t;
    return function () {
      var a = arguments, c = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(c, a); }, ms);
    };
  };
  U.clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  U.qs = function (s, root) { return (root || document).querySelector(s); };
  U.qsa = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  U.titleCase = function (s) { return String(s).replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }); };

  U.csvCell = function (v) {
    if (v === null || v === undefined) return '';
    var s = String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  U.toCSV = function (rows, cols) {
    var out = [cols.map(function (c) { return U.csvCell(c.l); }).join(',')];
    rows.forEach(function (r) {
      out.push(cols.map(function (c) { return U.csvCell(r[c.k]); }).join(','));
    });
    return out.join('\r\n');
  };
  U.parseCSV = function (text) {
    var rows = [], row = [], cell = '', q = false, i = 0, c;
    text = String(text).replace(/^﻿/, '');
    while (i < text.length) {
      c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; } else q = false;
        } else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else cell += c;
      i++;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  };
  U.download = function (name, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  };
  U.parseHash = function () {
    var h = location.hash.replace(/^#/, '') || '/';
    var q = {}, path = h, ix = h.indexOf('?');
    if (ix >= 0) {
      path = h.slice(0, ix);
      h.slice(ix + 1).split('&').forEach(function (kv) {
        if (!kv) return;
        var p = kv.split('=');
        q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
      });
    }
    return { path: path, query: q, parts: path.split('/').filter(Boolean) };
  };
  U.link = function (path, query) {
    var s = '#' + path;
    if (query) {
      var k = Object.keys(query).filter(function (x) { return query[x] !== '' && query[x] !== undefined; });
      if (k.length) s += '?' + k.map(function (x) { return encodeURIComponent(x) + '=' + encodeURIComponent(query[x]); }).join('&');
    }
    return s;
  };
  U.group = function (rows, keyFn) {
    var out = {};
    rows.forEach(function (r) { var k = keyFn(r); out[k] = (out[k] || 0) + 1; });
    return out;
  };
  U.sumBy = function (rows, keyFn, valFn) {
    var out = {};
    rows.forEach(function (r) { var k = keyFn(r); out[k] = (out[k] || 0) + (Number(valFn(r)) || 0); });
    return out;
  };
  U.entries = function (obj, sortBy) {
    var a = Object.keys(obj).map(function (k) { return { label: k, value: obj[k] }; });
    if (sortBy === 'value') a.sort(function (x, y) { return y.value - x.value; });
    else if (sortBy === 'label') a.sort(function (x, y) { return x.label < y.label ? -1 : x.label > y.label ? 1 : 0; });
    return a;
  };
  U.storageGet = function (k, def) {
    try { var v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
  };
  U.storageSet = function (k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  };
  U.storageRemove = function (k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } };
})(window);
