/* TerraLedger data store: lazy-loads seed data, keeps user changes as an overlay in localStorage */
(function (g) {
  'use strict';
  var AGRO = g.AGRO, U = AGRO.U;
  var S = AGRO.Store = {};
  var KEY = 'terraledger:overlay:';
  var base = {}, loading = {}, merged = {}, index = {}, overlays = {}, memFallback = {};

  function readOverlay(id) {
    if (overlays[id]) return overlays[id];
    var o = U.storageGet(KEY + id, null);
    if (!o) o = memFallback[id] || { added: [], edited: {}, deleted: {}, seq: 0 };
    o.added = o.added || []; o.edited = o.edited || {}; o.deleted = o.deleted || {}; o.seq = o.seq || 0;
    overlays[id] = o;
    return o;
  }
  function writeOverlay(id) {
    var o = overlays[id];
    if (!U.storageSet(KEY + id, o)) memFallback[id] = o;
    delete merged[id]; delete index[id];
    S.emit('change', id);
  }

  var listeners = {};
  S.on = function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); };
  S.emit = function (ev, a) { (listeners[ev] || []).forEach(function (fn) { try { fn(a); } catch (e) { console.error(e); } }); };

  S.load = function (id) {
    if (!AGRO.modules[id]) return Promise.reject(new Error('Unknown module: ' + id));
    if (base[id]) return Promise.resolve(base[id]);
    if (loading[id]) return loading[id];
    loading[id] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'data/' + id + '.data.js';
      s.onload = function () {
        base[id] = (g.AGRO_DATA && g.AGRO_DATA[id]) || [];
        resolve(base[id]);
      };
      s.onerror = function () { delete loading[id]; reject(new Error('Could not load data for "' + id + '"')); };
      document.head.appendChild(s);
    });
    return loading[id];
  };
  S.loadMany = function (ids) { return Promise.all(ids.map(S.load)); };
  S.isLoaded = function (id) { return !!base[id]; };

  function build(id) {
    var o = readOverlay(id), out = [];
    var b = base[id] || [];
    for (var i = 0; i < b.length; i++) {
      var r = b[i];
      if (o.deleted[r.id]) continue;
      out.push(o.edited[r.id] || r);
    }
    for (var j = 0; j < o.added.length; j++) {
      var a = o.added[j];
      if (o.deleted[a.id]) continue;
      out.push(o.edited[a.id] || a);
    }
    merged[id] = out;
    var idx = {};
    out.forEach(function (r) { idx[r.id] = r; });
    index[id] = idx;
    return out;
  }
  S.rows = function (id) {
    if (!base[id]) return [];
    return merged[id] || build(id);
  };
  S.get = function (id, rid) {
    if (!base[id]) return null;
    if (!merged[id]) build(id);
    return index[id][rid] || null;
  };
  S.count = function (id) { return S.rows(id).length; };
  S.title = function (id, rid) {
    var m = AGRO.modules[id], r = S.get(id, rid);
    if (!r) return rid || '—';
    var t = r[m.titleField];
    return t === undefined || t === null || t === '' ? r.id : t;
  };
  S.label = function (id, rid) {
    var m = AGRO.modules[id], r = S.get(id, rid);
    if (!r) return rid || '—';
    if (m.titleField === 'id') return r.id;
    return r[m.titleField] + ' · ' + r.id;
  };

  function nextId(id) {
    var m = AGRO.modules[id], o = readOverlay(id);
    var n;
    do {
      o.seq++;
      n = m.baseCount + o.seq;
    } while (S.get(id, m.prefix + '-' + String(n).padStart(5, '0')));
    return m.prefix + '-' + String(n).padStart(5, '0');
  }
  S.create = function (id, rec) {
    if (!base[id]) throw new Error('Module not loaded: ' + id);
    var o = readOverlay(id);
    var r = Object.assign({}, rec);
    r.id = nextId(id);
    r.createdAt = U.today();
    o.added.push(r);
    writeOverlay(id);
    return r;
  };
  S.update = function (id, rid, patch) {
    var cur = S.get(id, rid);
    if (!cur) throw new Error('Record not found: ' + rid);
    var o = readOverlay(id);
    var next = Object.assign({}, cur, patch, { id: rid });
    o.edited[rid] = next;
    writeOverlay(id);
    return next;
  };
  S.remove = function (id, rid) {
    var o = readOverlay(id);
    var ai = -1;
    for (var i = 0; i < o.added.length; i++) if (o.added[i].id === rid) { ai = i; break; }
    if (ai >= 0) { o.added.splice(ai, 1); delete o.edited[rid]; }
    else { o.deleted[rid] = 1; delete o.edited[rid]; }
    writeOverlay(id);
  };
  S.removeMany = function (id, ids) {
    var o = readOverlay(id);
    ids.forEach(function (rid) {
      var ai = -1;
      for (var i = 0; i < o.added.length; i++) if (o.added[i].id === rid) { ai = i; break; }
      if (ai >= 0) { o.added.splice(ai, 1); delete o.edited[rid]; }
      else { o.deleted[rid] = 1; delete o.edited[rid]; }
    });
    writeOverlay(id);
  };
  S.importRows = function (id, list) {
    var n = 0;
    list.forEach(function (rec) { S.create(id, rec); n++; });
    return n;
  };
  S.changeCount = function (id) {
    var o = readOverlay(id);
    return o.added.length + Object.keys(o.edited).length + Object.keys(o.deleted).length;
  };
  S.reset = function (id) {
    delete overlays[id]; delete memFallback[id]; delete merged[id]; delete index[id];
    U.storageRemove(KEY + id);
    S.emit('change', id);
  };
  S.resetAll = function () {
    AGRO.order.forEach(S.reset);
  };
  S.exportOverlay = function () {
    var out = {};
    AGRO.order.forEach(function (id) {
      var o = readOverlay(id);
      if (o.added.length || Object.keys(o.edited).length || Object.keys(o.deleted).length) out[id] = o;
    });
    return out;
  };
  S.importOverlay = function (obj) {
    var n = 0;
    Object.keys(obj || {}).forEach(function (id) {
      if (!AGRO.modules[id]) return;
      overlays[id] = { added: obj[id].added || [], edited: obj[id].edited || {}, deleted: obj[id].deleted || {}, seq: obj[id].seq || 0 };
      writeOverlay(id);
      n++;
    });
    return n;
  };
})(window);
