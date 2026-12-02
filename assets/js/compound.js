/* Compound interest explorer (resources/finance/compound-interest).
   Reads yearly returns from #cg-data and draws one line per portfolio in a
   hand-written SVG chart with a hover crosshair, plus a results table. */
(function () {
  'use strict';
  var root = document.getElementById('cg');
  var dataEl = document.getElementById('cg-data');
  if (!root || !dataEl) return;
  var D = JSON.parse(dataEl.textContent);
  var FIRST = D.first, LAST = D.last;
  var SVGNS = 'http://www.w3.org/2000/svg';

  var ASSETS = ['sp', 'ndx', 'brk', 'bond', 'bill'];
  var ASSET_NAME = { sp: 'S&P 500', ndx: 'Nasdaq-100', brk: 'Berkshire', bond: '10-yr Treasuries', bill: 'cash' };
  var START_OF = {};
  ASSETS.forEach(function (k) {
    for (var i = 0; i < D[k].length; i++) if (D[k][i] !== null) { START_OF[k] = FIRST + i; break; }
  });

  var PORTS = [
    { id: 'sp', name: 'S&P 500 (SPY)', w: { sp: 1 } },
    { id: 'ndx', name: 'Nasdaq-100 (QQQ)', w: { ndx: 1 } },
    { id: 'b90', name: 'Buffett 90/10', w: { sp: 0.9, bill: 0.1 } },
    { id: 's60', name: '60/40', w: { sp: 0.6, bond: 0.4 } },
    { id: 'bond', name: '10-year Treasuries', w: { bond: 1 } },
    { id: 'cash', name: 'Cash (T-bills)', w: { bill: 1 } },
    { id: 'brk', name: 'Berkshire Hathaway', w: { brk: 1 } },
    { id: 'mix', name: 'Your mix', w: {} }
  ];
  var BYID = {};
  PORTS.forEach(function (p) { BYID[p.id] = p; });

  var st = {
    start: 1986, end: LAST, amount: 10000, add: 0, real: false, log: false,
    on: { sp: true, ndx: true, b90: true, s60: true, bond: true, cash: true, brk: true, mix: false },
    mix: { sp: 40, ndx: 30, brk: 0, bond: 20, bill: 10 },
    hl: null
  };

  var $ = function (id) { return document.getElementById(id); };
  var elAmount = $('cg-amount'), elAdd = $('cg-add'), elStart = $('cg-start'), elEnd = $('cg-end');
  var elReal = $('cg-real'), elLog = $('cg-log'), elLegend = $('cg-legend'), elChart = $('cg-chart');
  var elTip = $('cg-tip'), elRows = $('cg-rows'), elCap = $('cg-cap'), elNote = $('cg-note');
  var elMixSum = $('cg-mixsum'), elMixDesc = $('cg-mixdesc');

  /* ---------- formatting ---------- */
  function trim(x) {
    if (x >= 100) return String(Math.round(x));
    if (x >= 10) return x.toFixed(1).replace(/\.0$/, '');
    return x.toFixed(2).replace(/0$/, '').replace(/\.0$/, '');
  }
  function money(v) {
    var a = Math.abs(v), s = v < 0 ? '-' : '';
    if (a >= 1e12) return s + '$' + trim(a / 1e12) + 'T';
    if (a >= 1e9) return s + '$' + trim(a / 1e9) + 'B';
    if (a >= 1e6) return s + '$' + trim(a / 1e6) + 'M';
    if (a >= 1e3) return s + '$' + trim(a / 1e3) + 'k';
    return s + '$' + Math.round(a);
  }
  function moneyFull(v) { return '$' + Math.round(v).toLocaleString('en-US'); }
  function pct(x, d) { return (x * 100).toFixed(d === undefined ? 1 : d) + '%'; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  /* ---------- model ---------- */
  function weights(p) {
    if (p.id !== 'mix') return p.w;
    var tot = 0, w = {};
    ASSETS.forEach(function (k) { tot += st.mix[k]; });
    if (tot <= 0) return null;
    ASSETS.forEach(function (k) { if (st.mix[k] > 0) w[k] = st.mix[k] / tot; });
    return w;
  }
  function describe(w) {
    if (!w) return 'set at least one weight';
    var parts = [];
    ASSETS.forEach(function (k) { if (w[k] > 0) parts.push(Math.round(w[k] * 100) + '% ' + ASSET_NAME[k]); });
    return parts.join(', ');
  }
  function firstYear(w) {
    var y = FIRST;
    for (var k in w) if (w[k] > 0) y = Math.max(y, START_OF[k]);
    return y;
  }
  function ret(k, y) { return D[k][y - FIRST]; }

  function run(p) {
    var w = weights(p);
    if (!w) return { ok: false, why: 'Set at least one weight above zero.' };
    var fy = firstYear(w);
    if (st.start < fy) return { ok: false, why: 'Data start in ' + fy + '.' , fy: fy };
    var v = st.amount, price = 1, idx = 1, peak = 1, mdd = 0, worst = Infinity, worstY = 0, losing = 0;
    var vals = [v];
    for (var y = st.start; y <= st.end; y++) {
      var r = 0;
      for (var k in w) r += w[k] * ret(k, y);
      var inf = ret('cpi', y);
      price *= 1 + inf;
      var rr = st.real ? (1 + r) / (1 + inf) - 1 : r;
      v = v * (1 + r) + st.add;
      idx *= 1 + rr;
      if (idx > peak) peak = idx;
      mdd = Math.min(mdd, idx / peak - 1);
      if (rr < worst) { worst = rr; worstY = y; }
      if (rr < 0) losing++;
      vals.push(st.real ? v / price : v);
    }
    var n = st.end - st.start + 1;
    var cagr = Math.pow(idx, 1 / n) - 1;
    return { ok: true, w: w, vals: vals, end: vals[vals.length - 1], cagr: cagr, growth: idx,
      worst: worst, worstY: worstY, mdd: mdd, losing: losing, n: n };
  }
  function runCpi() {
    var k = st.amount, price = 1, vals = [k];
    for (var y = st.start; y <= st.end; y++) {
      price *= 1 + ret('cpi', y);
      k = k * (1 + ret('cpi', y)) + st.add;
      vals.push(st.real ? k / price : k);
    }
    return vals;
  }

  /* ---------- controls ---------- */
  function fillYears() {
    var a = '', b = '';
    for (var y = FIRST; y <= LAST; y++) {
      a += '<option value="' + y + '">' + y + '</option>';
      b += '<option value="' + y + '">' + y + '</option>';
    }
    elStart.innerHTML = a; elEnd.innerHTML = b;
  }
  function syncControls() {
    elStart.value = String(st.start); elEnd.value = String(st.end);
    elReal.checked = st.real; elLog.checked = st.log;
    root.querySelectorAll('.cg-periods button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(+b.getAttribute('data-start') === st.start && st.end === LAST));
    });
  }
  function readNum(el, dflt) {
    var v = parseFloat(el.value);
    return isFinite(v) && v >= 0 ? Math.min(v, 1e12) : dflt;
  }

  function buildLegend(results) {
    elLegend.innerHTML = '';
    PORTS.forEach(function (p) {
      var r = results[p.id];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cg-key';
      b.style.setProperty('--c', 'var(--cg-' + p.id + ')');
      var desc = p.id === 'mix' ? describe(weights(p)) : describe(p.w);
      b.innerHTML = '<span class="sw"></span><span><b>' + esc(p.name) + '</b><small>' +
        esc(r.ok ? desc : r.why) + '</small></span>';
      if (!r.ok) {
        b.setAttribute('aria-disabled', 'true');
        b.setAttribute('aria-pressed', 'false');
        b.title = r.why + ' Choose a later first year to show this line.';
      } else {
        b.setAttribute('aria-pressed', String(!!st.on[p.id]));
        b.addEventListener('click', function () { st.on[p.id] = !st.on[p.id]; render(); });
        b.addEventListener('mouseenter', function () { if (st.on[p.id]) { st.hl = p.id; highlight(); } });
        b.addEventListener('mouseleave', function () { st.hl = null; highlight(); });
      }
      elLegend.appendChild(b);
    });
  }

  /* ---------- chart ---------- */
  var chart = null; // geometry of the last drawn chart, for hover

  function niceStep(range, count) {
    var raw = range / count, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), f = raw / p;
    return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
  }
  function el(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function drawChart(results) {
    var cpi = runCpi();
    var series = [];
    PORTS.forEach(function (p) {
      var r = results[p.id];
      if (r.ok && st.on[p.id]) series.push({ id: p.id, name: p.name, vals: r.vals, color: 'var(--cg-' + p.id + ')' });
    });
    var all = series.concat([{ id: 'cpi', name: st.real ? 'Money put in' : 'Keeping up with prices', vals: cpi, color: 'var(--cg-cpi)' }]);

    var W = Math.max(300, elChart.clientWidth || 700);
    var narrow = W < 640;
    var H = narrow ? 320 : 440;
    var m = { t: 12, r: narrow ? 10 : 178, b: 28, l: narrow ? 48 : 58 };
    var pw = W - m.l - m.r, ph = H - m.t - m.b;
    var n = st.end - st.start + 1; // number of yearly steps; points 0..n

    var lo = Infinity, hi = -Infinity;
    all.forEach(function (s) { s.vals.forEach(function (v) { if (v > hi) hi = v; if (v > 0 && v < lo) lo = v; }); });
    if (!isFinite(hi) || hi <= 0) { hi = 1; lo = 0.5; }
    var y, yTicks = [];
    if (st.log) {
      var lmin = Math.log(lo * 0.9) / Math.LN10, lmax = Math.log(hi * 1.1) / Math.LN10;
      if (lmax - lmin < 0.5) { lmin -= 0.25; lmax += 0.25; }
      y = function (v) { return m.t + ph - (Math.log(Math.max(v, 1e-9)) / Math.LN10 - lmin) / (lmax - lmin) * ph; };
      var mults = (lmax - lmin) > 5 ? [1] : (lmax - lmin) > 2.5 ? [1, 3] : [1, 2, 5];
      for (var e = Math.floor(lmin); e <= Math.ceil(lmax); e++) {
        mults.forEach(function (mu) { var v = mu * Math.pow(10, e), lv = Math.log(v) / Math.LN10; if (lv >= lmin && lv <= lmax) yTicks.push(v); });
      }
    } else {
      var step = niceStep(hi, narrow ? 4 : 6), top = Math.ceil(hi / step) * step;
      y = function (v) { return m.t + ph - v / top * ph; };
      for (var t = 0; t <= top + step / 2; t += step) yTicks.push(t);
    }
    var x = function (i) { return m.l + (n ? i / n : 0) * pw; };

    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img' });
    var best = series.slice().sort(function (a, b) { return b.vals[n] - a.vals[n]; })[0];
    svg.setAttribute('aria-label', 'Growth of ' + money(st.amount) + ' from ' + st.start + ' through ' + st.end +
      (best ? '; highest ending value: ' + best.name + ', ' + money(best.vals[n]) : '') + '. Exact values are in the table below.');

    var g = el('g', { class: 'grid' }, svg);
    var ax = el('g', { class: 'axis' }, svg);
    yTicks.forEach(function (v) {
      var yy = y(v);
      el('line', { x1: m.l, x2: m.l + pw, y1: yy, y2: yy }, g);
      var tx = el('text', { x: m.l - 6, y: yy + 3.5, 'text-anchor': 'end' }, ax);
      tx.textContent = money(v);
    });
    el('line', { x1: m.l, x2: m.l + pw, y1: m.t + ph, y2: m.t + ph }, ax);

    // x ticks: year-end positions, first point is Jan 1 of the first year
    var span = n, steps = [1, 2, 5, 10, 20], xs = 1;
    for (var si = 0; si < steps.length; si++) { xs = steps[si]; if (span / xs <= (narrow ? 5 : 9)) break; }
    for (var yr = st.start - 1; yr <= st.end; yr++) {
      if (yr % xs !== 0) continue;
      var i = yr - (st.start - 1), xx = x(i);
      el('line', { x1: xx, x2: xx, y1: m.t + ph, y2: m.t + ph + 4 }, ax);
      var lab = el('text', { x: xx, y: m.t + ph + 17, 'text-anchor': 'middle' }, ax);
      lab.textContent = yr;
    }

    var gs = el('g', { class: 'series' }, svg);
    all.forEach(function (s) {
      var d = '';
      s.vals.forEach(function (v, i) { d += (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(Math.max(v, st.log ? 1e-9 : 0)).toFixed(1); });
      var path = el('path', { d: d, stroke: s.color, 'data-id': s.id }, gs);
      if (s.id === 'cpi') path.setAttribute('class', 'cpi');
    });

    // direct labels at the right edge, with leader lines when nudged
    if (!narrow) {
      var labs = all.map(function (s) { var yy = y(s.vals[n]); return { s: s, y0: yy, y: yy }; })
        .sort(function (a, b) { return a.y0 - b.y0; });
      var gap = 15, minY = m.t + 4, maxY = m.t + ph;
      for (var li = 0; li < labs.length; li++) {
        labs[li].y = Math.max(labs[li].y0, li ? labs[li - 1].y + gap : minY);
      }
      var over = labs.length ? labs[labs.length - 1].y - maxY : 0;
      if (over > 0) {
        labs[labs.length - 1].y -= over;
        for (var lj = labs.length - 2; lj >= 0; lj--) labs[lj].y = Math.min(labs[lj].y, labs[lj + 1].y - gap);
      }
      var gl = el('g', { class: 'lab' }, svg);
      labs.forEach(function (L) {
        var x0 = m.l + pw;
        el('line', { x1: x0 + 3, y1: L.y0, x2: x0 + 14, y2: L.y }, gl);
        var t = el('text', { x: x0 + 18, y: L.y + 4 }, gl);
        var nm = L.s.id === 'cpi' ? (st.real ? 'Put in' : 'Prices') : L.s.name;
        var a = document.createElementNS(SVGNS, 'tspan'); a.textContent = nm + ' ';
        var b = document.createElementNS(SVGNS, 'tspan'); b.setAttribute('class', 'v'); b.textContent = money(L.s.vals[n]);
        t.appendChild(a); t.appendChild(b);
      });
    }

    var hov = el('g', { class: 'hover', visibility: 'hidden' }, svg);
    var vline = el('line', { y1: m.t, y2: m.t + ph }, hov);
    var dots = all.map(function (s) { return el('circle', { r: 4, fill: s.color }, hov); });
    var hit = el('rect', { x: m.l, y: m.t, width: pw, height: ph, fill: 'transparent' }, svg);

    elChart.innerHTML = '';
    elChart.appendChild(svg);
    chart = { svg: svg, x: x, y: y, n: n, m: m, pw: pw, all: all, hov: hov, vline: vline, dots: dots, W: W };

    function show(ev) {
      var rect = svg.getBoundingClientRect();
      var scale = W / rect.width;
      var px = (ev.clientX - rect.left) * scale;
      var i = Math.round((px - m.l) / pw * n);
      i = Math.max(0, Math.min(n, i));
      var xx = x(i);
      hov.setAttribute('visibility', 'visible');
      vline.setAttribute('x1', xx); vline.setAttribute('x2', xx);
      all.forEach(function (s, k) { dots[k].setAttribute('cx', xx); dots[k].setAttribute('cy', y(Math.max(s.vals[i], 1e-9))); });
      var rows = all.slice().sort(function (a, b) { return b.vals[i] - a.vals[i]; }).map(function (s) {
        var nm = s.id === 'cpi' ? (st.real ? 'Money put in' : 'Keeping up with prices') : s.name;
        return '<div><i' + (s.id === 'cpi' ? ' class="cpi"' : '') + ' style="--c:' + s.color + '"></i><span>' + esc(nm) +
          '</span><span>' + money(s.vals[i]) + '</span></div>';
      }).join('');
      elTip.innerHTML = '<h4>' + (i === 0 ? 'Start, January ' + st.start : 'End of ' + (st.start - 1 + i)) +
        (st.real ? ' <small>(' + st.start + ' dollars)</small>' : '') + '</h4>' + rows;
      elTip.hidden = false;
      var tipW = elTip.offsetWidth, cssX = xx / scale;
      var left = cssX + 14;
      if (left + tipW > rect.width) left = cssX - tipW - 14;
      elTip.style.left = Math.max(0, left) + 'px';
    }
    function hide() { hov.setAttribute('visibility', 'hidden'); elTip.hidden = true; }
    hit.addEventListener('pointermove', show);
    hit.addEventListener('pointerdown', show);
    hit.addEventListener('pointerleave', hide);
    highlight();
  }

  function highlight() {
    if (!chart) return;
    var svg = chart.svg;
    if (st.hl) {
      svg.classList.add('dim');
      svg.querySelectorAll('.series path').forEach(function (p) { p.classList.toggle('hl', p.getAttribute('data-id') === st.hl); });
    } else {
      svg.classList.remove('dim');
      svg.querySelectorAll('.series path').forEach(function (p) { p.classList.remove('hl'); });
    }
  }

  /* ---------- table ---------- */
  function drawTable(results) {
    var putIn = st.amount + st.add * (st.end - st.start + 1);
    var rows = PORTS.filter(function (p) { return results[p.id].ok; })
      .sort(function (a, b) { return results[b.id].end - results[a.id].end; });
    elRows.innerHTML = rows.map(function (p) {
      var r = results[p.id];
      var dbl = r.cagr > 0 ? (Math.log(2) / Math.log(1 + r.cagr)).toFixed(1) + ' yrs' : 'never';
      return '<tr class="' + (st.on[p.id] ? '' : 'off') + '" style="--c:var(--cg-' + p.id + ')">' +
        '<td><b title="' + esc(describe(r.w)) + '">' + esc(p.name) + '</b></td>' +
        '<td>' + moneyFull(r.end) + '</td>' +
        '<td>' + (r.growth >= 100 ? Math.round(r.growth).toLocaleString('en-US') : r.growth.toFixed(1)) + '×</td>' +
        '<td>' + pct(r.cagr, 2) + '</td>' +
        '<td>' + dbl + '</td>' +
        '<td>' + pct(r.worst) + ' <small>' + r.worstY + '</small></td>' +
        '<td>' + (r.mdd < 0 ? pct(r.mdd) : '0%') + '</td>' +
        '<td>' + r.losing + ' of ' + r.n + '</td></tr>';
    }).join('');
    var missing = PORTS.filter(function (p) { return !results[p.id].ok && p.id !== 'mix'; }).map(function (p) { return p.name; });
    elNote.innerHTML = (st.real
      ? 'All values are after inflation, in ' + st.start + ' dollars. '
      : 'Money put in: ' + moneyFull(putIn) + ' (' + moneyFull(st.amount) + ' at the start' +
        (st.add ? ' plus ' + moneyFull(st.add) + ' at the end of each of ' + (st.end - st.start + 1) + ' years' : '') + '). ') +
      'Growth, yearly return, worst year and largest drop describe the portfolio itself and ignore the additions; the largest drop is measured on year-end values, so drops within a year were deeper.' +
      (missing.length ? ' Not shown for this period (no data yet): ' + esc(missing.join(', ')) + '.' : '');
  }

  /* ---------- render ---------- */
  function render() {
    st.amount = readNum(elAmount, 10000);
    st.add = readNum(elAdd, 0);
    if (st.end < st.start) st.end = st.start;
    syncControls();
    var results = {};
    PORTS.forEach(function (p) { results[p.id] = run(p); });
    var mw = weights(BYID.mix);
    elMixDesc.textContent = '(' + describe(mw) + ')';
    var tot = ASSETS.reduce(function (s, k) { return s + st.mix[k]; }, 0);
    elMixSum.textContent = tot === 100 ? 'Total 100%.' : 'Total ' + tot + '%; the weights are scaled to add up to 100%.';
    buildLegend(results);
    elCap.innerHTML = 'Growth of ' + moneyFull(st.amount) + (st.add ? ' plus ' + moneyFull(st.add) + ' a year' : '') +
      ', ' + st.start + '–' + st.end + ' <small>' + (st.real ? 'after inflation, in ' + st.start + ' dollars' : 'before inflation') +
      (st.log ? ', log scale' : '') + '</small>';
    drawChart(results);
    drawTable(results);
    lastResults = results;
  }
  var lastResults = null;

  /* ---------- CSV ---------- */
  function csv() {
    if (!lastResults) return;
    var ps = PORTS.filter(function (p) { return lastResults[p.id].ok; });
    var cpi = runCpi();
    var lines = [['date'].concat(ps.map(function (p) { return p.name; }), [st.real ? 'Money put in' : 'Keeping up with prices']).join(',')];
    for (var i = 0; i <= st.end - st.start + 1; i++) {
      var row = [i === 0 ? 'start ' + st.start : 'end ' + (st.start - 1 + i)];
      ps.forEach(function (p) { row.push(lastResults[p.id].vals[i].toFixed(2)); });
      row.push(cpi[i].toFixed(2));
      lines.push(row.join(','));
    }
    var blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'compound-growth-' + st.start + '-' + st.end + (st.real ? '-real' : '') + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* ---------- wiring ---------- */
  fillYears();
  syncControls();
  elAmount.addEventListener('input', render);
  elAdd.addEventListener('input', render);
  elStart.addEventListener('change', function () { st.start = +elStart.value; if (st.end < st.start) st.end = st.start; render(); });
  elEnd.addEventListener('change', function () { st.end = +elEnd.value; if (st.start > st.end) st.start = st.end; render(); });
  elReal.addEventListener('change', function () { st.real = elReal.checked; render(); });
  elLog.addEventListener('change', function () { st.log = elLog.checked; render(); });
  root.querySelectorAll('.cg-periods button').forEach(function (b) {
    b.addEventListener('click', function () { st.start = +b.getAttribute('data-start'); st.end = LAST; render(); });
  });
  root.querySelectorAll('[data-mix]').forEach(function (inp) {
    inp.addEventListener('input', function () {
      st.mix[inp.getAttribute('data-mix')] = +inp.value;
      inp.nextElementSibling.textContent = inp.value + '%';
      st.on.mix = true;
      render();
    });
  });
  $('cg-csv').addEventListener('click', csv);
  var btnB = $('cg-buffett');
  if (btnB) btnB.addEventListener('click', function () {
    st.start = 1965; st.end = LAST; st.log = true; st.real = false;
    st.on = { sp: true, ndx: false, b90: true, s60: false, bond: false, cash: true, brk: true, mix: false };
    render();
    root.querySelector('.cg-panel').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });

  var lastW = 0;
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      var w = elChart.clientWidth;
      if (Math.abs(w - lastW) > 4 && lastResults) { lastW = w; drawChart(lastResults); }
    }).observe(elChart);
  }
  render();
})();
