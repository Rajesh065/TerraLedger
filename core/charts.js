/* TerraLedger charts: dependency-free SVG chart renderers (return HTML strings) */
(function (g) {
  'use strict';
  var AGRO = g.AGRO, U = AGRO.U;
  var C = AGRO.Charts = {};
  var PAL = ['#2f7d4f', '#e0a526', '#2a7fba', '#c4513b', '#7a5aa6', '#1d9a9a', '#a06a3b', '#6d8f2e', '#d0709a', '#5c6b73'];
  C.palette = PAL;
  var esc = U.esc;

  function niceMax(v) {
    if (v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var n = v / p;
    var m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return m * p;
  }
  function short(n) {
    var a = Math.abs(n);
    if (a >= 1e7) return (n / 1e7).toFixed(1) + 'Cr';
    if (a >= 1e5) return (n / 1e5).toFixed(1) + 'L';
    if (a >= 1e3) return (n / 1e3).toFixed(a >= 1e4 ? 0 : 1) + 'K';
    return String(Math.round(n * 10) / 10);
  }
  C.short = short;
  function empty(msg) { return '<div class="chart-empty">' + esc(msg || 'No data to chart yet') + '</div>'; }

  /* vertical bars */
  C.bar = function (data, o) {
    o = o || {};
    if (!data || !data.length) return empty();
    var W = 560, H = 240, L = 46, R = 10, T = 12, B = 44;
    var max = niceMax(Math.max.apply(null, data.map(function (d) { return d.value; })));
    var bw = (W - L - R) / data.length;
    var out = ['<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.title || 'Bar chart') + '">'];
    for (var i = 0; i <= 4; i++) {
      var y = T + (H - T - B) * (1 - i / 4);
      out.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" class="grid"/>');
      out.push('<text x="' + (L - 6) + '" y="' + (y + 4) + '" class="tick" text-anchor="end">' + short(max * i / 4) + '</text>');
    }
    data.forEach(function (d, ix) {
      var h = (H - T - B) * (d.value / max);
      var x = L + ix * bw + bw * 0.15;
      var y2 = H - B - h;
      out.push('<rect x="' + x + '" y="' + y2 + '" width="' + (bw * 0.7) + '" height="' + Math.max(h, 0) + '" rx="3" fill="' + (o.color || PAL[0]) + '"><title>' + esc(d.label) + ': ' + esc(o.fmt ? o.fmt(d.value) : U.num(d.value, 1)) + '</title></rect>');
      var lab = String(d.label);
      if (lab.length > 9) lab = lab.slice(0, 8) + '…';
      out.push('<text x="' + (x + bw * 0.35) + '" y="' + (H - B + 14) + '" class="tick" text-anchor="middle" transform="rotate(' + (data.length > 8 ? -28 : 0) + ' ' + (x + bw * 0.35) + ' ' + (H - B + 14) + ')">' + esc(lab) + '</text>');
    });
    out.push('</svg>');
    return out.join('');
  };

  /* horizontal bars (labels on the left) */
  C.hbar = function (data, o) {
    o = o || {};
    if (!data || !data.length) return empty();
    var rowH = 28, L = 100, R = 48, T = 6;
    var W = 400, H = T * 2 + rowH * data.length;
    var max = Math.max.apply(null, data.map(function (d) { return d.value; })) || 1;
    var out = ['<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.title || 'Bar chart') + '">'];
    data.forEach(function (d, i) {
      var y = T + i * rowH;
      var w = (W - L - R) * (d.value / max);
      var lab = String(d.label);
      if (lab.length > 20) lab = lab.slice(0, 19) + '…';
      out.push('<text x="' + (L - 8) + '" y="' + (y + 16) + '" class="tick" text-anchor="end">' + esc(lab) + '</text>');
      out.push('<rect x="' + L + '" y="' + (y + 4) + '" width="' + Math.max(w, 1) + '" height="16" rx="3" fill="' + PAL[i % PAL.length] + '"><title>' + esc(d.label) + ': ' + esc(o.fmt ? o.fmt(d.value) : U.num(d.value, 1)) + '</title></rect>');
      out.push('<text x="' + (L + w + 6) + '" y="' + (y + 16) + '" class="tick">' + esc(o.fmt ? o.fmt(d.value) : short(d.value)) + '</text>');
    });
    out.push('</svg>');
    return out.join('');
  };

  /* line / area chart */
  C.line = function (data, o) {
    o = o || {};
    if (!data || data.length < 2) return empty(data && data.length === 1 ? 'Need at least two points for a trend' : undefined);
    var W = 560, H = 240, L = 46, R = 14, T = 14, B = 40;
    var vals = data.map(function (d) { return d.value; });
    var max = niceMax(Math.max.apply(null, vals));
    var min = 0;
    var step = (W - L - R) / (data.length - 1);
    var pts = data.map(function (d, i) {
      return [L + i * step, T + (H - T - B) * (1 - (d.value - min) / (max - min))];
    });
    var out = ['<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.title || 'Line chart') + '">'];
    for (var i = 0; i <= 4; i++) {
      var y = T + (H - T - B) * (1 - i / 4);
      out.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" class="grid"/>');
      out.push('<text x="' + (L - 6) + '" y="' + (y + 4) + '" class="tick" text-anchor="end">' + short(max * i / 4) + '</text>');
    }
    var path = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    out.push('<path d="' + path + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (H - B) + ' L' + pts[0][0].toFixed(1) + ' ' + (H - B) + ' Z" fill="' + (o.color || PAL[2]) + '" opacity="0.12"/>');
    out.push('<path d="' + path + '" fill="none" stroke="' + (o.color || PAL[2]) + '" stroke-width="2.4" stroke-linejoin="round"/>');
    var every = Math.ceil(data.length / 8);
    data.forEach(function (d, i) {
      out.push('<circle cx="' + pts[i][0].toFixed(1) + '" cy="' + pts[i][1].toFixed(1) + '" r="3.2" fill="' + (o.color || PAL[2]) + '"><title>' + esc(d.label) + ': ' + esc(o.fmt ? o.fmt(d.value) : U.num(d.value, 1)) + '</title></circle>');
      if (i % every === 0) out.push('<text x="' + pts[i][0].toFixed(1) + '" y="' + (H - B + 16) + '" class="tick" text-anchor="middle">' + esc(d.label) + '</text>');
    });
    out.push('</svg>');
    return out.join('');
  };

  /* donut with legend */
  C.donut = function (data, o) {
    o = o || {};
    data = (data || []).filter(function (d) { return d.value > 0; });
    if (!data.length) return empty();
    var total = data.reduce(function (s, d) { return s + d.value; }, 0);
    var R = 70, r = 44, cx = 90, cy = 90;
    var a0 = -Math.PI / 2;
    var out = ['<div class="donut-wrap"><svg class="chart donut" viewBox="0 0 180 180" role="img" aria-label="' + esc(o.title || 'Donut chart') + '">'];
    data.forEach(function (d, i) {
      var frac = d.value / total;
      var a1 = a0 + frac * Math.PI * 2;
      if (frac > 0.9999) {
        out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + ((R + r) / 2) + '" fill="none" stroke="' + PAL[i % PAL.length] + '" stroke-width="' + (R - r) + '"><title>' + esc(d.label) + ': ' + d.value + '</title></circle>');
      } else {
        var large = frac > 0.5 ? 1 : 0;
        var x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0);
        var x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
        var x2 = cx + r * Math.cos(a1), y2 = cy + r * Math.sin(a1);
        var x3 = cx + r * Math.cos(a0), y3 = cy + r * Math.sin(a0);
        out.push('<path d="M' + x0.toFixed(2) + ' ' + y0.toFixed(2) + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' L' + x2.toFixed(2) + ' ' + y2.toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + large + ' 0 ' + x3.toFixed(2) + ' ' + y3.toFixed(2) + ' Z" fill="' + PAL[i % PAL.length] + '"><title>' + esc(d.label) + ': ' + d.value + ' (' + (frac * 100).toFixed(1) + '%)</title></path>');
      }
      a0 = a1;
    });
    out.push('<text x="' + cx + '" y="' + (cy + 2) + '" text-anchor="middle" class="donut-total">' + esc(o.fmt ? o.fmt(total) : short(total)) + '</text>');
    out.push('<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" class="tick">total</text>');
    out.push('</svg><ul class="legend">');
    data.slice(0, 8).forEach(function (d, i) {
      out.push('<li><span class="dot" style="background:' + PAL[i % PAL.length] + '"></span>' + esc(d.label) + '<b>' + (d.value / total * 100).toFixed(0) + '%</b></li>');
    });
    out.push('</ul></div>');
    return out.join('');
  };

  /* sparkline for KPI cards */
  C.spark = function (vals) {
    if (!vals || vals.length < 2) return '';
    var W = 100, H = 28, max = Math.max.apply(null, vals), min = Math.min.apply(null, vals);
    var rng = (max - min) || 1;
    var pts = vals.map(function (v, i) { return (i * W / (vals.length - 1)).toFixed(1) + ',' + (H - 3 - (v - min) / rng * (H - 6)).toFixed(1); });
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><polyline points="' + pts.join(' ') + '" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  };
})(window);
