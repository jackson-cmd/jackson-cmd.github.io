/* Interactive charts for blog posts.
   Each chart is a <div class="bc" data-chart="growth|strip" data-src="...json">.
   growth: log-scale growth of $10,000 for two series, with a start-date toggle.
   strip:  one dot per event by group, with the group mean and 95% interval. */
(function () {
  'use strict';
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function money(v) {
    if (v < 0) return '−' + money(-v);
    if (v < 10 && Math.abs(v - Math.round(v)) < 1e-9) return '$' + Math.round(v);
    if (v >= 1e6) return '$' + (v / 1e6).toFixed(v >= 1e7 ? 1 : 2) + 'M';
    if (v >= 1e4) return '$' + Math.round(v / 1e3) + 'k';
    if (v >= 1e3) return '$' + (v / 1e3).toFixed(1) + 'k';
    if (v >= 10) return '$' + Math.round(v);
    return '$' + v.toFixed(2);
  }
  function axisMoney(v) {
    if (v >= 1e6) return '$' + v / 1e6 + 'M';
    if (v >= 1e3) return '$' + v / 1e3 + 'k';
    return '$' + v;
  }
  function pct(v, d) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d == null ? 2 : d) + '%'; }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(s, withDay) {
    var p = s.split('-');
    return (withDay ? MONTHS[+p[1] - 1] + ' ' + (+p[2]) + ', ' : MONTHS[+p[1] - 1] + ' ') + p[0];
  }
  function onResize(fn) {
    var t, w = 0;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(function () { if (window.innerWidth !== w) { w = window.innerWidth; fn(); } }, 150);
    });
  }
  function tooltip(box) {
    var tip = h('div', 'bc-tip', box);
    tip.setAttribute('role', 'status');
    tip.hidden = true;
    return {
      show: function (html, x, y) {
        tip.innerHTML = html; tip.hidden = false;
        var bw = box.clientWidth, tw = tip.offsetWidth, th = tip.offsetHeight;
        var left = x + 14; if (left + tw > bw - 4) left = x - tw - 14; if (left < 4) left = 4;
        var top = y - th - 10; if (top < 4) top = y + 14;
        tip.style.left = left + 'px'; tip.style.top = top + 'px';
      },
      hide: function () { tip.hidden = true; }
    };
  }

  /* ---------------- growth chart ---------------- */
  function growth(root, data) {
    var series = [
      { key: 'ndx', name: root.dataset.nameA || 'Nasdaq-100', cls: 'bc-s1' },
      { key: 'l3', name: root.dataset.nameB || '3x Nasdaq-100', cls: 'bc-s2' }
    ];
    var times = data.dates.map(function (s) { return Date.parse(s + 'T00:00:00Z'); });
    var topIdx = data.dates.indexOf(data.top);
    var view = 0; // 0 = from the first date, 1 = from the top

    if (root.dataset.title) h('div', 'bc-title', root, root.dataset.title);
    var controls = h('div', 'bc-controls', root);
    var seg = h('div', 'bc-seg', controls);
    seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'When the $10,000 goes in');
    var labels = [root.dataset.viewA || 'Invest in ' + fmtDate(data.dates[0]), root.dataset.viewB || 'Invest at the ' + fmtDate(data.top) + ' top'];
    var btns = labels.map(function (t, i) {
      var b = h('button', '', seg, t); b.type = 'button';
      b.setAttribute('aria-pressed', i === view ? 'true' : 'false');
      b.addEventListener('click', function () { view = i; btns.forEach(function (x, j) { x.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); draw(); });
      return b;
    });
    var legend = h('div', 'bc-legend', controls);
    series.forEach(function (s) { var it = h('span', 'bc-key ' + s.cls, legend); h('i', '', it); it.appendChild(document.createTextNode(s.name)); });

    var box = h('div', 'bc-box', root);
    var tip = tooltip(box);
    var details = h('details', 'bc-table', root);
    h('summary', '', details, 'Show the numbers');
    var tableWrap = h('div', '', details);

    function rows() {
      var i0 = view === 0 ? 0 : topIdx, out = [];
      for (var i = i0; i < data.dates.length; i++) {
        var o = { d: data.dates[i], t: times[i] };
        series.forEach(function (s) { o[s.key] = 10000 * data[s.key][i] / data[s.key][i0]; });
        out.push(o);
      }
      return out;
    }

    function draw() {
      var R = rows();
      var svgOld = box.querySelector('svg'); if (svgOld) svgOld.remove();
      var W = Math.max(300, box.clientWidth || 680), narrow = W < 520;
      var H = narrow ? 300 : 380, m = { l: 56, r: narrow ? 74 : 112, t: 14, b: 30 };
      var iw = W - m.l - m.r, ih = H - m.t - m.b;
      var t0 = R[0].t, t1 = R[R.length - 1].t;
      var lo = Infinity, hi = -Infinity;
      R.forEach(function (o) { series.forEach(function (s) { var v = Math.max(o[s.key], 0.5); if (v < lo) lo = v; if (v > hi) hi = v; }); });
      var e0 = Math.floor(Math.log10(lo)), e1 = Math.ceil(Math.log10(hi));
      var x = function (t) { return m.l + (t - t0) / (t1 - t0) * iw; };
      var y = function (v) { return m.t + (e1 - Math.log10(Math.max(v, 0.5))) / (e1 - e0) * ih; };
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img' });
      var last = R[R.length - 1];
      svg.setAttribute('aria-label', 'Growth of $10,000 on a log scale from ' + fmtDate(R[0].d) + ' to ' + fmtDate(last.d) + ': ' +
        series.map(function (s) { return s.name + ' ends at ' + money(last[s.key]); }).join(', ') + '.');
      var g = el('g', { class: 'bc-grid' }, svg), ax = el('g', { class: 'bc-axis' }, svg);
      for (var e = e0; e <= e1; e++) {
        var yy = y(Math.pow(10, e));
        el('line', { x1: m.l, x2: m.l + iw, y1: yy, y2: yy }, g);
        el('text', { x: m.l - 8, y: yy + 4, 'text-anchor': 'end' }, ax).textContent = axisMoney(Math.pow(10, e));
      }
      var y0 = new Date(t0).getUTCFullYear(), y1 = new Date(t1).getUTCFullYear();
      var step = (y1 - y0) > 30 ? (narrow ? 10 : 5) : (narrow ? 5 : 2);
      for (var yr = Math.ceil(y0 / step) * step; yr <= y1; yr += step) {
        var tx = x(Date.UTC(yr, 0, 1)); if (tx < m.l + 4) continue;
        el('line', { x1: tx, x2: tx, y1: m.t + ih, y2: m.t + ih + 4 }, ax);
        el('text', { x: tx, y: m.t + ih + 18, 'text-anchor': 'middle' }, ax).textContent = yr;
      }
      el('line', { x1: m.l, x2: m.l + iw, y1: m.t + ih, y2: m.t + ih, class: 'bc-base' }, ax);
      // starting $10,000 reference line
      var ref = y(10000);
      el('line', { x1: m.l, x2: m.l + iw, y1: ref, y2: ref, class: 'bc-ref' }, svg);
      // series
      var gs = el('g', { class: 'bc-series' }, svg);
      series.forEach(function (s) {
        var dpath = R.map(function (o, i) { return (i ? 'L' : 'M') + x(o.t).toFixed(1) + ',' + y(o[s.key]).toFixed(1); }).join('');
        el('path', { d: dpath, class: s.cls }, gs);
      });
      // annotate the lowest point of the second series
      var minI = 0; R.forEach(function (o, i) { if (o.l3 < R[minI].l3) minI = i; });
      var mo = R[minI], peakBefore = 0, peakI = 0;
      for (var i = 0; i <= minI; i++) if (R[i].l3 > peakBefore) { peakBefore = R[i].l3; peakI = i; }
      var ddown = (mo.l3 / peakBefore - 1) * 100;
      if (ddown < -50) {
        var gx = x(mo.t), gy = y(mo.l3);
        el('circle', { cx: gx, cy: gy, r: 4.5, class: 'bc-dot bc-s2' }, svg);
        var at = el('text', { x: gx + 8, y: gy + 4, class: 'bc-note' }, svg);
        at.textContent = fmtDate(mo.d) + ': ' + (view === 0 ? pct(ddown, 2) + ' from peak' : money(mo.l3) + ' left');
        if (gx + 8 + at.getComputedTextLength() > m.l + iw) { at.setAttribute('x', gx - 8); at.setAttribute('text-anchor', 'end'); }
        if (peakI > 0) {
          var po = R[peakI], px2 = x(po.t), py2 = y(po.l3);
          el('circle', { cx: px2, cy: py2, r: 4.5, class: 'bc-dot bc-s2' }, svg);
          el('text', { x: px2 + 8, y: py2 + 4, class: 'bc-note' }, svg).textContent = fmtDate(po.d) + ': ' + money(po.l3);
        }
      }
      // end labels with collision avoidance
      var ends = series.map(function (s) { return { s: s, v: last[s.key], y: y(last[s.key]) }; }).sort(function (a, b) { return a.y - b.y; });
      if (ends[1].y - ends[0].y < 30) { var mid = (ends[0].y + ends[1].y) / 2; ends[0].y = mid - 15; ends[1].y = mid + 15; }
      ends.forEach(function (o) {
        var t = el('text', { x: m.l + iw + 8, y: o.y - 2, class: 'bc-end' }, svg);
        t.textContent = narrow ? money(o.v) : o.s.name.replace('Nasdaq-100', 'Nasdaq');
        if (!narrow) { el('text', { x: m.l + iw + 8, y: o.y + 12, class: 'bc-end bc-end-v' }, svg).textContent = money(o.v); }
      });
      // hover layer
      var hov = el('g', { class: 'bc-hover' }, svg); hov.style.display = 'none';
      var vl = el('line', { y1: m.t, y2: m.t + ih }, hov);
      var dots = series.map(function (s) { return el('circle', { r: 4.5, class: 'bc-dot ' + s.cls }, hov); });
      var hit = el('rect', { x: m.l, y: m.t, width: iw, height: ih, class: 'bc-hit' }, svg);
      function move(ev) {
        var rect = svg.getBoundingClientRect(), px = (ev.clientX - rect.left) * W / rect.width;
        var t = t0 + (px - m.l) / iw * (t1 - t0), lo2 = 0, hi2 = R.length - 1;
        while (hi2 - lo2 > 1) { var md = (lo2 + hi2) >> 1; if (R[md].t < t) lo2 = md; else hi2 = md; }
        var k = Math.abs(R[lo2].t - t) < Math.abs(R[hi2].t - t) ? lo2 : hi2, o = R[k], cx = x(o.t);
        hov.style.display = ''; vl.setAttribute('x1', cx); vl.setAttribute('x2', cx);
        series.forEach(function (s, j) { dots[j].setAttribute('cx', cx); dots[j].setAttribute('cy', y(o[s.key])); });
        var exact = ['2000-03-27', '2002-10-09', '2009-03-09'].indexOf(o.d) >= 0;
        tip.show('<b>' + fmtDate(o.d, exact) + '</b>' + series.map(function (s) {
          return '<span class="bc-row ' + s.cls + '"><i></i>' + s.name + '<em>' + money(o[s.key]) + '</em></span>';
        }).join(''), cx * rect.width / W, y(Math.max(o.ndx, o.l3)) * rect.height / H);
      }
      hit.addEventListener('pointermove', move);
      hit.addEventListener('pointerdown', move);
      hit.addEventListener('pointerleave', function () { hov.style.display = 'none'; tip.hide(); });
      box.appendChild(svg);
      // table: one row per year end plus the last date
      var html = '<table><thead><tr><th>Date</th>' + series.map(function (s) { return '<th class="num">' + s.name + '</th>'; }).join('') + '</tr></thead><tbody>';
      R.forEach(function (o, i) {
        if (i === 0 || i === R.length - 1 || o.d.slice(5, 7) === '12' && (i + 1 >= R.length || R[i + 1].d.slice(0, 4) !== o.d.slice(0, 4))) {
          html += '<tr><td>' + fmtDate(o.d, i === 0 || i === R.length - 1) + '</td>' + series.map(function (s) { return '<td class="num">' + money(o[s.key]) + '</td>'; }).join('') + '</tr>';
        }
      });
      tableWrap.innerHTML = html + '</tbody></table>';
    }
    draw();
    onResize(draw);
  }

  /* ---------------- strip chart ---------------- */
  function strip(root, data) {
    if (root.dataset.title) h('div', 'bc-title', root, root.dataset.title);
    var box = h('div', 'bc-box', root);
    var tip = tooltip(box);
    var details = h('details', 'bc-table', root);
    h('summary', '', details, 'Show the numbers');
    var unit = root.dataset.unit || 'open-to-close return', noun = root.dataset.noun || 'days';
    var tb = '<table><thead><tr><th>Group</th><th class="num">' + noun.charAt(0).toUpperCase() + noun.slice(1) + '</th><th class="num">Mean</th><th class="num">95% interval</th><th class="num">Positive</th></tr></thead><tbody>';
    data.groups.forEach(function (gr) { tb += '<tr><td>' + gr.name + '</td><td class="num">' + gr.n + '</td><td class="num">' + pct(gr.mean, 3) + '</td><td class="num">' + pct(gr.lo) + ' to ' + pct(gr.hi) + '</td><td class="num">' + gr.up + ' of ' + gr.n + '</td></tr>'; });
    h('div', '', details).innerHTML = tb + '</tbody></table>';
    function jitter(s) { var a = 0; for (var i = 0; i < s.length; i++) a = (a * 31 + s.charCodeAt(i)) % 9973; return a / 9973 - 0.5; }

    function draw() {
      var svgOld = box.querySelector('svg'); if (svgOld) svgOld.remove();
      var W = Math.max(300, box.clientWidth || 680), narrow = W < 520;
      var H = narrow ? 350 : 380, m = { l: 44, r: 8, t: 14, b: narrow ? 58 : 46 };
      var iw = W - m.l - m.r, ih = H - m.t - m.b, G = data.groups, bw = iw / G.length;
      var vals = data.days.map(function (d) { return d.r; });
      var vmin = Math.min.apply(null, vals), vmax = Math.max.apply(null, vals);
      var nts = niceTicks(vmin, vmax, narrow ? 5 : 7), lo = Math.min(vmin, nts.ticks[0]), hi = Math.max(vmax, nts.ticks[nts.ticks.length - 1]);
      if (lo < nts.ticks[0]) { nts.ticks.unshift(+(nts.ticks[0] - nts.step).toFixed(10)); lo = nts.ticks[0]; }
      if (hi > nts.ticks[nts.ticks.length - 1]) { nts.ticks.push(+(nts.ticks[nts.ticks.length - 1] + nts.step).toFixed(10)); hi = nts.ticks[nts.ticks.length - 1]; }
      var y = function (v) { return m.t + (hi - v) / (hi - lo) * ih; };
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img' });
      svg.setAttribute('aria-label', (root.dataset.title || unit) + '. ' +
        G.map(function (gr) { return gr.name + ': mean ' + pct(gr.mean, 3) + ' over ' + gr.n + ' ' + noun; }).join('; ') + '.');
      var g = el('g', { class: 'bc-grid' }, svg), ax = el('g', { class: 'bc-axis' }, svg);
      nts.ticks.forEach(function (v) {
        el('line', { x1: m.l, x2: m.l + iw, y1: y(v), y2: y(v), class: v === 0 ? 'bc-zero' : '' }, g);
        el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, ax).textContent = pct(v, nts.step < 1 ? 1 : 0);
      });
      var gd = el('g', { class: 'bc-dots' }, svg), gm = el('g', { class: 'bc-means' }, svg);
      G.forEach(function (gr, gi) {
        var cx = m.l + bw * (gi + 0.5), spread = Math.min(bw * 0.32, 46);
        var days = gi === 0 ? data.days : data.days.filter(function (d) { return d.c === gr.name; });
        days.forEach(function (d) {
          var c = el('circle', { cx: cx + jitter(d.d + gi) * 2 * spread, cy: y(d.r), r: 4, class: 'bc-pt' }, gd);
          c.dataset.tip = '<b>' + fmtDate(d.d, true) + '</b><span class="bc-row">' + d.c + '<em>' + pct(d.r) + '</em></span>';
        });
        var mx0 = cx - spread - 6, mx1 = cx + spread + 6;
        el('line', { x1: cx, x2: cx, y1: y(gr.hi), y2: y(gr.lo), class: 'bc-ci' }, gm);
        [gr.hi, gr.lo].forEach(function (v) { el('line', { x1: cx - 6, x2: cx + 6, y1: y(v), y2: y(v), class: 'bc-ci' }, gm); });
        el('line', { x1: mx0, x2: mx1, y1: y(gr.mean), y2: y(gr.mean), class: 'bc-mean' }, gm);
        var mh = el('rect', { x: mx0, y: y(gr.mean) - 7, width: mx1 - mx0, height: 14, class: 'bc-hitm' }, gm);
        mh.dataset.tip = '<b>' + gr.name + '</b><span class="bc-row">Mean of ' + gr.n + ' days<em>' + pct(gr.mean, 3) + '</em></span><span class="bc-row">95% interval<em>' + pct(gr.lo) + ' to ' + pct(gr.hi) + '</em></span>';
        var lab = el('text', { x: cx, y: m.t + ih + 18, 'text-anchor': 'middle', class: 'bc-glab' }, ax);
        lab.textContent = narrow && gi === 0 ? 'All' : gr.name.replace('All press conferences', 'All press confs');
        var meanTxt = 'mean ' + pct(gr.mean, Math.abs(gr.mean) < 0.05 ? 3 : 2);
        if (narrow) {
          el('text', { x: cx, y: m.t + ih + 33, 'text-anchor': 'middle', class: 'bc-gsub' }, ax).textContent = gr.n + ' ' + noun;
          el('text', { x: cx, y: m.t + ih + 47, 'text-anchor': 'middle', class: 'bc-gsub' }, ax).textContent = 'avg ' + meanTxt.slice(5);
        } else {
          el('text', { x: cx, y: m.t + ih + 34, 'text-anchor': 'middle', class: 'bc-gsub' }, ax).textContent = gr.n + ' ' + noun + ', ' + meanTxt;
        }
      });
      svg.addEventListener('pointerover', function (ev) {
        var t = ev.target; if (!t.dataset || !t.dataset.tip) return;
        var rect = svg.getBoundingClientRect(), bb = t.getBBox();
        if (t.classList.contains('bc-pt')) t.classList.add('is-on');
        tip.show(t.dataset.tip, (bb.x + bb.width / 2) * rect.width / W, bb.y * rect.height / H);
      });
      svg.addEventListener('pointerout', function (ev) { if (ev.target.classList) ev.target.classList.remove('is-on'); tip.hide(); });
      box.appendChild(svg);
    }
    draw();
    onResize(draw);
  }

  /* ---------------- shared formatting for line and bars ---------------- */
  function fmtVal(v, f, d) {
    if (v == null || isNaN(v)) return '–';
    if (f === 'money') return money(v);
    if (f === 'pct') return pct(v, d == null ? 1 : d);
    if (f === 'pp') { var s = Math.abs(v).toFixed(d == null ? 1 : d); return (v > 0 ? '+' : v < 0 ? '−' : '') + s + (+s === 1 ? ' pt' : ' pts'); }
    if (f === 'x') return v.toFixed(d == null ? 2 : d) + '×';
    if (f === 'share') return v.toFixed(d == null ? 1 : d) + '%';
    return (v < 0 ? '−' : '') + Math.abs(v).toFixed(d == null ? 2 : d);
  }
  function niceTicks(lo, hi, n) {
    var span = hi - lo || 1, step = Math.pow(10, Math.floor(Math.log10(span / n))), err = span / n / step;
    step *= err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1;
    var out = [], t = Math.ceil(lo / step) * step;
    for (; t <= hi + 1e-9; t += step) out.push(+t.toFixed(10));
    return { ticks: out, step: step };
  }
  function cls(s, i) { return 'bc-c' + (s.c != null ? s.c : i + 1); }
  function legendFor(root, series) {
    if (series.length < 2) return;
    var lg = h('div', 'bc-legend', root);
    series.forEach(function (s, i) { var it = h('span', 'bc-key ' + cls(s, i), lg); h('i', '', it); it.appendChild(document.createTextNode(s.name)); });
  }
  function tableFor(root, head, rows) {
    var details = h('details', 'bc-table', root);
    h('summary', '', details, 'Show the numbers');
    h('div', '', details).innerHTML = '<table><thead><tr>' + head.map(function (x, i) { return '<th' + (i ? ' class="num"' : '') + '>' + x + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (x, i) { return '<td' + (i ? ' class="num"' : '') + '>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }

  /* ---------------- line: several series over dates or numbers ---------------- */
  function line(root, data) {
    if (root.dataset.title) h('div', 'bc-title', root, root.dataset.title);
    var S = data.series, isDate = data.xType !== 'num';
    var xs = data.x.map(function (v) { return isDate ? Date.parse(v + 'T00:00:00Z') : +v; });
    legendFor(root, S);
    var box = h('div', 'bc-box', root), tip = tooltip(box);
    var f = data.yfmt || 'num';
    function xlab(i) { return isDate ? fmtDate(data.x[i], data.dayLabels) : (data.xfmt === 'pct' ? pct(xs[i], 0) : data.xtip ? data.xtip.replace('{x}', String(data.x[i])) : String(data.x[i])); }
    // optional: data.xlog (log-scaled numeric x, ticks at the data points); series lo/hi arrays (shaded range)
    var xl = !isDate && !!data.xlog, L = xl ? Math.log : function (v) { return v; };
    function draw() {
      var old = box.querySelector('svg'); if (old) old.remove();
      var W = Math.max(300, box.clientWidth || 680), narrow = W < 520;
      var H = narrow ? 300 : 360, m = { l: 58, r: S.length <= 4 && !narrow ? 120 : 14, t: 14, b: 34 };
      var iw = W - m.l - m.r, ih = H - m.t - m.b;
      var x0 = xs[0], x1 = xs[xs.length - 1], lo = Infinity, hi = -Infinity;
      S.forEach(function (s) { s.values.concat(s.lo || [], s.hi || []).forEach(function (v) { if (v == null) return; if (v < lo) lo = v; if (v > hi) hi = v; }); });
      if (data.ref) { lo = Math.min(lo, data.ref.value); hi = Math.max(hi, data.ref.value); }
      if (data.yMin != null) lo = Math.min(lo, data.yMin);
      if (data.yMax != null) hi = Math.max(hi, data.yMax);
      var log = !!data.log, yt;
      if (log) { var e0 = Math.floor(Math.log10(lo)), e1 = Math.ceil(Math.log10(hi)); yt = []; for (var e = e0; e <= e1; e++) yt.push(Math.pow(10, e)); lo = yt[0]; hi = yt[yt.length - 1]; }
      else { var pad = (hi - lo) * 0.06; var nt = niceTicks(lo - pad, hi + pad, narrow ? 4 : 6); yt = nt.ticks; lo = Math.min(lo - pad, yt[0]); hi = Math.max(hi + pad, yt[yt.length - 1]); }
      var x = function (v) { return m.l + (L(v) - L(x0)) / (L(x1) - L(x0)) * iw; };
      var y = log ? function (v) { return m.t + (Math.log10(hi) - Math.log10(Math.max(v, lo))) / (Math.log10(hi) - Math.log10(lo)) * ih; }
                  : function (v) { return m.t + (hi - v) / (hi - lo) * ih; };
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img' });
      svg.setAttribute('aria-label', (root.dataset.title || 'Chart') + '. ' + S.map(function (s) { return s.name + ' ends at ' + fmtVal(s.values[s.values.length - 1], f); }).join(', ') + '.');
      var g = el('g', { class: 'bc-grid' }, svg), ax = el('g', { class: 'bc-axis' }, svg);
      (data.bands || []).forEach(function (b) {
        var bx0 = x(isDate ? Date.parse(b.from + 'T00:00:00Z') : b.from), bx1 = x(isDate ? Date.parse(b.to + 'T00:00:00Z') : b.to);
        el('rect', { x: Math.max(m.l, bx0), y: m.t, width: Math.max(1, Math.min(m.l + iw, bx1) - Math.max(m.l, bx0)), height: ih, class: 'bc-band' }, g);
      });
      yt.forEach(function (v) {
        el('line', { x1: m.l, x2: m.l + iw, y1: y(v), y2: y(v), class: (!log && v === 0) ? 'bc-zero' : '' }, g);
        el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, ax).textContent = log && f === 'money' ? axisMoney(v) : fmtVal(v, f, (nt && nt.step < 1 && f !== 'money') ? 1 : 0);
      });
      if (isDate) {
        var ya = new Date(x0).getUTCFullYear(), yb = new Date(x1).getUTCFullYear(), span = yb - ya;
        var step = span > 60 ? (narrow ? 20 : 10) : span > 30 ? (narrow ? 10 : 5) : span > 12 ? (narrow ? 5 : 2) : 1;
        for (var yr = Math.ceil(ya / step) * step; yr <= yb; yr += step) {
          var tx = x(Date.UTC(yr, 0, 1)); if (tx < m.l + 4) continue;
          el('text', { x: tx, y: m.t + ih + 18, 'text-anchor': 'middle' }, ax).textContent = yr;
        }
      } else if (xl) {
        xs.forEach(function (v, k) { if (narrow && k % 2 && k !== xs.length - 1) return; el('text', { x: x(v), y: m.t + ih + 18, 'text-anchor': 'middle' }, ax).textContent = data.x[k]; });
      } else {
        niceTicks(x0, x1, narrow ? 4 : 8).ticks.forEach(function (v) { el('text', { x: x(v), y: m.t + ih + 18, 'text-anchor': 'middle' }, ax).textContent = data.xfmt === 'pct' ? pct(v, 0) : v; });
      }
      if (data.xlabel) el('text', { x: m.l + iw, y: m.t + ih + 32, 'text-anchor': 'end', class: 'bc-xlab' }, ax).textContent = data.xlabel;
      el('line', { x1: m.l, x2: m.l + iw, y1: m.t + ih, y2: m.t + ih, class: 'bc-base' }, ax);
      if (data.ref) {
        el('line', { x1: m.l, x2: m.l + iw, y1: y(data.ref.value), y2: y(data.ref.value), class: 'bc-ref' }, svg);
        if (data.ref.label) el('text', { x: m.l + 4, y: y(data.ref.value) + (data.ref.below ? 14 : -5), class: 'bc-note' }, svg).textContent = data.ref.label;
      }
      var gs = el('g', { class: 'bc-series' }, svg);
      S.forEach(function (s, i) {
        if (!s.lo || !s.hi) return;
        var up = [], dn = [];
        xs.forEach(function (xv, k) { if (s.lo[k] == null || s.hi[k] == null) return; up.push(x(xv).toFixed(1) + ',' + y(s.hi[k]).toFixed(1)); dn.unshift(x(xv).toFixed(1) + ',' + y(s.lo[k]).toFixed(1)); });
        if (up.length) el('path', { d: 'M' + up.join('L') + 'L' + dn.join('L') + 'Z', class: 'bc-area', style: 'fill: var(--' + cls(s, i) + ')' }, gs);
      });
      S.forEach(function (s, i) {
        var d = '', pen = false;
        s.values.forEach(function (v, k) { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(xs[k]).toFixed(1) + ',' + y(v).toFixed(1); pen = true; });
        var p = el('path', { d: d, class: cls(s, i) }, gs); if (s.dash) p.setAttribute('stroke-dasharray', '5 4');
      });
      (data.marks || []).forEach(function (mk) {
        var k = data.x.indexOf(mk.x); if (k < 0) return;
        var s = S[mk.series || 0], mx = x(xs[k]), my = y(s.values[k]);
        el('circle', { cx: mx, cy: my, r: 4.5, class: 'bc-dot ' + cls(s, mk.series || 0) }, svg);
        var t = el('text', { x: mx + 8, y: my + 4, class: 'bc-note' }, svg); t.textContent = mk.label;
        if (mx + 8 + t.getComputedTextLength() > m.l + iw) { t.setAttribute('x', mx - 8); t.setAttribute('text-anchor', 'end'); }
      });
      if (m.r > 20) {
        var ends = S.map(function (s, i) { var k = s.values.length - 1; while (k > 0 && s.values[k] == null) k--; return { s: s, i: i, v: s.values[k], y: y(s.values[k]) }; }).sort(function (a, b) { return a.y - b.y; });
        for (var j = 1; j < ends.length; j++) if (ends[j].y - ends[j - 1].y < 28) ends[j].y = ends[j - 1].y + 28;
        ends.forEach(function (o) {
          el('text', { x: m.l + iw + 8, y: o.y - 2, class: 'bc-end' }, svg).textContent = o.s.short || o.s.name;
          el('text', { x: m.l + iw + 8, y: o.y + 12, class: 'bc-end bc-end-v' }, svg).textContent = fmtVal(o.v, f);
        });
      }
      var hov = el('g', { class: 'bc-hover' }, svg); hov.style.display = 'none';
      var vl = el('line', { y1: m.t, y2: m.t + ih }, hov);
      var dots = S.map(function (s, i) { return el('circle', { r: 4.5, class: 'bc-dot ' + cls(s, i) }, hov); });
      var hit = el('rect', { x: m.l, y: m.t, width: iw, height: ih, class: 'bc-hit' }, svg);
      function move(ev) {
        var rect = svg.getBoundingClientRect(), px = (ev.clientX - rect.left) * W / rect.width;
        var lt = L(x0) + (px - m.l) / iw * (L(x1) - L(x0)), t = xl ? Math.exp(lt) : lt, a = 0, b = xs.length - 1;
        while (b - a > 1) { var md = (a + b) >> 1; if (xs[md] < t) a = md; else b = md; }
        var k = Math.abs(xs[a] - t) < Math.abs(xs[b] - t) ? a : b, cx = x(xs[k]), top = Infinity;
        hov.style.display = ''; vl.setAttribute('x1', cx); vl.setAttribute('x2', cx);
        S.forEach(function (s, i) { var v = s.values[k]; dots[i].style.display = v == null ? 'none' : ''; if (v != null) { dots[i].setAttribute('cx', cx); dots[i].setAttribute('cy', y(v)); top = Math.min(top, y(v)); } });
        tip.show('<b>' + xlab(k) + '</b>' + S.map(function (s, i) { return '<span class="bc-row ' + cls(s, i) + '"><i></i>' + s.name + '<em>' + fmtVal(s.values[k], f) + '</em></span>'; }).join(''),
          cx * rect.width / W, (isFinite(top) ? top : m.t) * rect.height / H);
      }
      hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move);
      hit.addEventListener('pointerleave', function () { hov.style.display = 'none'; tip.hide(); });
      box.appendChild(svg);
    }
    var rows = [];
    data.x.forEach(function (d, i) {
      var keep = !isDate || data.x.length <= 60 || i === 0 || i === data.x.length - 1 || (d.slice(5, 7) === '12' && (i + 1 >= data.x.length || data.x[i + 1].slice(0, 4) !== d.slice(0, 4)));
      if (keep) rows.push([xlab(i)].concat(S.map(function (s) { return fmtVal(s.values[i], f); })));
    });
    tableFor(root, [isDate ? 'Date' : (data.xlabel || '')].concat(S.map(function (s) { return s.name; })), rows);
    draw(); onResize(draw);
  }

  /* ---------------- bars: categories, one or more series, optional intervals ---------------- */
  function bars(root, data) {
    if (root.dataset.title) h('div', 'bc-title', root, root.dataset.title);
    var S = data.series, C = data.categories, f = data.yfmt || 'pct', horiz = data.orient === 'h';
    legendFor(root, S);
    var box = h('div', 'bc-box', root), tip = tooltip(box);
    function draw() {
      var old = box.querySelector('svg'); if (old) old.remove();
      var W = Math.max(300, box.clientWidth || 680), narrow = W < 520;
      horiz = data.orient === 'h' || (narrow && (W - 60) / C.length < 72);
      var lo = 0, hi = 0;
      S.forEach(function (s) { s.values.forEach(function (v, k) { var a = s.lo ? s.lo[k] : v, b = s.hi ? s.hi[k] : v; lo = Math.min(lo, v, a); hi = Math.max(hi, v, b); }); });
      if (data.ref) { lo = Math.min(lo, data.ref.value); hi = Math.max(hi, data.ref.value); }
      var pad = (hi - lo) * 0.08, nt = niceTicks(lo - (lo < 0 ? pad : 0), hi + pad, narrow ? 4 : 6);
      lo = Math.min(lo < 0 ? lo - pad : 0, nt.ticks[0]); hi = Math.max(hi + pad, nt.ticks[nt.ticks.length - 1]);
      var dec = nt.step < 1 ? (nt.step < 0.1 ? 2 : 1) : 0;
      var svg, m, iw, ih, H;
      if (horiz) {
        var stack = narrow, labH = stack ? 16 : 0, rowH = (S.length > 1 ? 30 : 24) + labH, labW = stack ? 8 : Math.min(260, Math.max(120, W * 0.32));
        m = { l: labW, r: 16, t: 8, b: 30 }; ih = C.length * rowH; H = ih + m.t + m.b; iw = W - m.l - m.r;
        var xv = function (v) { return m.l + (v - lo) / (hi - lo) * iw; };
        svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img' });
        var g = el('g', { class: 'bc-grid' }, svg), ax = el('g', { class: 'bc-axis' }, svg);
        nt.ticks.forEach(function (v) {
          el('line', { x1: xv(v), x2: xv(v), y1: m.t, y2: m.t + ih, class: v === 0 ? 'bc-zero' : '' }, g);
          el('text', { x: xv(v), y: m.t + ih + 18, 'text-anchor': 'middle' }, ax).textContent = fmtVal(v, f, dec);
        });
        if (data.ref) { el('line', { x1: xv(data.ref.value), x2: xv(data.ref.value), y1: m.t, y2: m.t + ih, class: 'bc-ref' }, svg); }
        C.forEach(function (c, k) {
          var y0 = m.t + k * rowH, bh = (rowH - labH - 8) / S.length;
          var lab = stack ? el('text', { x: m.l, y: y0 + 12, 'text-anchor': 'start', class: 'bc-clab' }, ax) : el('text', { x: m.l - 8, y: y0 + rowH / 2 + 4, 'text-anchor': 'end', class: 'bc-clab' }, ax); lab.textContent = data.sub ? c + ' (' + data.sub[k] + ')' : c;
          S.forEach(function (s, i) {
            var v = s.values[k]; if (v == null) return;
            var a = xv(Math.min(0, v)), b = xv(Math.max(0, v)), yy = y0 + labH + 4 + i * bh;
            var r = el('rect', { x: a, y: yy, width: Math.max(1, b - a), height: Math.max(2, bh - 2), class: 'bc-bar ' + cls(s, i), rx: 2 }, svg);
            r.dataset.tip = '<b>' + c + '</b><span class="bc-row ' + cls(s, i) + '"><i></i>' + s.name + '<em>' + fmtVal(v, f, 2) + '</em></span>' + (s.n ? '<span class="bc-row">Events<em>' + s.n[k] + '</em></span>' : '');
          });
        });
      } else {
        H = narrow ? 300 : 340; m = { l: 52, r: 10, t: 22, b: data.sub ? 52 : 38 }; iw = W - m.l - m.r; ih = H - m.t - m.b;
        var yv = function (v) { return m.t + (hi - v) / (hi - lo) * ih; };
        svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img' });
        var g2 = el('g', { class: 'bc-grid' }, svg), ax2 = el('g', { class: 'bc-axis' }, svg);
        nt.ticks.forEach(function (v) {
          el('line', { x1: m.l, x2: m.l + iw, y1: yv(v), y2: yv(v), class: v === 0 ? 'bc-zero' : '' }, g2);
          el('text', { x: m.l - 8, y: yv(v) + 4, 'text-anchor': 'end' }, ax2).textContent = fmtVal(v, f, dec);
        });
        if (data.ref) {
          el('line', { x1: m.l, x2: m.l + iw, y1: yv(data.ref.value), y2: yv(data.ref.value), class: 'bc-ref' }, svg);
          if (data.ref.label) el('text', { x: m.l + iw, y: yv(data.ref.value) - 5, 'text-anchor': 'end', class: 'bc-note' }, svg).textContent = data.ref.label;
        }
        var bw = iw / C.length, inner = Math.min(bw * 0.7, 26 * S.length + 6), sw = inner / S.length;
        C.forEach(function (c, k) {
          var cx = m.l + bw * (k + 0.5);
          var lab = el('text', { x: cx, y: m.t + ih + 16, 'text-anchor': 'middle', class: 'bc-clab' }, ax2); lab.textContent = c;
          if (data.sub) el('text', { x: cx, y: m.t + ih + 31, 'text-anchor': 'middle', class: 'bc-gsub' }, ax2).textContent = data.sub[k];
          S.forEach(function (s, i) {
            var v = s.values[k]; if (v == null) return;
            var bx = cx - inner / 2 + i * sw + 1, a = yv(Math.max(0, v)), b = yv(Math.min(0, v));
            var r = el('rect', { x: bx, y: a, width: Math.max(2, sw - 2), height: Math.max(1, b - a), class: 'bc-bar ' + cls(s, i), rx: 2 }, svg);
            r.dataset.tip = '<b>' + c + '</b><span class="bc-row ' + cls(s, i) + '"><i></i>' + s.name + '<em>' + fmtVal(v, f, 2) + '</em></span>' +
              (s.lo ? '<span class="bc-row">95% interval<em>' + fmtVal(s.lo[k], f, 2) + ' to ' + fmtVal(s.hi[k], f, 2) + '</em></span>' : '') +
              (s.n ? '<span class="bc-row">Events<em>' + s.n[k] + '</em></span>' : '');
            if (s.lo) {
              var ex = bx + (sw - 2) / 2;
              el('line', { x1: ex, x2: ex, y1: yv(s.hi[k]), y2: yv(s.lo[k]), class: 'bc-err' }, svg);
              [s.hi[k], s.lo[k]].forEach(function (u) { el('line', { x1: ex - 4, x2: ex + 4, y1: yv(u), y2: yv(u), class: 'bc-err' }, svg); });
            }
            if (S.length === 1 && C.length <= 8 && !s.lo) el('text', { x: bx + (sw - 2) / 2, y: v >= 0 ? a - 5 : b + 13, 'text-anchor': 'middle', class: 'bc-vlab' }, svg).textContent = fmtVal(v, f, 1);
          });
        });
        el('line', { x1: m.l, x2: m.l + iw, y1: m.t + ih, y2: m.t + ih, class: 'bc-base' }, ax2);
      }
      svg.setAttribute('aria-label', (root.dataset.title || 'Bar chart') + '. ' + C.map(function (c, k) { return c + ': ' + S.map(function (s) { return s.name + ' ' + fmtVal(s.values[k], f, 2); }).join(', '); }).join('; ') + '.');
      svg.addEventListener('pointerover', function (ev) {
        var t = ev.target; if (!t.dataset || !t.dataset.tip) return;
        var rect = svg.getBoundingClientRect(), bb = t.getBBox();
        tip.show(t.dataset.tip, (bb.x + bb.width / 2) * rect.width / W, bb.y * rect.height / H);
      });
      svg.addEventListener('pointerout', function () { tip.hide(); });
      box.appendChild(svg);
    }
    tableFor(root, [data.catLabel || ''].concat(S.map(function (s) { return s.name; })).concat(data.sub ? [data.subLabel || ''] : []),
      C.map(function (c, k) { return [c].concat(S.map(function (s) { return fmtVal(s.values[k], f, 2) + (s.lo ? ' <span class="bc-ci-t">(' + fmtVal(s.lo[k], f, 2) + ' to ' + fmtVal(s.hi[k], f, 2) + ')</span>' : ''); })).concat(data.sub ? [data.sub[k]] : []); }));
    draw(); onResize(draw);
  }

  var KINDS = { growth: growth, strip: strip, line: line, bars: bars };
  document.querySelectorAll('.bc[data-chart]').forEach(function (root) {
    var fn = KINDS[root.dataset.chart]; if (!fn) return;
    fetch(root.dataset.src).then(function (r) { return r.json(); }).then(function (d) { fn(root, d); })
      .catch(function () { h('p', 'bc-err', root, 'The chart could not load. The numbers are in the text above.'); });
  });
})();
