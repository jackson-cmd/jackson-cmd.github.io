/* Help-desk doll (bottom-right corner).
 *
 * Replies are always the fixed answers in _data/assistant_faq.yml (served as /assets/data/assistant-faq.json).
 * When the visitor's browser has a built-in language model (Chrome's Prompt API), the model only picks which
 * answer fits the question; its own words are never shown. Without one, keyword matching picks the answer.
 * Nothing the visitor types leaves the browser.
 */
(function () {
  "use strict";

  var root = document.getElementById("dollchat");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "1";

  var doll = root.querySelector(".dollchat__doll");
  var body = root.querySelector(".dollchat__body");
  var fx = root.querySelector(".dollchat__fx");
  var bubble = root.querySelector("[data-dc-bubble]");
  var panel = root.querySelector(".dollchat__panel");
  var log = root.querySelector(".dollchat__log");
  var form = root.querySelector(".dollchat__form");
  var input = root.querySelector(".dollchat__input");
  var sendBtn = root.querySelector(".dollchat__send");
  var statusEl = root.querySelector("[data-dc-status]");
  var avatarSrc = root.querySelector(".dollchat__avatar").getAttribute("src");

  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var reduceMotion = mq("(prefers-reduced-motion: reduce)");
  var isNarrow = function () { return mq("(max-width: 600px)"); };
  var finePointer = mq("(pointer: fine)");
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  var store = {
    get: function (k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };

  /* ------------------------------------------------------------------ data */

  var data = null;
  var dataPromise = null;
  var BLOCKED = /marmalade/i; // never repeat the site's hidden note to AI assistants

  function loadData() {
    if (dataPromise) return dataPromise;
    dataPromise = fetch(root.getAttribute("data-faq"), { credentials: "same-origin" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (raw) { data = prepare(raw); return data; });
    dataPromise.catch(function () { dataPromise = null; });
    return dataPromise;
  }

  var STOP = {};
  ("a an the is are was were be been am i im me my mine you your yours it its this that these those of to in on at for by " +
   "with and or but what whats how do does did can could would should will tell please about any there here have has had " +
   "get got show know want which much many more some just also so if as from mengxiaos s").split(" ").forEach(function (w) { STOP[w] = 1; });

  function stem(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + "y";
    if (w.length > 4 && /(sh|ch|x|ss)es$/.test(w)) return w.slice(0, -2);
    if (w.length > 5 && /ing$/.test(w)) return w.slice(0, -3);
    if (w.length > 4 && /ed$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function words(text) {
    return String(text || "").toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9]+/).filter(Boolean);
  }
  function stemSet(list, dropStop) {
    var set = {};
    list.forEach(function (w) { if (!(dropStop && STOP[w])) set[stem(w)] = 1; });
    return set;
  }

  function prepare(raw) {
    var faq = (raw.faq || []).filter(function (e) { return e && e.id && e.a && !BLOCKED.test(e.a); });
    faq.forEach(function (e, i) {
      e.index = i;
      e.kw = stemSet(words((e.keywords || []).join(" ")), false);
      e.ph = stemSet(words([e.q].concat(e.also || []).join(" ")), true);
    });
    return { messages: raw.messages || {}, faq: faq, byId: faq.reduce(function (m, e) { m[e.id] = e; return m; }, {}) };
  }

  /* -------------------------------------------------------- keyword match */

  function keywordMatch(text) {
    var q = stemSet(words(text), false);
    var best = null, bestScore = 0;
    data.faq.forEach(function (e) {
      var s = 0, k;
      for (k in e.kw) if (q[k]) s += 1;
      var ov = 0;
      for (k in e.ph) if (q[k]) ov += 1;
      s += 0.5 * ov;
      if (s > bestScore) { bestScore = s; best = e; }
    });
    return { entry: best, score: bestScore };
  }

  var HELLO = /^(hi|hello|hey|hiya|howdy|yo|greetings|good (morning|afternoon|evening))\b/i;
  var THANKS = /\b(thanks|thank you|thx|ty|cheers)\b/i;
  var BYE = /\b(bye|goodbye|see you|see ya|good night)\b/i;
  function smallTalk(text) {
    var t = text.trim();
    var meaningful = words(t).filter(function (w) {
      return !STOP[w] && !/^(hi|hello|hey|hiya|howdy|yo|greetings|good|morning|afternoon|evening|thanks|thank|thx|ty|cheers|bye|goodbye|see|ya|night|so|much|lot|ok|okay|great|nice|cool)$/.test(w);
    });
    if (meaningful.length > 1) return null;
    if (THANKS.test(t)) return "thanks";
    if (BYE.test(t)) return "bye";
    if (HELLO.test(t)) return "hello";
    return null;
  }

  /* ------------------------------------------------- browser built-in AI */

  var AI = { mode: null, ready: null, base: null, failures: 0 };
  var LM_OPTS = { expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] };

  function detectAI() {
    if (AI.ready) return AI.ready;
    AI.ready = (async function () {
      try {
        if (typeof window.LanguageModel !== "undefined" && window.LanguageModel && typeof window.LanguageModel.availability === "function") {
          // Only use a model that is already on the device; never start a large download for a visitor.
          var a = await window.LanguageModel.availability(LM_OPTS);
          if (a === "available" || a === "readily") return (AI.mode = "lm");
        } else if (window.ai && window.ai.languageModel && typeof window.ai.languageModel.capabilities === "function") {
          var c = await window.ai.languageModel.capabilities();
          if (c && c.available === "readily") return (AI.mode = "legacy");
        }
      } catch (e) { /* no built-in AI */ }
      return (AI.mode = "none");
    })();
    return AI.ready;
  }

  function systemPrompt() {
    var lines = data.faq.map(function (e) { return "- " + e.id + ": " + [e.q].concat(e.also || []).join(" | "); });
    return "You sort questions that visitors type into the help desk of Mengxiao Wang's academic homepage. " +
      "Each line below is a topic id followed by example questions for that topic. " +
      "Reply only with JSON of the form {\"id\": \"<topic id>\"} naming the single topic whose answer best answers the visitor's question, " +
      "or {\"id\": \"none\"} if no topic fits. Never answer the question yourself.\n\nTopics:\n" + lines.join("\n");
  }

  function createSession() {
    if (AI.mode === "lm") {
      return window.LanguageModel.create(Object.assign({ initialPrompts: [{ role: "system", content: systemPrompt() }] }, LM_OPTS));
    }
    return window.ai.languageModel.create({ systemPrompt: systemPrompt() });
  }

  function parseId(out) {
    var text = String(out || "");
    try {
      var obj = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
      if (obj && typeof obj.id === "string") return obj.id.trim();
    } catch (e) { /* not JSON */ }
    var ids = data.faq.map(function (e) { return e.id; }).sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < ids.length; i++) {
      if (new RegExp("(^|[^a-z0-9-])" + ids[i] + "([^a-z0-9-]|$)").test(text)) return ids[i];
    }
    return /\bnone\b/i.test(text) ? "none" : undefined;
  }

  function withTimeout(p, ms) {
    return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error("timeout")); }, ms); })]);
  }

  async function aiPick(question) {
    await detectAI();
    if (AI.mode === "none" || AI.failures >= 2) return undefined;
    var session = null, base = null;
    try {
      if (!AI.base) AI.base = createSession();
      base = await withTimeout(AI.base, 15000);
      session = typeof base.clone === "function" ? await base.clone() : base;
      var ids = data.faq.map(function (e) { return e.id; }).concat(["none"]);
      var opts = AI.mode === "lm" ? {
        responseConstraint: { type: "object", properties: { id: { type: "string", enum: ids } }, required: ["id"], additionalProperties: false }
      } : undefined;
      var out = await withTimeout(session.prompt("Visitor question: \"" + question.replace(/"/g, "'") + "\"", opts), 9000);
      var id = parseId(out);
      AI.failures = 0;
      if (id === "none") return "none";
      return data.byId[id] ? id : undefined;
    } catch (e) {
      AI.failures += 1;
      if (AI.failures >= 2) { AI.base = null; setStatus(); }
      return undefined;
    } finally {
      if (session && session !== base && typeof session.destroy === "function") { try { session.destroy(); } catch (e) { /* ignore */ } }
    }
  }

  async function resolve(text, forcedId) {
    if (forcedId && data.byId[forcedId]) return { kind: "faq", entry: data.byId[forcedId] };
    var talk = smallTalk(text);
    if (talk && data.messages[talk]) return { kind: "msg", key: talk };
    var aiId = await aiPick(text);
    if (aiId && aiId !== "none") return { kind: "faq", entry: data.byId[aiId] };
    var kw = keywordMatch(text);
    var need = aiId === "none" ? 2 : 1.5; // when the model says nothing fits, ask the keywords for a clearer match
    if (kw.entry && kw.score >= need) return { kind: "faq", entry: kw.entry };
    return { kind: "fallback", hint: kw.entry && kw.score >= 0.5 ? kw.entry : null };
  }

  /* --------------------------------------------------------------- chat UI */

  var history = [];
  var asked = {};
  var busy = false;
  var lastEntry = null;

  function scrollDown() { log.scrollTop = log.scrollHeight; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function addUser(text) {
    var row = el("div", "dc-row dc-row--user");
    var msg = el("div", "dc-msg");
    msg.appendChild(el("p", null, text));
    row.appendChild(el("span", "dollchat__sr", "You said: "));
    row.appendChild(msg);
    log.appendChild(row);
    scrollDown();
  }

  function botRow() {
    var row = el("div", "dc-row dc-row--bot");
    var av = el("img", "dc-row__avatar");
    av.src = avatarSrc; av.alt = ""; av.width = 26; av.height = 26;
    row.appendChild(av);
    return row;
  }

  function addTyping() {
    var row = botRow();
    row.setAttribute("aria-hidden", "true");
    var msg = el("div", "dc-msg dc-typing");
    msg.appendChild(el("i")); msg.appendChild(el("i")); msg.appendChild(el("i"));
    row.appendChild(msg);
    log.appendChild(row);
    scrollDown();
    return row;
  }

  function linkEl(l) {
    var a = el("a", "dc-link", l.label);
    a.href = l.url;
    if (/^https?:\/\//i.test(l.url) && l.url.indexOf(location.host) === -1) { a.target = "_blank"; a.rel = "noopener"; }
    return a;
  }

  function replyContent(res) {
    var m = data.messages;
    if (res.kind === "faq") return { text: res.entry.a, links: res.entry.links || [] };
    if (res.kind === "msg") return { text: m[res.key], links: [] };
    if (res.kind === "welcome") return { text: m.welcome, links: [] };
    if (res.kind === "error") return { text: "Sorry, the answers could not be loaded. Please try again later.", links: [] };
    var links = res.hint && res.hint.links && res.hint.links.length ? [res.hint.links[0]]
      : [{ label: "Research", url: "/research/" }, { label: "Publications", url: "/publications/" }];
    return { text: m.fallback, links: links };
  }

  async function addBot(res, animate) {
    var c = replyContent(res);
    if (!c.text || BLOCKED.test(c.text)) c = replyContent({ kind: "fallback" });
    var row = botRow();
    var msg = el("div", "dc-msg");
    var paras = c.text.split(/\n\s*\n/);
    var visible = el("div");
    visible.setAttribute("aria-hidden", "true");
    var ps = paras.map(function () { var p = el("p"); visible.appendChild(p); return p; });
    msg.appendChild(el("span", "dollchat__sr", c.text)); // read once, in full, by screen readers
    msg.appendChild(visible);
    row.appendChild(msg);
    log.appendChild(row);

    if (animate && !reduceMotion) {
      var total = c.text.length;
      var duration = Math.min(1600, Math.max(350, total * 9));
      var start = performance.now();
      await new Promise(function (done) {
        function frame(now) {
          var shown = Math.min(total, Math.ceil(total * (now - start) / duration));
          var left = shown;
          ps.forEach(function (p, i) {
            var t = paras[i];
            var n = Math.max(0, Math.min(t.length, left));
            p.textContent = t.slice(0, n);
            p.classList.toggle("dc-caret", n > 0 && n < t.length && left - n <= 0);
            left -= t.length;
          });
          scrollDown();
          if (shown < total) requestAnimationFrame(frame); else done();
        }
        requestAnimationFrame(frame);
      });
      ps.forEach(function (p) { p.classList.remove("dc-caret"); });
    } else {
      ps.forEach(function (p, i) { p.textContent = paras[i]; });
    }

    if (c.links.length) {
      var box = el("div", "dc-links");
      c.links.forEach(function (l) { box.appendChild(linkEl(l)); });
      msg.appendChild(box);
    }
    scrollDown();
  }

  // Suggested questions sit inside the conversation, under the latest reply, so they scroll with it
  // and never push the input box out of the panel. At most SHOW_CHIPS at first; "More questions" shows the rest.
  var SHOW_CHIPS = 4;
  function clearChips() {
    log.querySelectorAll(".dc-suggest").forEach(function (n) { n.remove(); });
  }
  function chipButton(e) {
    var b = el("button", "dc-chip", e.q);
    b.type = "button";
    b.addEventListener("click", function () { ask(e.q, e.id); });
    return b;
  }
  function renderChips(entries) {
    clearChips();
    if (!entries.length) return;
    var box = el("div", "dc-suggest");
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Suggested questions");
    entries.slice(0, SHOW_CHIPS).forEach(function (e) { box.appendChild(chipButton(e)); });
    var rest = entries.slice(SHOW_CHIPS);
    if (rest.length) {
      var more = el("button", "dc-chip dc-chip--more", "More questions");
      more.type = "button";
      more.addEventListener("click", function () {
        var first = null;
        rest.forEach(function (e) { var b = chipButton(e); box.insertBefore(b, more); first = first || b; });
        more.remove();
        if (first) first.focus({ preventScroll: true });
        scrollDown();
      });
      box.appendChild(more);
    }
    log.appendChild(box);
    scrollDown();
  }

  function quickEntries() {
    var quick = data.faq.filter(function (e) { return e.quick; });
    var others = data.faq.filter(function (e) { return !e.quick && e.id !== "assistant"; });
    return quick.concat(others).filter(function (e) { return !asked[e.id]; });
  }

  function suggestionsAfter(entry) {
    var out = [];
    var n = data.faq.length;
    for (var step = 1; step < n && out.length < 3; step++) {
      var e = data.faq[(entry.index + step) % n];
      if (!asked[e.id] && e.id !== "assistant") out.push(e);
    }
    return out;
  }

  function setBusy(on) {
    busy = on;
    sendBtn.disabled = on;
    log.querySelectorAll(".dc-suggest button").forEach(function (b) { b.disabled = on; });
  }

  function saveHistory() {
    store.set("dc-history", JSON.stringify(history.slice(-40)));
  }

  async function ask(text, forcedId) {
    text = String(text || "").trim().slice(0, 300);
    if (!text || busy) return;
    var hadFocus = document.activeElement === input;
    setBusy(true);
    clearChips();
    addUser(text);
    history.push({ r: "u", t: text });
    var typing = addTyping();
    setAction("talk", true);
    holdPose("think");
    emit("?", 1);
    var t0 = Date.now();
    var res;
    try {
      await loadData();
      res = await resolve(text, forcedId);
    } catch (e) {
      res = { kind: "error" };
    }
    var minWait = reduceMotion ? 120 : 600 + Math.random() * 450;
    await sleep(Math.max(0, minWait - (Date.now() - t0)));
    typing.remove();
    setAction("talk", false);
    releasePose();
    await addBot(res, true);

    if (res.kind === "faq") {
      asked[res.entry.id] = 1;
      lastEntry = res.entry;
      history.push({ r: "b", id: res.entry.id });
      renderChips(suggestionsAfter(res.entry));
      answered += 1;
      doAction(answered === 1 ? "celebrate" : (answered % 2 ? "highfive" : "nod"));
    } else {
      history.push(res.kind === "fallback" ? { r: "b", f: res.hint ? res.hint.id : "" } : { r: "b", m: res.key || res.kind });
      renderChips(lastEntry ? suggestionsAfter(lastEntry) : quickEntries());
      doAction(res.key === "thanks" ? "celebrate" : res.kind === "msg" ? "wave" : "look");
    }
    saveHistory();
    setBusy(false);
    if (hadFocus) input.focus({ preventScroll: true });
  }

  function restore() {
    var saved;
    try { saved = JSON.parse(store.get("dc-history") || "[]"); } catch (e) { saved = []; }
    if (!saved.length) return false;
    saved.forEach(function (h) {
      if (h.r === "u") { addUser(h.t); return; }
      if (h.id && data.byId[h.id]) { asked[h.id] = 1; lastEntry = data.byId[h.id]; addBot({ kind: "faq", entry: lastEntry }, false); }
      else if (h.f != null) addBot({ kind: "fallback", hint: data.byId[h.f] || null }, false);
      else if (h.m && data.messages[h.m]) addBot({ kind: "msg", key: h.m }, false);
      else if (h.m === "welcome") addBot({ kind: "welcome" }, false);
    });
    history = saved;
    return true;
  }

  var started = false;
  async function startChat() {
    if (started) return;
    started = true;
    try {
      await loadData();
    } catch (e) {
      addBot({ kind: "error" }, false);
      started = false;
      return;
    }
    if (!restore()) {
      var typing = addTyping();
      await sleep(reduceMotion ? 0 : 500);
      typing.remove();
      await addBot({ kind: "welcome" }, true);
      history.push({ r: "b", m: "welcome" });
      saveHistory();
      renderChips(quickEntries());
    } else {
      renderChips(lastEntry ? suggestionsAfter(lastEntry) : quickEntries());
    }
    scrollDown();
  }

  function setStatus() {
    if (!statusEl) return;
    var on = AI.mode === "lm" || AI.mode === "legacy";
    statusEl.textContent = on && AI.failures < 2 ? "Online · using your browser's built-in AI" : "Online";
  }

  /* --------------------------------------------------------- open / close */

  function isOpen() { return !panel.hidden; }

  function openPanel() {
    hideBubble();
    wake();
    panel.hidden = false;
    root.classList.add("is-open");
    root.classList.remove("is-tucked");
    doll.setAttribute("aria-expanded", "true");
    doll.setAttribute("aria-label", "Close chat with " + (doll.getAttribute("data-name") || "the doll"));
    startChat();
    detectAI().then(setStatus);
    if (finePointer) setTimeout(function () { input.focus({ preventScroll: true }); }, 60);
    else setTimeout(function () { panel.querySelector(".dollchat__close").focus({ preventScroll: true }); }, 60);
  }

  function closePanel(returnFocus) {
    panel.hidden = true;
    root.classList.remove("is-open");
    doll.setAttribute("aria-expanded", "false");
    doll.setAttribute("aria-label", "Chat with " + (doll.getAttribute("data-name") || "the doll"));
    if (returnFocus) doll.focus({ preventScroll: true });
    showTagline();
  }

  doll.setAttribute("data-name", (doll.getAttribute("aria-label") || "").replace(/^Chat with /, ""));
  doll.addEventListener("click", function () { if (isOpen()) closePanel(false); else openPanel(); });
  panel.querySelector("[data-dc-close]").addEventListener("click", function () { closePanel(true); });
  root.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) { e.preventDefault(); closePanel(true); }
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = input.value;
    if (!t.trim() || busy) return;
    input.value = "";
    ask(t);
  });
  doll.addEventListener("mouseenter", function () { loadData(); });
  doll.addEventListener("focus", function () { loadData(); });

  /* ------------------------------------------------- doll moves and bubble */

  // Moves: some swap in a pose picture of the doll (images/assistant/pose-<name>.webp) for a moment,
  // all of them add a motion class from dollchat.css, some send up a small floater.
  var MOVES = {
    wave:      { pose: "wave",      motion: "sway",   ms: 1900 },
    celebrate: { pose: "celebrate", motion: "jump2",  ms: 2000, fx: "spark" },
    highfive:  { pose: "highfive",  motion: "lean",   ms: 1800, fx: "!" },
    laugh:     { pose: "laugh",     motion: "shake",  ms: 2000, fx: "ha" },
    think:     { pose: "think",     motion: "tilt",   ms: 2300, fx: "?" },
    hop:       { motion: "hop" },
    stretch:   { motion: "stretch" },
    look:      { motion: "look" },
    nod:       { motion: "nod" },
    spin:      { motion: "spin" },
    hum:       { motion: "hum", fx: "notes" }
  };
  var IDLE_MOVES = ["celebrate", "highfive", "laugh", "wave", "think", "hop", "stretch", "look", "hum"];
  var motionClasses = Object.keys(MOVES).map(function (k) { return "dc-" + MOVES[k].motion; });
  var currentMotion = null;
  var answered = 0;

  var img = body.querySelector("img");
  var idleSrc = img.getAttribute("src");
  var poseBase = doll.getAttribute("data-poses") || "";
  var poseTimer = null;
  var held = false;
  function poseSrc(name) { return poseBase + name + ".webp"; }
  function setPose(name) { img.src = name ? poseSrc(name) : idleSrc; }
  img.addEventListener("error", function () { if (img.getAttribute("src") !== idleSrc) img.src = idleSrc; });
  function showPose(name, ms) {
    if (!poseBase || held) return;
    clearTimeout(poseTimer);
    setPose(name);
    poseTimer = setTimeout(function () { if (!held) setPose(null); }, ms);
  }
  function holdPose(name) { if (!poseBase) return; clearTimeout(poseTimer); held = true; setPose(name); }
  function releasePose() { held = false; setPose(null); }
  function preloadPoses() {
    if (!poseBase) return;
    ["wave", "celebrate", "highfive", "laugh", "think"].forEach(function (n) { var i = new Image(); i.src = poseSrc(n); });
  }
  window.addEventListener("load", function () { setTimeout(preloadPoses, 1500); });

  function setAction(name, on) {
    if (reduceMotion) return;
    doll.classList.toggle("dc-" + name, !!on);
  }

  function doAction(name) {
    var m = MOVES[name];
    if (!m || doll.classList.contains("dc-talk") || held) return;
    if (m.pose) showPose(m.pose, m.ms);
    if (reduceMotion) return;
    motionClasses.forEach(function (c) { doll.classList.remove(c); });
    void body.offsetWidth; // restart the animation
    doll.classList.add("dc-" + m.motion);
    currentMotion = m.motion;
    if (m.fx === "notes") emitNotes();
    else if (m.fx === "spark") emit("", 4, SPARK);
    else if (m.fx === "ha") emit("ha", 2);
    else if (m.fx) emit(m.fx, 1);
  }
  body.addEventListener("animationend", function (e) {
    if (e.target !== body || !currentMotion) return;
    doll.classList.remove("dc-" + currentMotion);
    currentMotion = null;
  });
  doll.addEventListener("mouseenter", function () { if (!isOpen() && !busy && !sleeping) doAction("wave"); });

  var SPARK = '<svg viewBox="0 0 16 16"><path d="M8 0.8l1.7 5.5 5.5 1.7-5.5 1.7L8 15.2l-1.7-5.5L0.8 8l5.5-1.7z"/></svg>';
  var NOTE = '<svg viewBox="0 0 16 16"><path d="M11 1.5v8.3a2.6 2.6 0 1 1-1.4-2.3V4.2L6 5.1v6.2a2.6 2.6 0 1 1-1.4-2.3V3.4z"/></svg>';
  function emit(text, count, html) {
    if (reduceMotion) return;
    for (var i = 0; i < count; i++) {
      (function (i) {
        setTimeout(function () {
          var s = el("span");
          if (html) s.innerHTML = html; else s.textContent = text;
          s.style.setProperty("--dx", (8 + Math.random() * 16) + "px");
          s.style.left = (52 + Math.random() * 14) + "%";
          s.style.fontSize = (11 + Math.random() * 5) + "px";
          fx.appendChild(s);
          setTimeout(function () { s.remove(); }, 2300);
        }, i * 450);
      })(i);
    }
  }
  function emitNotes() { emit("", 3, NOTE); }

  // The small speech bubble always sits next to the doll while the chat is closed (CSS hides it while the
  // doll is tucked against the edge on phones). Clicking it opens the chat, like clicking the doll.
  var TAGLINE = doll.getAttribute("data-tagline") || "";
  function showTagline() {
    if (isOpen() || !TAGLINE) return;
    bubble.textContent = TAGLINE;
    bubble.hidden = false;
  }
  function hideBubble() { bubble.hidden = true; }
  bubble.setAttribute("aria-hidden", "true"); // the doll button already says this to screen readers
  bubble.addEventListener("click", openPanel);
  bubble.addEventListener("mouseenter", function () { loadData(); });

  // Say hello: a wave on the first page of a visit, a hop on later pages; the bubble pops in with it.
  var greeted = !!store.get("dc-greeted");
  setTimeout(function () {
    if (isOpen()) return;
    showTagline();
    doAction(greeted ? "hop" : "wave");
    store.set("dc-greeted", "1");
  }, greeted ? 600 : 1200);

  // Idle: a small move every few seconds; falls asleep when the visitor has been still for a while.
  var lastActivity = Date.now();
  var sleeping = false;
  var idleTimer = null;
  var zzzTimer = null;
  var lastIdle = "";

  function scheduleIdle() {
    clearTimeout(idleTimer);
    if (reduceMotion) return;
    idleTimer = setTimeout(idleTick, 7000 + Math.random() * 7000);
  }
  function idleTick() {
    if (document.hidden || busy || root.classList.contains("is-tucked")) return scheduleIdle();
    if (!isOpen() && Date.now() - lastActivity > 45000) { goSleep(); return; }
    var choices = IDLE_MOVES.filter(function (a) { return a !== lastIdle; });
    var a = choices[Math.floor(Math.random() * choices.length)];
    lastIdle = a;
    doAction(a);
    scheduleIdle();
  }
  function goSleep() {
    if (sleeping || reduceMotion) return;
    sleeping = true;
    doll.classList.add("is-sleep");
    emit("z", 1);
    zzzTimer = setInterval(function () { if (!document.hidden) emit("z", 2); }, 2600);
  }
  function wake() {
    if (!sleeping) return;
    sleeping = false;
    doll.classList.remove("is-sleep");
    clearInterval(zzzTimer);
    fx.textContent = "";
    doAction("hop");
    scheduleIdle();
  }
  var lastMove = 0;
  function activity() {
    var now = Date.now();
    if (now - lastMove < 400) return;
    lastMove = now;
    lastActivity = now;
    if (sleeping) wake();
  }
  ["mousemove", "keydown", "pointerdown", "touchstart", "wheel"].forEach(function (ev) {
    window.addEventListener(ev, activity, { passive: true });
  });
  scheduleIdle();

  // Phones: tuck the doll against the edge while the visitor scrolls down to read, bring it back on scroll up.
  var lastY = window.scrollY;
  window.addEventListener("scroll", function () {
    activity();
    var y = window.scrollY;
    if (!isNarrow() || isOpen()) { lastY = y; return; }
    if (y > lastY + 6 && y > 80) root.classList.add("is-tucked");
    else if (y < lastY - 6) root.classList.remove("is-tucked");
    lastY = y;
  }, { passive: true });
})();
