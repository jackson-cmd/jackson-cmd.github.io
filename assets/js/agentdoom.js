/* "Survive a Chaotic Era": a playable version of the dehydration simulation in the
   Trisolaran Minds post. The model is the paper's (code/probe_dehydration.py):
   N agents each add one unit of capacity next to C0 units from people. Each step a
   disturbance u ~ N(0,1) arrives, stress y = u / (c + active), and every agent watches
   the same monitor v = sqrt(EWMA of y^2). Agent i stops when v > theta_i and restarts
   once v < H * theta_i. People move c toward C0 + (N - active) by at most RATE a step.
   theta_i = theta_bar * exp(s z_i - s^2 / 2); s = 0 means every agent uses the same rule.
   Markup: <div class="ad" data-ad></div> */
(function () {
  var N = 100, C0 = 20, LAM = 0.9, H = 0.8, MULT = 2, T = 400, T0 = 50;
  var VIEW0 = T0 - 10;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function randn() { var u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  function simulate(shock, s, rate, keep) {
    var vCalm = 1 / (C0 + N), tb = MULT * vCalm, theta = new Float64Array(N), act = new Uint8Array(N);
    for (var i = 0; i < N; i++) { theta[i] = tb * Math.exp(s * randn() - s * s / 2); act[i] = 1; }
    var c = C0, v2 = vCalm * vCalm, frac = new Float64Array(T), stress = new Float64Array(T), cap = new Float64Array(T);
    var states = keep ? [] : null;
    for (var t = 0; t < T; t++) {
      var a = 0; for (i = 0; i < N; i++) a += act[i];
      var u = t === T0 ? -shock : randn(), y = u / (c + a);
      v2 = LAM * v2 + (1 - LAM) * y * y;
      var v = Math.sqrt(v2);
      a = 0;
      for (i = 0; i < N; i++) { act[i] = act[i] ? (v <= theta[i] ? 1 : 0) : (v < H * theta[i] ? 1 : 0); a += act[i]; }
      c += Math.max(-rate, Math.min(rate, C0 + (N - a) - c));
      frac[t] = a / N; stress[t] = v / vCalm; cap[t] = c;
      if (keep) states.push(act.slice());
    }
    var outage = 0, depth = 1, peak = 0, end = T0;
    for (t = T0; t < T; t++) {
      if (frac[t] < 0.5) outage++;
      if (frac[t] < depth) depth = frac[t];
      if (stress[t] > peak) peak = stress[t];
      if (frac[t] < 0.5) end = t;
    }
    return { frac: frac, stress: stress, cap: cap, states: states, outage: outage, depth: depth, peak: peak, end: end };
  }

  function h(tag, cls, parent, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  var NS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function fmt(x, d) { return x.toFixed(d == null ? 1 : d); }

  function build(root) {
    var shock = 6, s = 0, rate = 1, timer = null;

    var ctl = h('div', 'ad-controls', root);
    function slider(label, min, max, step, val, show, onset) {
      var w = h('label', 'ad-slider', ctl), top = h('span', 'ad-lab', w, label + ' ');
      var out = h('output', '', top); var inp = h('input', '', w);
      inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
      function upd() { out.textContent = show(+inp.value); onset(+inp.value); }
      inp.addEventListener('input', upd); upd(); return inp;
    }
    slider('How different are the agents’ stopping rules?', 0, 0.5, 0.05, 0,
      function (v) { return v === 0 ? 'identical (one shared model)' : 'spread ' + fmt(v, 2); }, function (v) { s = v; });
    slider('How fast can people step in?', 0.5, 4, 0.5, 1,
      function (v) { return (v === 1 ? '1 unit' : v + ' units') + ' per step'; }, function (v) { rate = v; });
    var segW = h('div', 'ad-segrow', ctl); h('span', 'ad-lab', segW, 'Shock: ');
    var seg = h('div', 'ad-seg', segW);
    [[4, 'Moderate', '4 standard deviations'], [6, 'Large', '6 standard deviations'], [10, 'Extreme', '10 standard deviations']].forEach(function (o) {
      var b = h('button', '', seg, o[1]); b.type = 'button'; b.title = o[2]; b.setAttribute('aria-pressed', o[0] === shock ? 'true' : 'false');
      b.addEventListener('click', function () { shock = o[0]; seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); });
    });
    var btns = h('div', 'ad-buttons', ctl);
    var go = h('button', 'ad-go', btns, 'Send the shock'); go.type = 'button';
    var many = h('button', 'ad-many', btns, 'Run it 300 times'); many.type = 'button';

    var stage = h('div', 'ad-stage', root);
    var grid = h('div', 'ad-grid', stage); grid.setAttribute('aria-hidden', 'true');
    var dots = []; for (var i = 0; i < N; i++) dots.push(h('i', 'on', grid));
    var side = h('div', 'ad-side', stage);
    var big = h('div', 'ad-big', side); var nAct = h('b', '', big, '100'); big.appendChild(document.createTextNode(' of 100 agents working'));
    h('div', 'ad-small', side, 'System stress');
    var gauge = h('div', 'ad-gauge', side), fill = h('span', 'ad-fill', gauge); h('span', 'ad-mark', gauge).title = 'Where an average agent stops';
    var sText = h('div', 'ad-small', side, '1.0× normal');
    var meta = h('div', 'ad-small ad-meta', side, 'Step 0 · outage 0 steps');

    var W = 640, Hh = 120, svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + Hh, class: 'ad-trace', role: 'img', 'aria-label': 'Share of agents working over time' }, root);
    var verdict = h('p', 'ad-verdict', root); verdict.setAttribute('aria-live', 'polite');
    verdict.textContent = 'Pick the settings and send a shock. Agents that stop are drawn as empty circles.';

    function xAt(t, last) { return 42 + (t - VIEW0) / Math.max(1, last - VIEW0) * (W - 52); }
    function yAt(f) { return 8 + (1 - f) * (Hh - 26); }
    function axes(last) {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      sv('line', { x1: 42, x2: W - 10, y1: yAt(0.5), y2: yAt(0.5), class: 'ad-half' }, svg);
      sv('text', { x: W - 10, y: yAt(0.5) - 4, 'text-anchor': 'end', class: 'ad-axis' }, svg).textContent = 'outage below half';
      sv('line', { x1: xAt(T0, last), x2: xAt(T0, last), y1: 6, y2: Hh - 18, class: 'ad-shock' }, svg);
      sv('text', { x: xAt(T0, last) + 4, y: 14, class: 'ad-axis' }, svg).textContent = 'shock';
      [[1, '100%'], [0, '0%']].forEach(function (p) { sv('text', { x: 36, y: yAt(p[0]) + 4, 'text-anchor': 'end', class: 'ad-axis' }, svg).textContent = p[1]; });
      sv('text', { x: W - 10, y: Hh - 4, 'text-anchor': 'end', class: 'ad-axis' }, svg).textContent = 'steps after the shock';
      return sv('polyline', { points: '', class: 'ad-line' }, svg);
    }
    axes(T0 + 120);

    function show(r, t, line, last) {
      var st = r.states[t];
      for (var i = 0; i < N; i++) dots[i].className = st[i] ? 'on' : 'off';
      nAct.textContent = Math.round(r.frac[t] * N);
      var x = Math.min(1, r.stress[t] / 6); fill.style.width = (x * 100) + '%';
      fill.className = 'ad-fill' + (r.stress[t] > MULT ? ' hot' : '');
      sText.textContent = fmt(r.stress[t]) + '× normal';
      var out = 0; for (var k = T0; k <= t; k++) if (r.frac[k] < 0.5) out++;
      meta.textContent = 'Step ' + Math.max(0, t - T0) + ' · outage ' + out + (out === 1 ? ' step' : ' steps');
      var pts = []; for (k = VIEW0; k <= t; k++) pts.push(xAt(k, last).toFixed(1) + ',' + yAt(r.frac[k]).toFixed(1));
      line.setAttribute('points', pts.join(' '));
    }
    function verdictFor(r) {
      var low = Math.round(r.depth * N);
      if (low === N) return 'The system held: no agent stopped. Stress peaked at ' + fmt(r.peak) + '× normal, below every agent’s threshold.';
      if (r.outage === 0) return 'The system held. At the worst point ' + low + ' of 100 agents were still working, so there was no outage. Stress peaked at ' + fmt(r.peak) + '× normal.';
      if (low === 0) return 'Total collapse: all 100 agents stopped together. Fewer than half were working for ' + r.outage + ' steps, until people had filled the gap. Stress peaked at ' + fmt(r.peak) + '× normal.';
      return 'Partial outage: at the worst point only ' + low + ' of 100 agents were working, and fewer than half were working for ' + r.outage + ' steps. Stress peaked at ' + fmt(r.peak) + '× normal.';
    }
    function run() {
      if (timer) { clearInterval(timer); timer = null; }
      var r = simulate(shock, s, rate, true), last = Math.min(T - 1, Math.max(T0 + 100, r.end + 30)), line = axes(last), t = VIEW0;
      verdict.textContent = 'Running…';
      root.classList.add('running');
      if (reduce) { show(r, last, line, last); verdict.textContent = verdictFor(r); root.classList.remove('running'); return; }
      timer = setInterval(function () {
        show(r, t, line, last);
        if (t >= last) { clearInterval(timer); timer = null; verdict.textContent = verdictFor(r); root.classList.remove('running'); }
        t += t < T0 ? 1 : (t < T0 + 3 ? 1 : 2);
        if (t > last) t = last;
      }, 45);
    }
    go.addEventListener('click', run);
    many.addEventListener('click', function () {
      var runs = 300, out = 0, collapse = 0, any = 0, peak = 0;
      for (var k = 0; k < runs; k++) {
        var r = simulate(shock, s, rate, false);
        out += r.outage; peak += r.peak; if (r.depth === 0) collapse++; if (r.depth < 1) any++;
      }
      verdict.textContent = 'Over 300 runs with these settings: fewer than half of the agents were working for ' + fmt(out / runs) + ' steps on average, every agent stopped at once in ' +
        Math.round(collapse / runs * 100) + '% of runs, at least one agent stopped in ' + Math.round(any / runs * 100) + '%, and stress peaked at ' + fmt(peak / runs) + '× normal on average.';
    });
  }
  document.querySelectorAll('[data-ad]').forEach(build);
})();
