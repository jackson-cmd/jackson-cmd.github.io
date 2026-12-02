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
    var unit = root.dataset.unit || 'open-to-close return';
    var tb = '<table><thead><tr><th>Group</th><th class="num">Days</th><th class="num">Mean</th><th class="num">95% interval</th><th class="num">Up days</th></tr></thead><tbody>';
    data.groups.forEach(function (gr) { tb += '<tr><td>' + gr.name + '</td><td class="num">' + gr.n + '</td><td class="num">' + pct(gr.mean, 3) + '</td><td class="num">' + pct(gr.lo) + ' to ' + pct(gr.hi) + '</td><td class="num">' + gr.up + ' of ' + gr.n + '</td></tr>'; });
    h('div', '', details).innerHTML = tb + '</tbody></table>';
    function jitter(s) { var a = 0; for (var i = 0; i < s.length; i++) a = (a * 31 + s.charCodeAt(i)) % 9973; return a / 9973 - 0.5; }

    function draw() {
      var svgOld = box.querySelector('svg'); if (svgOld) svgOld.remove();
      var W = Math.max(300, box.clientWidth || 680), narrow = W < 520;
      var H = narrow ? 350 : 380, m = { l: 44, r: 8, t: 14, b: narrow ? 58 : 46 };
      var iw = W - m.l - m.r, ih = H - m.t - m.b, G = data.groups, bw = iw / G.length;
      var vals = data.days.map(function (d) { return d.r; });
      var lo = Math.floor(Math.min.apply(null, vals)), hi = Math.ceil(Math.max.apply(null, vals));
      var y = function (v) { return m.t + (hi - v) / (hi - lo) * ih; };
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img' });
      svg.setAttribute('aria-label', 'SPY ' + unit + ' on each press-conference day, by Fed chair. ' +
        G.map(function (gr) { return gr.name + ': mean ' + pct(gr.mean, 3) + ' over ' + gr.n + ' days'; }).join('; ') + '.');
      var g = el('g', { class: 'bc-grid' }, svg), ax = el('g', { class: 'bc-axis' }, svg);
      for (var v = lo; v <= hi; v++) {
        el('line', { x1: m.l, x2: m.l + iw, y1: y(v), y2: y(v), class: v === 0 ? 'bc-zero' : '' }, g);
        el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, ax).textContent = pct(v, 0);
      }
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
          el('text', { x: cx, y: m.t + ih + 33, 'text-anchor': 'middle', class: 'bc-gsub' }, ax).textContent = gr.n + ' days';
          el('text', { x: cx, y: m.t + ih + 47, 'text-anchor': 'middle', class: 'bc-gsub' }, ax).textContent = 'avg ' + meanTxt.slice(5);
        } else {
          el('text', { x: cx, y: m.t + ih + 34, 'text-anchor': 'middle', class: 'bc-gsub' }, ax).textContent = gr.n + ' days, ' + meanTxt;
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

  var KINDS = { growth: growth, strip: strip };
  document.querySelectorAll('.bc[data-chart]').forEach(function (root) {
    var fn = KINDS[root.dataset.chart]; if (!fn) return;
    fetch(root.dataset.src).then(function (r) { return r.json(); }).then(function (d) { fn(root, d); })
      .catch(function () { h('p', 'bc-err', root, 'The chart could not load. The numbers are in the text above.'); });
  });
})();
