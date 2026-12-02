---
layout: none
permalink: /sw.js
sitemap: false
---
// Network-first service worker.
// Every same-origin request goes to the network first (revalidated, so a new
// deploy shows up right away); the cache is only a fallback for when the
// visitor is offline. Each site build changes VERSION below, so the browser
// sees a new worker, installs it, and it takes over immediately.
const VERSION = "{{ site.time | date: '%s' }}";
const CACHE = "site-" + VERSION;
const OFFLINE_FALLBACK = "/";

// Top-level paths built from this repository. Other repositories' GitHub Pages
// sites live under this origin too (jackson-cmd.github.io/<repo>/); requests
// to those are left alone so their own pages, manifests and workers work.
{%- assign own = "" | split: "" -%}
{%- for p in site.html_pages -%}{%- assign seg = p.url | split: "/" | slice: 1 | first -%}{%- if seg -%}{%- assign own = own | push: seg -%}{%- endif -%}{%- endfor -%}
{%- for p in site.pages -%}{%- assign seg = p.url | split: "/" | slice: 1 | first -%}{%- if seg -%}{%- assign own = own | push: seg -%}{%- endif -%}{%- endfor -%}
{%- for f in site.static_files -%}{%- assign seg = f.path | split: "/" | slice: 1 | first -%}{%- if seg -%}{%- assign own = own | push: seg -%}{%- endif -%}{%- endfor -%}
{%- for c in site.collections -%}{%- for d in c.docs -%}{%- if d.output -%}{%- assign seg = d.url | split: "/" | slice: 1 | first -%}{%- if seg -%}{%- assign own = own | push: seg -%}{%- endif -%}{%- endif -%}{%- endfor -%}{%- endfor %}
const OWN = new Set({{ own | uniq | sort | jsonify }});

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_FALLBACK, { cache: "reload" })))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // CDNs etc. go straight to the network
  if (url.pathname === "/sw.js") return;
  const first = url.pathname.split("/")[1];
  if (first !== "" && !OWN.has(first)) return;

  event.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: "no-cache" });
      if (res.ok && res.type === "basic" && !res.redirected) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const cached = await caches.match(req);
      if (cached) return cached;
      if (req.mode === "navigate") {
        const home = await caches.match(OFFLINE_FALLBACK);
        if (home) return home;
      }
      throw err;
    }
  })());
});
