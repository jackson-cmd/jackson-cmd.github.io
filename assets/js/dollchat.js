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

  function scoreEntry(e, q) {
    var s = 0, k;
    for (k in e.kw) if (q[k]) s += 1;
    for (k in e.ph) if (q[k]) s += 0.5;
    return s;
  }
  function keywordMatch(text, among) {
    var q = stemSet(words(text), false);
    var best = null, bestScore = 0;
    (among || data.faq).forEach(function (e) {
      var s = scoreEntry(e, q);
      if (s > bestScore) { bestScore = s; best = e; }
    });
    return { entry: best, score: bestScore };
  }

  // A link on the page that points to a page an FAQ entry links to: pick that entry (by the link text when several do).
  function normPath(u) {
    try {
      var x = new URL(u, location.href);
      if (x.origin !== location.origin) return null;
      var p = x.pathname.replace(/index\.html$/, "");
      return p.length > 1 ? p.replace(/\/$/, "") : p;
    } catch (e) { return null; }
  }
  function entryForUrl(href, label) {
    var path = normPath(href);
    if (!path || /^#/.test(href)) return null;
    var cands = data.faq.filter(function (e) {
      return (e.links || []).some(function (l) { return normPath(l.url) === path; });
    });
    if (!cands.length) return null;
    var kw = keywordMatch(label || "", cands);
    if (kw.entry && kw.score > 0) return kw.entry;
    var first = cands.filter(function (e) { return normPath(e.links[0].url) === path; });
    return first[0] || cands[0];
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

  // "Ask me about this": answer from the FAQ when the hovered link or heading matches an entry,
  // otherwise quote the visible text of that part of the page. Nothing else is ever said.
  async function resolveContext(ctx) {
    if (ctx.href) { var byUrl = entryForUrl(ctx.href, ctx.label); if (byUrl) return { kind: "faq", entry: byUrl }; }
    if (ctx.label && (ctx.kind === "link" || ctx.kind === "heading")) {
      var aiId = await aiPick(ctx.label);
      if (aiId && aiId !== "none") return { kind: "faq", entry: data.byId[aiId] };
      var kw = keywordMatch(ctx.label);
      if (kw.entry && kw.score >= 2) return { kind: "faq", entry: kw.entry };
    }
    if (ctx.text) return { kind: "page", text: ctx.text, link: ctx.link || null };
    return { kind: "fallback", hint: null };
  }

  async function resolve(text, forcedId, ctx) {
    if (ctx) return resolveContext(ctx);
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
    if (res.kind === "page") return { text: "Here is what this part of the page says:\n\n" + res.text, links: res.link ? [res.link] : [] };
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

  async function ask(text, forcedId, ctx) {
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
      res = await resolve(text, forcedId, ctx);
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
      history.push(res.kind === "fallback" ? { r: "b", f: res.hint ? res.hint.id : "" }
        : res.kind === "page" ? { r: "b", p: res.text, l: res.link }
        : { r: "b", m: res.key || res.kind });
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
      else if (h.p) addBot({ kind: "page", text: h.p, link: h.l || null }, false);
      else if (h.f != null) addBot({ kind: "fallback", hint: data.byId[h.f] || null }, false);
      else if (h.m && data.messages[h.m]) addBot({ kind: "msg", key: h.m }, false);
      else if (h.m === "welcome") addBot({ kind: "welcome" }, false);
    });
    history = saved;
    return true;
  }

  var started = false;
  async function startChat(quick) {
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
      if (!quick) {           // opened from "Ask me about this": skip the typing so the answer comes right away
        var typing = addTyping();
        await sleep(reduceMotion ? 0 : 500);
        typing.remove();
      }
      await addBot({ kind: "welcome" }, !quick);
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

  function openPanel(quick) {
    endSceneNow();
    hideBubble();
    wake();
    panel.hidden = false;
    root.classList.add("is-open");
    root.classList.remove("is-tucked");
    doll.setAttribute("aria-expanded", "true");
    doll.setAttribute("aria-label", "Close chat with " + (doll.getAttribute("data-name") || "the doll"));
    var ready = startChat(quick);
    detectAI().then(setStatus);
    if (finePointer) setTimeout(function () { input.focus({ preventScroll: true }); }, 60);
    else setTimeout(function () { panel.querySelector(".dollchat__close").focus({ preventScroll: true }); }, 60);
    return ready;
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
  doll.addEventListener("click", function () {
    if (isOpen()) closePanel(false);
    else if (hint) askAboutHint();
    else openPanel();
  });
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
  bubble.addEventListener("click", function () { if (hint) askAboutHint(); else openPanel(); });
  bubble.addEventListener("mouseenter", function () { loadData(); });

  /* ---------------------------------------- "Ask me about this" on hover */
  // When the mouse rests on a link, heading, paragraph, list item or picture for a moment without clicking,
  // the bubble offers to explain it. Only visible page text is read; hidden notes are skipped.
  var HIDE_SEL = '.dollchat, [aria-hidden="true"], [data-nosnippet], .fn-ref, .visually-hidden, .sr-only, .screen-reader-text, script, style, noscript, template, [hidden]';
  var ZONE = "#main, .masthead";
  var DWELL_MS = 1300;
  var dwellEl = null, dwellTimer = null, hint = null, hintTimer = null, lastHintAt = 0, lastHintEl = null;

  function cleanText(el) {
    if (!el) return "";
    var c = el.cloneNode(true);
    if (c.querySelectorAll) c.querySelectorAll(HIDE_SEL).forEach(function (n) { n.remove(); });
    var t = (c.textContent || "").replace(/\s+/g, " ").trim();
    return BLOCKED.test(t) ? "" : t;
  }
  function trimText(t) {
    t = (t || "").replace(/\s+/g, " ").trim();
    if (t.length <= 460) return t;
    var cut = t.slice(0, 460), end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
    return end > 200 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "\u2026";
  }
  function visibleEl(el) {
    var r = el.getBoundingClientRect();
    if (r.width < 6 || r.height < 6) return false;
    var cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && parseFloat(cs.opacity) > 0.05;
  }
  function topicOf(t) {
    if (!t || t.nodeType !== 1 || !t.closest) return null;
    var preview = t.closest("a.pub-preview");   // publication thumbnail: offer the paper it belongs to
    if (preview) {
      var item = preview.closest(".archive__item");
      var title = item && item.querySelector(".archive__item-title a[href]");
      return title && visibleEl(title) ? title : null;
    }
    if (t.closest(HIDE_SEL) || !t.closest(ZONE)) return null;
    var el = t.closest("a[href]") || t.closest("h1, h2, h3, h4") || t.closest("figure") ||
      (t.tagName === "IMG" && t.alt ? t : null) || t.closest("li, td, blockquote, p");
    if (!el || el.closest(HIDE_SEL) || !el.closest(ZONE) || !visibleEl(el)) return null;
    return el;
  }
  function contextOf(el) {
    var kind = el.matches("a[href]") ? "link" : /^H[1-4]$/.test(el.tagName) ? "heading" : "block";
    var label = "", text = "", link = null, href = null;
    var pic = kind === "link" && !cleanText(el) ? el.querySelector("img[alt]") : null;
    if (pic) {                         // a picture wrapped in a link: explain the picture
      kind = "block";
      text = pic.getAttribute("alt") || "";
      href = null;
    } else if (kind === "link") {
      label = cleanText(el) || el.getAttribute("aria-label") || el.getAttribute("title") || "";
      href = el.getAttribute("href");   // as written in the page (relative), never the full local address
      var block = el.classList.contains("res-card") ? el : (el.closest("li, p, td, .archive__item") || el);
      text = cleanText(block);
      if (href && !/^(javascript|data):/i.test(href)) link = { label: "Open this link", url: href };
    } else if (kind === "heading") {
      label = cleanText(el);
      var parts = [label], n = el.nextElementSibling;
      while (n && !/^H[1-4]$/.test(n.tagName) && parts.join(" ").length < 460) {
        if (!n.matches(HIDE_SEL)) parts.push(n.tagName === "FIGURE" ? "" : cleanText(n));
        n = n.nextElementSibling;
      }
      text = parts.filter(Boolean).join(" ");
      if (el.id) link = { label: "Go to this section", url: "#" + el.id };
    } else if (el.tagName === "IMG") {
      text = el.alt || "";
    } else if (el.tagName === "FIGURE") {
      var cap = el.querySelector("figcaption"), pic = el.querySelector("img[alt], video[aria-label]");
      text = (cap && cleanText(cap)) || (pic && (pic.getAttribute("alt") || pic.getAttribute("aria-label"))) || "";
    } else {
      text = cleanText(el);
    }
    label = label.replace(/\s+/g, " ").trim();
    if (label.length > 46) label = label.slice(0, 44).replace(/\s+\S*$/, "") + "\u2026";
    text = trimText(text);
    if (BLOCKED.test(label)) label = "";
    if (BLOCKED.test(text)) text = "";
    return { kind: kind, label: label, text: text, href: href, link: link };
  }

  function unmark() { if (hint && hint.el) hint.el.classList.remove("dc-hint-target"); }
  function endHint() {
    clearTimeout(hintTimer);
    unmark();
    hint = null;
    bubble.classList.remove("is-hint");
    if (!isOpen()) showTagline();
  }
  function scheduleEndHint(ms) { clearTimeout(hintTimer); hintTimer = setTimeout(endHint, ms); }
  function showHint(el) {
    if (isOpen() || busy || !document.body.contains(el)) return;
    var now = Date.now();
    if (now - lastHintAt < 3500 || (el === lastHintEl && now - lastHintAt < 30000)) return;
    var ctx = contextOf(el);
    if (!ctx.label && !ctx.text) return;
    unmark();
    hint = { el: el, ctx: ctx };
    lastHintAt = now; lastHintEl = el;
    el.classList.add("dc-hint-target");
    bubble.textContent = ctx.label ? "Ask me about \u201c" + ctx.label + "\u201d" : "Ask me about this";
    bubble.classList.add("is-hint");
    bubble.hidden = false;
    root.classList.remove("is-tucked");
    wake();
    doAction("wave");
    loadData();
    scheduleEndHint(9000);
  }
  function askAboutHint() {
    var ctx = hint && hint.ctx;
    endHint();
    var ready = openPanel(!!ctx);
    if (!ctx) return;
    Promise.resolve(ready).then(function () {
      ask(ctx.label ? "Tell me about \u201c" + ctx.label + "\u201d" : "Tell me about this part of the page", null, ctx);
    });
  }
  bubble.addEventListener("mouseenter", function () { if (hint) clearTimeout(hintTimer); });
  bubble.addEventListener("mouseleave", function () { if (hint) scheduleEndHint(2500); });

  if (finePointer) {
    document.addEventListener("mousemove", function (e) {
      if (e.target && e.target.closest && e.target.closest(".dollchat")) {
        // on the bubble or the doll: keep the current offer, start nothing new
        clearTimeout(dwellTimer);
        dwellEl = null;
        if (hint) clearTimeout(hintTimer);
        return;
      }
      var t = isOpen() || busy ? null : topicOf(e.target);
      if (t === dwellEl) return;
      dwellEl = t;
      clearTimeout(dwellTimer);
      if (hint && hint.el !== t) scheduleEndHint(2200);
      if (t) dwellTimer = setTimeout(function () { showHint(t); }, DWELL_MS);
    }, { passive: true });
    ["mousedown", "keydown", "wheel"].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        if (e.target && e.target.closest && e.target.closest(".dollchat")) return;
        clearTimeout(dwellTimer);
        dwellEl = null;
      }, { passive: true });
    });
  }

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
    if (document.hidden || busy || scene.running || root.classList.contains("is-tucked")) return scheduleIdle();
    if (!isOpen() && !scenesOn() && Date.now() - lastActivity > 45000) { goSleep(); return; }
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
    if (scene.running && scene.onActivity) scene.onActivity();
  }
  ["mousemove", "keydown", "pointerdown", "touchstart", "wheel"].forEach(function (ev) {
    window.addEventListener(ev, activity, { passive: true });
  });
  scheduleIdle();

  /* ------------------------------------------- idle scenes (wide screens) */
  // After 5 s without mouse, keys or scrolling the doll leaves its corner and plays a short scene along the
  // bottom of the window, in turn: (1) runs left, right and left again, then sits down to rest at the bottom
  // left until the visitor moves; (2) rides a fire dragon and burns a rogue AI robot. Any click on the doll
  // or the dragon opens the chat. The stage never takes clicks anywhere else.
  var SCENE_BASE = doll.getAttribute("data-scenes") || "";
  var scene = { running: false, kind: null, onActivity: null, lastEnd: 0, count: 0, actors: [], timers: [] };
  var stage = null;
  // Sizes at the desktop doll size (96 x 160); measure() scales them to the doll's real box (smaller on phones).
  var DW = 96, DH = 160, GAP = 12, K = 1;
  var DRAGON = { w: 210, h: 140 };    // dragon with rider, facing left
  var FIRE = { w: 212, h: 140 };      // same dragon breathing fire; right edges line up with DRAGON, flames start at its left edge
  var BOT = { w: 92, h: 92 };         // rogue AI robot, facing right
  function measure() {
    var cs = getComputedStyle(doll), rs = getComputedStyle(root);
    DW = parseFloat(cs.width) || 96; DH = parseFloat(cs.height) || 160;
    GAP = parseFloat(rs.bottom) || 12;
    K = DH / 160;
    DRAGON = { w: Math.round(210 * K), h: Math.round(140 * K) };
    FIRE = { w: Math.round(212 * K), h: Math.round(140 * K) };
    BOT = { w: Math.round(92 * K), h: Math.round(92 * K) };
  }
  var INTERRUPT = { interrupted: true };

  function scenesOn() {
    return !!SCENE_BASE && !reduceMotion && innerWidth >= 300;
  }
  function sceneSrc(n) { return SCENE_BASE + n + ".webp"; }
  function preloadScenes() {
    if (!scenesOn()) return;
    ["run1", "run2", "rest", "dragon", "dragon-fire", "rogue", "rogue-burnt"].forEach(function (n) { var i = new Image(); i.src = sceneSrc(n); });
  }
  window.addEventListener("load", function () { setTimeout(preloadScenes, 3000); });

  function makeStage() {
    if (stage) return stage;
    stage = el("div", "dollstage");
    stage.setAttribute("aria-hidden", "true");
    document.body.appendChild(stage);
    return stage;
  }
  function actor(src, w, h, cls) {
    var a = el("div", "dollstage__actor" + (cls ? " " + cls : ""));
    var flip = el("div", "dollstage__flip"), bob = el("div", "dollstage__bob"), im = el("img");
    im.src = src; im.alt = ""; im.draggable = false;
    bob.appendChild(im); flip.appendChild(bob); a.appendChild(flip);
    a._img = im; a._x = 0;
    size(a, w, h);
    makeStage().appendChild(a);
    scene.actors.push(a);
    return a;
  }
  function size(a, w, h) { a.style.width = w + "px"; a.style.height = h + "px"; a.style.bottom = (a.classList.contains("is-flying") ? GAP + Math.round(40 * K) : GAP) + "px"; a._w = w; a._h = h; }
  function place(a, x) { a._x = x; a.style.transform = "translateX(" + Math.round(x) + "px)"; }
  function glide(a, toX, pxPerSec, easing) {
    var from = a._x, ms = Math.max(150, Math.abs(toX - from) / pxPerSec * 1000);
    var anim = a.animate([{ transform: "translateX(" + from + "px)" }, { transform: "translateX(" + toX + "px)" }],
                         { duration: ms, easing: easing || "linear", fill: "forwards" });
    a._anim = anim;
    return anim.finished.then(function () { place(a, toX); anim.cancel(); a._anim = null; },
                              function () { throw INTERRUPT; });
  }
  function stopAt(a) {                 // freeze an actor where it is now
    if (!a._anim) return;
    var m = new DOMMatrixReadOnly(getComputedStyle(a).transform);
    var x = m.m41;
    a._anim.cancel(); a._anim = null;
    place(a, x);
  }
  function wait(ms) {
    return new Promise(function (r) { scene.timers.push(setTimeout(r, ms)); });
  }
  function puff(x, y, text, cls) {
    var s = el("span", cls || "dollstage__puff", text || null);
    s.style.left = x + "px"; s.style.bottom = y + "px";
    s.style.setProperty("--dx", (Math.random() * 30 - 15) + "px");
    makeStage().appendChild(s);
    setTimeout(function () { s.remove(); }, 1800);
  }
  function setAway(on) { root.classList.toggle("is-away", on); if (on) hideBubble(); }
  function clickToChat(a) {
    a.classList.add("is-clickable");
    a.addEventListener("click", function () { endSceneNow(); openPanel(); });
  }
  function endSceneNow() {
    if (!scene.running) return;
    scene.timers.forEach(clearTimeout); scene.timers = [];
    scene.actors.forEach(function (a) { if (a._anim) a._anim.cancel(); if (a._frames) clearInterval(a._frames); a.remove(); });
    scene.actors = [];
    scene.running = false; scene.onActivity = null; scene.lastEnd = Date.now();
    setAway(false);
    if (!isOpen()) showTagline();
  }
  function finishScene() {
    scene.actors.forEach(function (a) { if (a._frames) clearInterval(a._frames); a.remove(); });
    scene.actors = []; scene.timers = [];
    scene.running = false; scene.onActivity = null; scene.lastEnd = Date.now();
    setAway(false);
    showTagline();
  }
  function homeX() { return innerWidth - (parseFloat(getComputedStyle(root).right) || 16) - DW; }
  function speed(desktop) { return Math.max(150, desktop * Math.min(1, innerWidth / 1280) * 1.25); }

  function runFrames(a, on) {
    if (a._frames) { clearInterval(a._frames); a._frames = null; }
    a.classList.toggle("is-running", on);
    if (!on) return;
    var f = 1;
    a._img.src = sceneSrc("run1");
    a._frames = setInterval(function () { f = 3 - f; a._img.src = sceneSrc("run" + f); }, 150);
  }
  function runTo(a, x, pxPerSec) {
    a.classList.toggle("is-left", x < a._x);
    return glide(a, x, pxPerSec || speed(300));
  }

  async function runScene() {
    var r = actor(sceneSrc("run1"), DW, DH, "is-doll");
    place(r, homeX());
    clickToChat(r);
    setAway(true);
    var interrupted = false;
    scene.onActivity = function () { if (!interrupted) { interrupted = true; stopAt(r); } };
    try {
      runFrames(r, true);
      await runTo(r, 8);
      await runTo(r, homeX());
      await runTo(r, 8);
      // rest at the bottom left until the visitor moves
      runFrames(r, false);
      r.classList.remove("is-left");
      r._img.src = sceneSrc("rest");
      r.classList.add("is-resting");
      var z = setInterval(function () { puff(r._x + DW * 0.62, GAP + DH * 0.3, "z", "dollstage__z"); }, 1800);
      scene.timers.push(z);
      await new Promise(function (resolve) { scene.onActivity = resolve; });
      clearInterval(z);
      r.classList.remove("is-resting");
      doAction("hop");
    } catch (e) {
      if (e !== INTERRUPT) throw e;
    }
    // back to the corner
    scene.onActivity = null;
    runFrames(r, true);
    await runTo(r, homeX(), speed(520)).catch(function () {});
    runFrames(r, false);
    finishScene();
    doAction("wave");
  }

  async function dragonScene() {
    var W = innerWidth;
    var d = actor(sceneSrc("dragon"), DRAGON.w, DRAGON.h, "is-flying");
    var bot = actor(sceneSrc("rogue"), BOT.w, BOT.h, "is-walking");
    clickToChat(d);
    scene.onActivity = null;             // short scene: let it finish
    var dragonStop = Math.round(W * 0.56);
    // the fire frame is wider to the left; the robot stands where the flames end
    var fireLeft = dragonStop + DRAGON.w - FIRE.w;
    var botStop = Math.round(fireLeft + 6 - BOT.w * 0.8);   // the robot's front just inside the flames
    place(d, W + 20); place(bot, -BOT.w - 10);
    setAway(true);
    puff(homeX() + DW / 2, GAP + DH * 0.7, "!", "dollstage__z");
    var walk = glide(bot, botStop, speed(150));
    await wait(900);
    await glide(d, dragonStop, speed(420), "ease-out");
    await walk;
    bot.classList.remove("is-walking");
    puff(botStop + BOT.w * 0.6, GAP + BOT.h + 6, "!", "dollstage__z");
    await wait(500);
    // fire
    size(d, FIRE.w, FIRE.h); place(d, dragonStop + DRAGON.w - FIRE.w);
    d._img.src = sceneSrc("dragon-fire");
    d.classList.add("is-firing");
    await wait(450);
    bot._img.src = sceneSrc("rogue-burnt");
    bot.classList.add("is-hit");
    for (var i = 0; i < 6; i++) scene.timers.push(setTimeout(function () { puff(botStop + BOT.w * (0.3 + Math.random() * 0.4), GAP + BOT.h * 0.8); }, i * 220));
    await wait(1000);
    d.classList.remove("is-firing");
    size(d, DRAGON.w, DRAGON.h); place(d, dragonStop);
    d._img.src = sceneSrc("dragon");
    bot.classList.add("is-down");
    await wait(900);
    bot.remove();
    // fly back to the corner and land
    d.classList.add("is-left");          // the dragon art faces left; flip to face right on the way home
    await glide(d, homeX() + DW - DRAGON.w, speed(360), "ease-in-out");
    d.classList.add("is-landing");
    await wait(350);
    finishScene();
    doAction("celebrate");
  }

  function playScene(kind) {
    root.classList.remove("is-tucked");
    measure();
    scene.running = true; scene.kind = kind; scene.count += 1;
    lastIdle = "";
    var p = kind === "run" ? runScene() : dragonScene();
    p.catch(function () { endSceneNow(); });
  }
  setInterval(function () {
    if (scene.running || !scenesOn() || document.hidden || isOpen() || busy || hint || sleeping) return;
    if (Date.now() - lastActivity < 5000 || Date.now() - scene.lastEnd < 12000) return;
    playScene(scene.count % 2 === 0 ? "run" : "dragon");
  }, 1000);
  var lastW = innerWidth;   // phones resize the height while the address bar slides; only a new width ends a scene
  window.addEventListener("resize", function () { if (innerWidth !== lastW) { lastW = innerWidth; if (scene.running) endSceneNow(); } });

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
