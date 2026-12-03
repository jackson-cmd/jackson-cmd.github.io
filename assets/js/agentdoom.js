/* "Can your agents survive the Chaotic Eras?": the game in the Trisolaran Minds post.
   The world is the paper's dehydration simulation (code/probe_dehydration.py):
   N agents each add one unit of capacity next to C0 units from people. Each step a
   disturbance u ~ N(0,1) arrives, stress y = u / (c + active), and every agent watches
   the same monitor v = sqrt(EWMA of y^2). Agent i dries out (stops) when v > theta_i and
   comes back once v < H * theta_i. People move c toward C0 + (N - active) by at most RATE
   a step. theta_i = theta_bar * exp(s z_i - s^2 / 2); s = 0 means one shared model.
   The player adds two things: waking dried-out agents (they then work through the chaos
   and sometimes make mistakes) and calling in people (+BOOST capacity, CALLS times).
   With no player actions the game is exactly the paper's simulation, which the
   "autopilot" comparison at the end runs 300 times.
   Markup: <div class="ad" data-ad></div> */
(function () {
  var N = 100, C0 = 20, LAM = 0.9, H = 0.8, MULT = 2, RATE = 1, T = 360;
  var ERAS = [{ from: 40, to: 70, size: 4 }, { from: 140, to: 170, size: 6 }, { from: 250, to: 280, size: 8 }];
  var P_MISTAKE = 0.002, BOOST = 15, CALLS = 3, PENALTY = 2;
  var FLEETS = [
    { s: 0, name: 'One model', sub: 'Every agent runs the same model and stops on the same signal.' },
    { s: 0.15, name: 'A few models', sub: 'Their stopping rules differ a little.' },
    { s: 0.3, name: 'Many models', sub: 'Their stopping rules differ a lot.' }
  ];
  var MISTAKES = ['deleted a production table', 'ran a destructive shell command', 'followed an instruction hidden in a web page',
    'sent a customer’s file to the wrong person', 'promised a refund policy that does not exist', 'approved the same payment twice',
    'overwrote a config file it was told to leave alone', 'emailed an internal report outside the company'];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function randn() { var u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  function Sim(s) {
    var vCalm = 1 / (C0 + N);
    this.vCalm = vCalm; this.theta = new Float64Array(N); this.act = new Uint8Array(N); this.forced = new Uint8Array(N);
    for (var i = 0; i < N; i++) { this.theta[i] = MULT * vCalm * Math.exp(s * randn() - s * s / 2); this.act[i] = 1; }
    this.c = C0; this.v2 = vCalm * vCalm; this.v = vCalm; this.t = 0; this.a = N;
    this.shockAt = ERAS.map(function (e) { return e.from + Math.floor(Math.random() * (e.to - e.from + 1)); });
    this.frac = []; this.up = 0; this.mistakes = 0; this.calls = CALLS; this.era = -1; this.eraOut = [0, 0, 0]; this.woken = 0;
  }
  Sim.prototype.step = function () {
    var act = this.act, forced = this.forced, theta = this.theta, i, prevA = this.a;
    var k = this.shockAt.indexOf(this.t), u = k >= 0 ? -ERAS[k].size : randn();
    if (k >= 0) this.era = k;
    var y = u / (this.c + prevA);
    this.v2 = LAM * this.v2 + (1 - LAM) * y * y;
    var v = this.v = Math.sqrt(this.v2), dried = 0, oops = [], a = 0;
    for (i = 0; i < N; i++) {
      if (forced[i]) {
        if (v <= theta[i]) forced[i] = 0;
        else { act[i] = 1; a++; if (Math.random() < P_MISTAKE) oops.push(i); continue; }
      }
      var prev = act[i];
      act[i] = prev ? (v <= theta[i] ? 1 : 0) : (v < H * theta[i] ? 1 : 0);
      if (prev && !act[i]) dried++;
      a += act[i];
    }
    this.c += Math.max(-RATE, Math.min(RATE, C0 + (N - a) - this.c));
    this.a = a; this.frac.push(a / N); this.mistakes += oops.length;
    if (a * 2 >= N) this.up++; else if (this.era >= 0) this.eraOut[this.era]++;
    this.t++;
    return { era: k, dried: dried, oops: oops, a: a, prevA: prevA };
  };
  Sim.prototype.wake = function (i) { if (this.act[i]) return false; this.act[i] = 1; this.forced[i] = 1; this.a++; this.woken++; return true; };
  Sim.prototype.chaos = function () { return this.v > MULT * this.vCalm; };
  Sim.prototype.score = function (steps) { return Math.round(100 * this.up / Math.max(1, steps || this.t)) - PENALTY * this.mistakes; };

  function autopilot(s, runs) {
    var tot = 0, upt = 0;
    for (var r = 0; r < runs; r++) { var sim = new Sim(s); while (sim.t < T) sim.step(); tot += sim.score(T); upt += sim.up / T; }
    return { score: tot / runs, uptime: upt / runs };
  }

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('agentdoom-' + k); return v == null ? d : +v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('agentdoom-' + k, String(v)); } catch (e) {} }
  };
  function h(tag, cls, parent, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function btn(cls, parent, text) { var b = h('button', cls, parent, text); b.type = 'button'; return b; }
  var NS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  function build(root) {
    var fleet = 0, sim = null, timer = null, state = 'setup', speed = 1, civ = store.get('civ', 0), wasChaos = false, calmSaid = -1;

    // sky: one sun in a Stable Era, three in a Chaotic Era
    var sky = h('div', 'ad-sky', root);
    var era = h('div', 'ad-era', sky, 'Stable Era');
    var suns = sv('svg', { viewBox: '0 0 120 40', class: 'ad-suns', 'aria-hidden': 'true' }, sky);
    [[60, 20, 'ad-sun0'], [28, 24, 'ad-sun1'], [92, 16, 'ad-sun2']].forEach(function (p) { sv('circle', { cx: p[0], cy: p[1], r: 9, class: 'ad-sun ' + p[2] }, suns); });
    var clock = h('div', 'ad-clock', sky, '');

    // setup: pick a fleet
    var setup = h('div', 'ad-setup', root);
    h('p', 'ad-lead', setup, 'Pick your fleet of 100 agents:');
    var fleetRow = h('div', 'ad-fleet', setup);
    var fleetBtns = FLEETS.map(function (f, k) {
      var b = btn('', fleetRow); h('b', '', b, f.name); h('span', '', b, f.sub);
      b.setAttribute('aria-pressed', k === fleet ? 'true' : 'false');
      b.addEventListener('click', function () { fleet = k; fleetBtns.forEach(function (x, j) { x.setAttribute('aria-pressed', j === k ? 'true' : 'false'); }); });
      return b;
    });
    var rules = h('ul', 'ad-rules', setup);
    ['Three Chaotic Eras will hit at moments you cannot predict, each one stronger than the last.',
     'When stress gets too high, agents dry out and stop working. Click a dried-out agent to wake it, or wake everyone at once. Agents you wake keep working through the chaos, and now and then one makes a mistake (−' + PENALTY + ' points).',
     'You can call in people ' + CALLS + ' times. Each call adds ' + BOOST + ' units of capacity right away.',
     'Score: the share of time at least half of the agents were working, minus ' + PENALTY + ' per mistake.'].forEach(function (t) { h('li', '', rules, t); });
    var start = btn('ad-primary', setup, 'Start the Stable Era');

    // stage: agents and controls
    var stage = h('div', 'ad-stage', root);
    var grid = h('div', 'ad-grid', stage);
    grid.setAttribute('aria-label', 'The 100 agents. Click a dried-out agent to wake it.');
    var dots = []; for (var i = 0; i < N; i++) { var d = h('i', 'on', grid); d.dataset.i = i; dots.push(d); }
    var side = h('div', 'ad-side', stage);
    var big = h('div', 'ad-big', side); var nAct = h('b', '', big, '100'); big.appendChild(document.createTextNode(' of 100 agents working'));
    var gauge = h('div', 'ad-gauge', side), fill = h('span', 'ad-fill', gauge); h('span', 'ad-mark', gauge);
    var sText = h('div', 'ad-small', side, 'Stress 1.0× normal (agents start drying out near 2×)');
    var acts = h('div', 'ad-acts', side);
    var wakeAll = btn('ad-primary', acts, 'Wake everyone'), call = btn('', acts, 'Call in people (' + CALLS + ')');
    var live = h('div', 'ad-small ad-live', side, 'Score so far: –');
    var ctl = h('div', 'ad-ctl', side);
    var pause = btn('', ctl, 'Pause'), fast = btn('', ctl, 'Speed 2×');

    var W = 640, HH = 96, svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + HH, class: 'ad-trace', role: 'img', 'aria-label': 'Share of agents working over the whole game' }, root);
    var gBand = sv('g', {}, svg), gMark = sv('g', {}, svg);
    function X(t) { return 34 + t / T * (W - 44); }
    function Y(f) { return 6 + (1 - f) * (HH - 24); }
    sv('line', { x1: 34, x2: W - 10, y1: Y(0.5), y2: Y(0.5), class: 'ad-half' }, svg);
    sv('text', { x: 28, y: Y(1) + 4, 'text-anchor': 'end', class: 'ad-axis' }, svg).textContent = '100%';
    sv('text', { x: 28, y: Y(0.5) + 4, 'text-anchor': 'end', class: 'ad-axis' }, svg).textContent = '50%';
    sv('text', { x: 28, y: Y(0) + 4, 'text-anchor': 'end', class: 'ad-axis' }, svg).textContent = '0%';
    sv('text', { x: W - 10, y: HH - 2, 'text-anchor': 'end', class: 'ad-axis' }, svg).textContent = 'time →';
    var line = sv('polyline', { points: '', class: 'ad-line' }, svg);

    var log = h('ol', 'ad-log', root); log.setAttribute('aria-live', 'polite');
    var end = h('div', 'ad-end', root); end.hidden = true;

    function say(text, cls) {
      var li = h('li', cls || '', null, text); log.insertBefore(li, log.firstChild);
      while (log.children.length > 4) log.removeChild(log.lastChild);
    }
    function setState(s) {
      state = s; root.dataset.state = s;
      setup.hidden = s !== 'setup';
      wakeAll.disabled = call.disabled = pause.disabled = fast.disabled = !(s === 'running' || s === 'paused');
      pause.textContent = s === 'paused' ? 'Resume' : 'Pause';
    }
    function paintDots() {
      for (var i = 0; i < N; i++) {
        var cls = !sim || sim.act[i] ? (sim && sim.forced[i] ? 'on forced' : 'on') : 'off';
        if (dots[i]._oops) cls += ' oops';
        if (dots[i].className !== cls) dots[i].className = cls;
      }
    }
    function paint() {
      if (!sim) return;
      paintDots();
      nAct.textContent = sim.a;
      var st = sim.v / sim.vCalm;
      fill.style.width = Math.min(100, st / 6 * 100) + '%';
      fill.className = 'ad-fill' + (st > MULT ? ' hot' : '');
      sText.textContent = 'Stress ' + st.toFixed(1) + '× normal (agents start drying out near 2×)';
      var chaos = sim.chaos();
      root.classList.toggle('chaos', chaos);
      era.textContent = chaos ? 'Chaotic Era' + (sim.era >= 0 ? ' ' + (sim.era + 1) + ' of 3' : '') : 'Stable Era';
      clock.textContent = 'Day ' + sim.t + ' of ' + T;
      call.textContent = 'Call in people (' + sim.calls + ')';
      if (sim.calls === 0) call.disabled = true;
      live.textContent = 'Score so far: ' + sim.score() + ' · working ' + Math.round(100 * sim.up / Math.max(1, sim.t)) + '% of the time · mistakes ' + sim.mistakes;
      line.setAttribute('points', sim.frac.map(function (f, t) { return X(t + 1).toFixed(1) + ',' + Y(f).toFixed(1); }).join(' '));
    }
    function tick() {
      var r = sim.step(), t = sim.t, chaos = sim.chaos();
      if (chaos) sv('rect', { x: X(t - 1), y: 4, width: Math.max(1, X(t) - X(t - 1)), height: HH - 20, class: 'ad-band' }, gBand);
      if (r.era >= 0) {
        say('Day ' + t + ': Chaotic Era ' + (r.era + 1) + ' begins. The suns are out of line.', 'ad-bad');
        sv('line', { x1: X(t), x2: X(t), y1: 2, y2: HH - 16, class: 'ad-shock' }, gMark);
        sv('text', { x: X(t) + 3, y: 12, class: 'ad-axis' }, gMark).textContent = String(r.era + 1);
      }
      if (r.dried >= 10) say(r.dried + ' agents dried out at once.');
      if (r.a === 0 && r.prevA > 0) say('Every agent has dried out. Only people are keeping the system going.', 'ad-bad');
      if (r.a * 2 >= N && r.prevA * 2 < N && t > 1) say('More than half of the agents are working again.', 'ad-good');
      if (wasChaos && !chaos && sim.era >= 0 && calmSaid !== sim.era && sim.a * 2 >= N) { calmSaid = sim.era; say('Day ' + t + ': the Stable Era is back.', 'ad-good'); }
      wasChaos = chaos;
      r.oops.forEach(function (i) {
        var d = dots[i]; d._oops = true; setTimeout(function () { d._oops = false; }, 700);
        say('Agent ' + (i + 1) + ' worked through the chaos and ' + MISTAKES[Math.floor(Math.random() * MISTAKES.length)] + ' (−' + PENALTY + ').', 'ad-bad');
      });
      paint();
      if (sim.t >= T) finish();
    }
    function run() { stop(); timer = setInterval(tick, speed === 1 ? 75 : 35); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function begin() {
      sim = new Sim(FLEETS[fleet].s); wasChaos = false; calmSaid = -1;
      while (gBand.firstChild) gBand.removeChild(gBand.firstChild);
      while (gMark.firstChild) gMark.removeChild(gMark.firstChild);
      while (log.firstChild) log.removeChild(log.firstChild);
      end.hidden = true; civ += 1; store.set('civ', civ);
      say('Civilization #' + civ + ' begins with ' + FLEETS[fleet].name.toLowerCase() + '. The Stable Era is calm, for now.');
      setState('running'); paint(); run();
    }
    function finish() {
      stop(); setState('done'); root.classList.remove('chaos');
      var score = sim.score(T), best = Math.max(store.get('best', -Infinity), score); store.set('best', best);
      var ap = autopilot(FLEETS[fleet].s, 300), diff = Math.round(score - ap.score);
      var verb = score >= 90 ? 'thrived through' : score >= 75 ? 'made it through' : score >= 60 ? 'limped through' : 'barely survived';
      var outs = sim.eraOut.map(function (o) { return o ? o + (o === 1 ? ' day' : ' days') + ' down' : 'no outage'; });
      while (end.firstChild) end.removeChild(end.firstChild);
      h('p', 'ad-end-title', end, 'Civilization #' + civ + ' ' + verb + ' the three Chaotic Eras. Score ' + score + (best > score ? ' (your best: ' + best + ')' : ' (your best so far)') + '.');
      h('p', '', end, 'At least half of the agents were working ' + Math.round(100 * sim.up / T) + '% of the time, with ' + sim.mistakes + (sim.mistakes === 1 ? ' mistake' : ' mistakes') +
        ' by agents you woke. Era 1: ' + outs[0] + '. Era 2: ' + outs[1] + '. Era 3: ' + outs[2] + '.');
      h('p', '', end, 'The same fleet on autopilot, with no waking and no calls, scores ' + ap.score.toFixed(0) + ' on average over 300 runs. ' +
        (sim.woken === 0 && sim.calls === CALLS ? 'You did not step in either, so any difference is luck. Next time, try waking agents or calling in people.'
          : diff > 0 ? 'You beat it by ' + diff + (diff === 1 ? ' point.' : ' points.')
          : diff < 0 ? 'It beat you by ' + (-diff) + (diff === -1 ? ' point' : ' points') + (sim.mistakes * PENALTY >= -diff ? ': the mistakes of agents working through the chaos cost more than they saved.' : '.')
          : 'You tied it.'));
      var row = h('div', 'ad-acts', end);
      btn('ad-primary', row, 'Play again').addEventListener('click', begin);
      btn('', row, 'Change fleet').addEventListener('click', function () { end.hidden = true; sim = null; reset(); setState('setup'); });
      end.hidden = false;
    }
    function reset() {
      for (var i = 0; i < N; i++) dots[i].className = 'on';
      nAct.textContent = '100'; fill.style.width = '16.7%'; fill.className = 'ad-fill'; era.textContent = 'Stable Era'; clock.textContent = '';
      line.setAttribute('points', ''); live.textContent = 'Score so far: –'; call.textContent = 'Call in people (' + CALLS + ')';
    }

    start.addEventListener('click', begin);
    grid.addEventListener('click', function (e) {
      var i = e.target.dataset && e.target.dataset.i;
      if (i == null || !sim || (state !== 'running' && state !== 'paused')) return;
      if (sim.wake(+i)) paint();
    });
    wakeAll.addEventListener('click', function () {
      if (!sim) return;
      var n = 0; for (var i = 0; i < N; i++) if (sim.wake(i)) n++;
      if (n) { say('You woke ' + n + (n === 1 ? ' agent' : ' agents') + '. They will work through the chaos until the stress drops.'); paint(); }
    });
    call.addEventListener('click', function () {
      if (!sim || sim.calls <= 0) return;
      sim.c += BOOST; sim.calls--;
      say('You called in people: +' + BOOST + ' capacity. ' + sim.calls + (sim.calls === 1 ? ' call' : ' calls') + ' left.', 'ad-good'); paint();
    });
    pause.addEventListener('click', function () { if (state === 'running') { stop(); setState('paused'); } else if (state === 'paused') { setState('running'); run(); } });
    fast.addEventListener('click', function () { speed = speed === 1 ? 2 : 1; fast.textContent = speed === 1 ? 'Speed 2×' : 'Speed 1×'; if (state === 'running') run(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && state === 'running') { stop(); setState('paused'); } });
    if (reduce) root.classList.add('ad-still');
    setState('setup');
  }
  document.querySelectorAll('[data-ad]').forEach(build);
})();
