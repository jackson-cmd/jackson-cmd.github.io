/* Where to Submit: venue finder and deadline shortlist. Data: assets/data/venue-planner.json
   (built by scripts/build_venue_planner.py) and assets/data/venue-topic-vectors.json
   (built by scripts/build_topic_vectors.mjs). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'vp-shortlist';
  var CORE_T = { 'A*': 4, A: 3, B: 2, C: 1 };
  var CCF_T = { A: 4, B: 3, C: 2 };
  var DATA, TOPIC, picked = [], manual = {}, removed = {}, limit = 60;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tier(v) { return Math.max(CORE_T[v.core] || 0, CCF_T[v.ccf] || 0); }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  // Keyword -> regex: short words must match whole, longer ones may start a word ("crypto" matches "cryptography").
  function kwRe(k) {
    var b = '(^|[^a-z0-9])' + reEsc(k.toLowerCase());
    return new RegExp(k.length <= 4 ? b + '($|[^a-z0-9])' : b);
  }

  // Topic -> weight. A topic hit by more of the words in the query counts more, so
  // "prompt injection in LLM agents" leans on LLM security, not on NLP or planning.
  function detect(q) {
    var t = {}, max = 0;
    if (!q) return t;
    q = ' ' + q.toLowerCase() + ' ';
    DATA.topics.forEach(function (tp) {
      var n = 0;
      for (var i = 0; i < tp.kw.length; i++) if (tp._re[i].test(q)) n++;
      if (n) { t[tp.id] = n; max = Math.max(max, n); }
    });
    Object.keys(t).forEach(function (k) { t[k] = t[k] / max; });
    return t;
  }

  // Matching by meaning. A small text-embedding model (all-MiniLM-L6-v2: about 23 MB, plus a
  // 4.6 MB runtime, cached by the browser after the first visit) runs on the visitor's device.
  // It turns the query into a vector and compares it with precomputed topic vectors, so
  // "stealing secrets from CPU caches" finds systems security without any keyword. What the
  // visitor types never leaves the page. Keyword matching works on its own while the model
  // loads, and alone if the model cannot run.
  var LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
  var SEM_MIN = 0.36, SEM_GAP = 0.10, SEM_MAX = 3;
  var SEM = { state: 'idle', cache: {}, busy: false };

  function semKey() { return $('vp-q').value.trim().toLowerCase(); }

  function semLoad() {
    if (SEM.state !== 'idle') return;
    var c = navigator.connection;
    if (!window.VP_VEC || typeof WebAssembly !== 'object' || (c && c.saveData)) { SEM.state = 'off'; return; }
    SEM.state = 'loading';
    var load = new Function('u', 'return import(u)');
    Promise.all([fetch(window.VP_VEC).then(function (r) { return r.json(); }), load(LIB)]).then(function (res) {
      var V = res[0], T = res[1], raw = atob(V.vectors);
      SEM.dim = V.dim; SEM.pooling = V.pooling; SEM.topics = V.topics; SEM.scale = V.scale;
      SEM.vec = new Int8Array(raw.length);
      for (var i = 0; i < raw.length; i++) SEM.vec[i] = raw.charCodeAt(i) << 24 >> 24;
      T.env.allowLocalModels = false;
      return T.pipeline('feature-extraction', V.model, { dtype: V.dtype, revision: V.revision });
    }).then(function (ext) {
      SEM.ext = ext; SEM.state = 'ready';
      if (semKey()) semAsk(); else render();
    }).catch(function (e) {
      SEM.state = 'off'; render();
      if (window.console) console.warn('Where to Submit: matching by meaning is off (' + ((e && e.message) || e) + ')');
    });
  }

  // Topic -> weight: the best topic, plus up to two more that score close to it.
  function semTopics(v) {
    var best = {}, d = SEM.dim, i, j, x, id;
    for (i = 0; i < SEM.topics.length; i++) {
      id = SEM.topics[i];
      if (!TOPIC[id]) continue;
      for (x = 0, j = 0; j < d; j++) x += v[j] * SEM.vec[i * d + j];
      x *= SEM.scale[i];
      if (!(best[id] >= x)) best[id] = x;
    }
    var ids = Object.keys(best).sort(function (a, b) { return best[b] - best[a]; });
    var top = best[ids[0]], out = {};
    ids.slice(0, SEM_MAX).forEach(function (k) {
      if (best[k] >= SEM_MIN && best[k] >= top - SEM_GAP) out[k] = 1 - (top - best[k]) * 5;
    });
    return out;
  }

  function semAsk() {
    var q = semKey();
    if (!q || SEM.cache[q]) return;
    if (SEM.state === 'idle') semLoad();
    if (SEM.state !== 'ready' || SEM.busy) return;
    SEM.busy = true;
    SEM.ext([q], { pooling: SEM.pooling, normalize: true }).then(function (out) {
      SEM.cache[q] = semTopics(out.data);
    }, function () { SEM.cache[q] = {}; }).then(function () {
      SEM.busy = false;
      if (semKey() === q) render(); else semAsk();
    });
  }

  // Keywords first. Without a keyword hit the model's topics are used as they are; with one,
  // the model adds only its best topic, so a precise query is not diluted.
  function detectAll(q) {
    var t = detect(q), s = SEM.cache[q.trim().toLowerCase()];
    if (!s) return t;
    var kw = Object.keys(t).length > 0;
    Object.keys(s).forEach(function (k, i) {
      if (kw && i > 0) return;
      t[k] = Math.max(t[k] || 0, kw ? 0.8 * s[k] : s[k]);
    });
    return t;
  }

  function activeTopics() {
    var q = $('vp-q').value.trim();
    var t = detectAll(q);
    Object.keys(manual).forEach(function (k) { t[k] = 1; });
    Object.keys(removed).forEach(function (k) { delete t[k]; });
    return t;
  }

  function readyTime() {
    var v = $('vp-ready').value;
    if (!v) return Date.now();
    var p = v.split('-');
    return Math.max(Date.now(), new Date(+p[0], +p[1] - 1, +p[2]).getTime());
  }

  // First paper deadline at or after `from`, with the abstract deadline that goes with it.
  function nextDl(v, from) {
    var ds = v.deadlines || [];
    for (var i = 0; i < ds.length; i++) {
      var d = ds[i];
      if (d.kind !== 'paper' || d._t < from) continue;
      var abs = null;
      ds.forEach(function (a) { if (a.kind === 'abstract' && a._t <= d._t && d._t - a._t < 40 * 864e5 && a._t >= Date.now() - 864e5) abs = a; });
      return { d: d, abs: abs };
    }
    return null;
  }

  // Score = the venue's best-matching topic (a venue's own topic counts 2, a general venue of
  // that area 1, times the topic's weight); other matched topics only break ties after the tier.
  function score(v, topics, qTokens) {
    var best = 0, sum = 0, why = [];
    Object.keys(topics).forEach(function (t) {
      var x = 0;
      if (v.topics.indexOf(t) >= 0) x = 2 * topics[t];
      else if (v.general && TOPIC[t] && TOPIC[t].area === v.area) x = topics[t];
      if (x) { why.push(t); sum += x; best = Math.max(best, x); }
    });
    var ab = v.abbr.toLowerCase().replace(/[^a-z0-9&]/g, '');
    if (qTokens.indexOf(ab) >= 0 || qTokens.indexOf(v.abbr.toLowerCase()) >= 0) best += 20;
    return { s: best, extra: sum - Math.min(best, sum), why: why };
  }

  var fmtDate = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  var fmtFull = new Intl.DateTimeFormat(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
  var fmtUTC = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  // The date as the call for papers writes it (in its own time zone), not converted.
  function official(d) { var p = d.local.slice(0, 10).split('-'); return fmtUTC.format(new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]))); }
  function days(t) { return Math.ceil((t - Date.now()) / 864e5); }
  function left(t) { var n = days(t); return n <= 0 ? 'today' : n === 1 ? 'in 1 day' : 'in ' + n + ' days'; }

  function ccfBadge(v) { return v.ccf ? '<span class="vp-b vp-ccf-' + v.ccf + '">CCF ' + v.ccf + '</span>' : '<span class="vp-none">—</span>'; }
  function coreBadge(v) {
    if (v.core) return '<span class="vp-b vp-core-' + (v.core === 'A*' ? 'As' : v.core) + '">CORE ' + v.core + '</span>';
    if (v.corenote) return '<span class="vp-none" title="CORE lists it as ' + esc(v.corenote) + '">' + esc(v.corenote) + '</span>';
    if (v['new']) return '<span class="vp-none" title="New venue, not ranked yet">New</span>';
    return '<span class="vp-none">—</span>';
  }
  function rateCell(v) {
    var r = v.rate;
    if (!r) return '<span class="vp-none">—</span>';
    var tip = r.n ? r.acc + ' of ' + r.sub + ' papers accepted, ' + r.years + ' (' + r.n + (r.n === 1 ? ' edition' : ' editions') + '). Source: ' + r.src : 'Recent editions. Source: ' + r.src;
    return '<span class="vp-rate" title="' + esc(tip) + '">' + r.pct.toFixed(1) + '%</span>' + (r.years ? '<small>' + esc(r.years) + '</small>' : '');
  }
  function dlCell(v, n) {
    if (!n) {
      var past = (v.deadlines || []).length ? 'No date yet after your ready date' : 'No date found';
      return '<span class="vp-none">' + past + '</span>';
    }
    var d = n.d, lab = [d.label, v.expected ? 'expected' : ''].filter(Boolean).join(', ');
    var tip = 'Paper deadline ' + d.local + ' ' + d.tz + ' (' + fmtFull.format(new Date(d._t)) + ' your time)' +
      (n.abs ? '. Abstract ' + n.abs.local + ' ' + n.abs.tz : '') + (v.expected ? '. Estimated from the ' + v.expected + ' edition; not announced yet.' : '') + (d.note ? '. ' + d.note : '');
    return '<span class="vp-dl' + (v.expected ? ' vp-exp' : '') + '" title="' + esc(tip) + '">' + official(d) + ' <span class="vp-tz">' + esc(d.tz) + '</span></span>' +
      '<small>' + left(d._t) + (lab ? ' · ' + esc(lab) : '') + '</small>';
  }

  function filters() {
    var get = function (n) { return Array.prototype.map.call(document.querySelectorAll('input[name="' + n + '"]:checked'), function (x) { return x.value; }); };
    return { area: get('area'), ccf: get('ccf'), core: get('core'), dated: $('vp-dated').checked };
  }

  function render() {
    semAsk();
    var q = $('vp-q').value.trim().toLowerCase();
    var qTokens = q.split(/[\s,;/]+/).filter(Boolean);
    var topics = activeTopics();
    var hasT = Object.keys(topics).length > 0;
    var f = filters(), from = readyTime();
    renderTopics(topics);

    var rows = [];
    DATA.venues.forEach(function (v) {
      if (f.area.indexOf(v.area) < 0) return;
      if (f.ccf.indexOf(v.ccf || '-') < 0) return;
      if (f.core.indexOf(v.core || '-') < 0) return;
      var n = nextDl(v, from);
      if (f.dated && !n) return;
      var sc = score(v, topics, qTokens);
      if (q && !hasT && sc.s === 0) {
        // No topic recognised: fall back to a plain text search over names.
        if ((v.abbr + ' ' + v.name).toLowerCase().indexOf(q) < 0) return;
        sc.s = 1;
      }
      if (hasT && sc.s === 0) return;
      rows.push({ v: v, n: n, s: Math.round(sc.s * 2) / 2, x: sc.extra || 0, why: sc.why, t: tier(v) });
    });
    var sort = $('vp-sort').value;
    var dt = function (r) { return r.n ? r.n.d._t : 9e15; };
    rows.sort(function (a, b) {
      if (sort === 'date') return dt(a) - dt(b) || b.t - a.t;
      if (sort === 'tier') return b.t - a.t || dt(a) - dt(b);
      if (sort === 'rate') return (a.v.rate ? a.v.rate.pct : 999) - (b.v.rate ? b.v.rate.pct : 999) || b.t - a.t;
      return b.s - a.s || b.t - a.t || b.x - a.x || dt(a) - dt(b);
    });
    $('vp-count').textContent = rows.length + (rows.length === 1 ? ' venue' : ' venues') + (hasT || q ? ' match' : '') + ' (of ' + DATA.venues.length + ')';
    var html = rows.slice(0, limit).map(function (r) {
      var v = r.v, on = picked.indexOf(v.id) >= 0;
      var why = r.why.length ? '<span class="vp-why">' + r.why.map(function (t) { return esc(TOPIC[t].label); }).join(', ') + '</span>' : '';
      var link = v.link || v.dblp;
      return '<tr class="' + (on ? 'is-on' : '') + '">' +
        '<td class="vp-pickcol"><input type="checkbox" data-id="' + esc(v.id) + '"' + (on ? ' checked' : '') + ' aria-label="Add ' + esc(v.abbr) + ' to shortlist"></td>' +
        '<td class="vp-venue"><strong>' + (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(v.abbr) + '</a>' : esc(v.abbr)) + '</strong>' +
        '<span class="vp-area">' + esc(DATA.areas[v.area]) + '</span><span class="vp-name">' + esc(v.name) + '</span>' + why + '</td>' +
        '<td>' + ccfBadge(v) + '</td><td>' + coreBadge(v) + '</td><td class="vp-num">' + rateCell(v) + '</td><td>' + dlCell(v, r.n) + '</td></tr>';
    }).join('');
    $('vp-rows').innerHTML = html || '<tr><td colspan="6" class="vp-noresult">No venue matches. Remove a topic, widen the tiers, or clear the search.</td></tr>';
    var more = $('vp-more');
    more.hidden = rows.length <= limit;
    more.textContent = 'Show all ' + rows.length + ' venues';
    renderShort(from);
    saveUrl();
  }

  function renderTopics(topics) {
    var box = $('vp-topics');
    var q = $('vp-q').value.trim();
    var ids = Object.keys(topics), kw = detect(q);
    var gone = Object.keys(removed).filter(function (k) { return detectAll(q)[k] || manual[k]; });
    var bySem = ids.filter(function (id) { return !kw[id] && !manual[id]; });
    var note = q && SEM.state === 'loading' ? ' <span class="vp-muted vp-semnote">Loading a small language model to match by meaning (about 28 MB, first visit only)…</span>'
      : bySem.length ? ' <span class="vp-muted vp-semnote">· ' + (bySem.length === ids.length ? 'matched' : 'some matched') + ' by meaning, with a language model that runs in your browser</span>' : '';
    if (!ids.length && !gone.length) { box.innerHTML = q ? '<span class="vp-muted">No topic recognised; searching venue names instead. Add a topic below.</span>' + note : ''; return; }
    box.innerHTML = '<span class="vp-muted">Matching on:</span> ' + ids.map(function (id) {
      return '<button type="button" class="vp-topic" data-rm="' + id + '" title="' + (bySem.indexOf(id) >= 0 ? 'Matched by meaning. ' : '') + 'Remove this topic">' + esc(TOPIC[id].label) + ' <span aria-hidden="true">×</span></button>';
    }).join(' ') + gone.map(function (id) {
      return ' <button type="button" class="vp-topic is-off" data-back="' + id + '" title="Use this topic again">' + esc(TOPIC[id].label) + '</button>';
    }).join('') + note;
  }

  function renderShort(from) {
    var list = picked.map(function (id) { return DATA.byId[id]; }).filter(Boolean).map(function (v) { return { v: v, n: nextDl(v, from) }; });
    list.sort(function (a, b) { return (a.n ? a.n.d._t : 9e15) - (b.n ? b.n.d._t : 9e15) || tier(b.v) - tier(a.v); });
    $('vp-scount').textContent = list.length ? '(' + list.length + ')' : '';
    $('vp-empty').hidden = list.length > 0;
    $('vp-sbtns').hidden = list.length === 0;
    $('vp-slist').innerHTML = list.map(function (r, i) {
      var v = r.v, n = r.n;
      var when = n ? '<span class="vp-sdate">' + official(n.d) + '</span> <span class="vp-tz">' + esc(n.d.tz) + '</span> <span class="vp-sleft">' + left(n.d._t) + '</span>' +
        (n.abs ? '<span class="vp-sabs">Abstract ' + official(n.abs) + '</span>' : '') +
        ((n.d.label || v.expected) ? '<span class="vp-sabs">' + esc([n.d.label, v.expected ? 'expected, from the ' + v.expected + ' dates' : ''].filter(Boolean).join(', ')) + '</span>' : '')
        : '<span class="vp-none">No date yet</span>';
      var link = (n && n.d.link) || v.link || v.dblp;
      return '<li class="' + (i === 0 && n ? 'is-next' : '') + '">' +
        '<div class="vp-shead"><strong>' + esc(v.abbr) + '</strong>' + (i === 0 && n ? '<span class="vp-nexttag">Next deadline</span>' : '') +
        '<button type="button" class="vp-x" data-rmv="' + esc(v.id) + '" aria-label="Remove ' + esc(v.abbr) + '">×</button></div>' +
        '<div class="vp-swhen">' + when + '</div>' +
        '<div class="vp-smeta">' + ccfBadge(v) + ' ' + coreBadge(v) + (v.rate ? ' <span class="vp-srate">' + v.rate.pct.toFixed(1) + '% accepted</span>' : '') +
        (link ? ' <a href="' + esc(link) + '" target="_blank" rel="noopener">Call for papers</a>' : '') + '</div></li>';
    }).join('');
  }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(picked)); } catch (e) { } }
  function saveUrl() {
    var p = new URLSearchParams();
    var q = $('vp-q').value.trim();
    if (q) p.set('q', q);
    if (picked.length) p.set('pick', picked.join(','));
    if ($('vp-ready').value) p.set('ready', $('vp-ready').value);
    var s = p.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : ''));
  }

  function ics() {
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//jackson-cmd.github.io//Where to Submit//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Paper deadlines (shortlist)'];
    var e = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); };
    var t = function (ms) { return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z'); };
    picked.forEach(function (id) {
      var v = DATA.byId[id];
      if (!v) return;
      (v.deadlines || []).forEach(function (d) {
        if (d._t < Date.now()) return;
        var title = v.abbr + ' ' + (d.year || '') + ' ' + (d.kind === 'abstract' ? 'abstract' : 'paper') + ' deadline' + (d.label ? ' (' + d.label + ')' : '') + (v.expected ? ' [expected]' : '');
        L.push('BEGIN:VEVENT', 'UID:' + (v.id + '-' + d.utc).replace(/[^a-zA-Z0-9-]/g, '') + '@jackson-cmd.github.io', 'DTSTAMP:' + stamp,
          'DTSTART:' + t(d._t - 18e5), 'DTEND:' + t(d._t), 'SUMMARY:' + e(title.replace(/\s+/g, ' ')),
          'DESCRIPTION:' + e(v.name + '\n' + d.local + ' ' + d.tz + (v.expected ? '\nEstimated from the ' + v.expected + ' edition.' : '') + '\nConfirm on the call for papers.'),
          (d.link || v.link) ? 'URL:' + (d.link || v.link) : 'X-NOURL:1',
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(v.abbr + ' deadline in 7 days'), 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT');
      });
    });
    L.push('END:VCALENDAR');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([L.filter(function (x) { return x !== 'X-NOURL:1'; }).join('\r\n') + '\r\n'], { type: 'text/calendar' }));
    a.download = 'paper-deadlines.ics';
    document.body.appendChild(a); a.click(); a.remove();
  }

  function init(d) {
    DATA = d;
    TOPIC = {};
    DATA.byId = {};
    DATA.topics.forEach(function (t) { t._re = t.kw.map(kwRe); TOPIC[t.id] = t; });
    DATA.venues.forEach(function (v) {
      DATA.byId[v.id] = v;
      (v.deadlines || []).forEach(function (x) { x._t = Date.parse(x.utc.replace('Z', ':00Z')); });
    });
    var sel = $('vp-add');
    ['sec', 'ai', 'se', 'web'].forEach(function (a) {
      var g = document.createElement('optgroup');
      g.label = DATA.areas[a];
      DATA.topics.filter(function (t) { return t.area === a; }).forEach(function (t) {
        var o = document.createElement('option'); o.value = t.id; o.textContent = t.label; g.appendChild(o);
      });
      sel.appendChild(g);
    });
    var c = DATA.counts;
    $('vp-total').textContent = c.total + ' conferences: ' + c.sec + ' in security, ' + c.ai + ' in AI, ' + c.se + ' in software engineering and ' + c.web + ' in web and data. ' +
      (c.dated + c.expected) + ' have a next deadline (' + c.expected + ' of them expected), and ' + c.rated + ' have an acceptance rate.';
    $('vp-updated').textContent = DATA.updated;

    var p = new URLSearchParams(location.search);
    if (p.get('q')) $('vp-q').value = p.get('q');
    if (p.get('ready')) $('vp-ready').value = p.get('ready');
    if (p.get('pick')) picked = p.get('pick').split(',').filter(function (id) { return DATA.byId[id]; });
    else { try { picked = (JSON.parse(localStorage.getItem(KEY) || '[]') || []).filter(function (id) { return DATA.byId[id]; }); } catch (e) { picked = []; } }

    var timer;
    $('vp-q').addEventListener('focus', semLoad);
    $('vp-q').addEventListener('input', function () { removed = {}; limit = 60; clearTimeout(timer); timer = setTimeout(render, 120); });
    document.querySelector('.vp-try').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-q]'); if (!b) return;
      $('vp-q').value = b.getAttribute('data-q'); removed = {}; manual = {}; limit = 60; render();
    });
    $('vp-topics').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var rm = b.getAttribute('data-rm'), back = b.getAttribute('data-back');
      if (rm) { delete manual[rm]; removed[rm] = true; }
      if (back) delete removed[back];
      render();
    });
    sel.addEventListener('change', function () { if (sel.value) { manual[sel.value] = true; delete removed[sel.value]; sel.value = ''; render(); } });
    document.querySelector('.vp-filters').addEventListener('change', function () { limit = 60; render(); });
    $('vp-sort').addEventListener('change', render);
    $('vp-more').addEventListener('click', function () { limit = 1e4; render(); });
    $('vp-rows').addEventListener('change', function (e) {
      var id = e.target.getAttribute('data-id'); if (!id) return;
      picked = e.target.checked ? picked.concat([id]) : picked.filter(function (x) { return x !== id; });
      save(); render();
    });
    $('vp-slist').addEventListener('click', function (e) {
      var id = e.target.getAttribute('data-rmv'); if (!id) return;
      picked = picked.filter(function (x) { return x !== id; }); save(); render();
    });
    $('vp-clear').addEventListener('click', function () { picked = []; save(); render(); });
    $('vp-ics').addEventListener('click', ics);
    $('vp-share').addEventListener('click', function () {
      var b = this;
      navigator.clipboard.writeText(location.href).then(function () { b.textContent = 'Link copied'; setTimeout(function () { b.textContent = 'Copy link'; }, 1600); });
    });
    render();
  }

  fetch(window.VP_DATA).then(function (r) { return r.json(); }).then(init).catch(function () {
    $('vp-rows').innerHTML = '<tr><td colspan="6" class="vp-noresult">Could not load the venue list. Reload the page to try again.</td></tr>';
  });
})();
