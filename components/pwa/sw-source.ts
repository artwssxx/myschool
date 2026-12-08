// Исходный код service worker школы (отдаётся маршрутом /s/<slug>/install/sw.js).
// Почему не public/sw.js: на своих доменах школ middleware переписывает любые пути на /s/<slug>/…,
// поэтому файл из public/ там недоступен; маршрут под /s/<slug>/ работает и на поддомене, и на /s/<slug>.
//
// Что делает SW:
// - кэширует оболочку: статику Next (/_next/static — «сначала кэш»), логотип и манифест;
// - страницы кабинета (главная, расписание, домашка, оценки ученика и родителя, билеты на события)
//   открываются «сначала сеть», копия сохраняется; без сети отдаётся сохранённая копия;
// - если копии нет — страница «Нет интернета» со списком сохранённых страниц.

export interface SwOptions {
  version: string;
  /** Пути (от области SW, без ведущего «/»), которые сохраняем для офлайна: «app», «app/timetable»… */
  offlinePaths: string[];
  /** Пути, которые кладём в кэш при установке (стартовая страница). */
  precache: string[];
  labels: Record<string, string>;
  text: { title: string; body: string; saved: string; none: string; retry: string; updated: string };
  colors: { bg: string; surface: string; text: string; muted: string; pri: string; priInk: string; line: string };
  appName: string;
  lang: "ru" | "uz";
  months: string[];
}

export function serviceWorkerSource(o: SwOptions): string {
  const cfg = JSON.stringify(o);
  return `/* my.school service worker ${o.version} */
"use strict";
const CFG = ${cfg};
const SCOPE = new URL(self.registration.scope);
const BASE = SCOPE.pathname.replace(/\\/$/, "");
const SHELL = "ms-shell-" + CFG.version;
const PAGES = "ms-pages-v1";
const STATIC = "ms-static-v1";
const MAX_PAGES = 40;

const rel = (pathname) => pathname.slice(BASE.length).replace(/^\\//, "").replace(/\\/$/, "");
const savable = (url) => {
  const r = rel(url.pathname);
  if (CFG.offlinePaths.includes(r)) return true;
  return /^app\\/clubs\\/event\\/[^/]+$/.test(r);
};

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await Promise.all(
        CFG.precache.map(async (p) => {
          try {
            const res = await fetch(BASE + "/" + p, { credentials: "same-origin" });
            if (res.ok) await (await caches.open(PAGES)).put(BASE + "/" + p, stamp(res));
          } catch (e) {}
        }),
      );
      await cache.put(BASE + "/__offline", new Response("ok"));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith("ms-shell-") && k !== SHELL) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function stamp(res) {
  const headers = new Headers(res.headers);
  headers.set("x-ms-saved", String(Date.now()));
  return new Response(res.clone().body, { status: res.status, statusText: res.statusText, headers });
}

async function trim() {
  const cache = await caches.open(PAGES);
  const keys = await cache.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_PAGES))) await cache.delete(k);
}

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));
}

async function page(request) {
  const url = new URL(request.url);
  const keep = savable(url);
  const cache = await caches.open(PAGES);
  const cached = () => cache.match(url.origin + url.pathname).then((hit) => hit || cache.match(request, { ignoreSearch: true }));
  // Сеть; удачный ответ сохраняем (и тогда, когда пользователь уже получил копию из кэша).
  const net = fetch(request).then(async (res) => {
    if (keep && res.ok && res.type === "basic") {
      await cache.put(url.origin + url.pathname, stamp(res));
      trim();
    }
    return res;
  });
  net.catch(() => {});
  try {
    // Медленная сеть: через 5 секунд показываем сохранённую копию, если она есть, иначе ждём сеть дальше.
    return await Promise.race([net, timeout(5000)]);
  } catch (e) {
    const hit = await cached();
    if (hit) return hit;
    try {
      return await net;
    } catch (e2) {
      return offline();
    }
  }
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

async function offline() {
  const cache = await caches.open(PAGES);
  const keys = await cache.keys();
  const items = [];
  for (const k of keys) {
    const u = new URL(k.url);
    const r = rel(u.pathname);
    const label = CFG.labels[r] || (r.startsWith("app/clubs/event/") ? CFG.labels["event"] : null);
    if (!label) continue;
    const res = await cache.match(k);
    const t = Number(res && res.headers.get("x-ms-saved")) || 0;
    let when = "";
    if (t) {
      // Время по Ташкенту (UTC+5): «8 дек, 15:58» / «8-dek, 15:58».
      const d = new Date(t + 5 * 3600 * 1000);
      const pad = (n) => String(n).padStart(2, "0");
      const day = CFG.lang === "uz" ? d.getUTCDate() + "-" + CFG.months[d.getUTCMonth()] : d.getUTCDate() + " " + CFG.months[d.getUTCMonth()];
      when = day + ", " + pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes());
    }
    items.push('<li><a href="' + esc(u.pathname) + '"><b>' + esc(label) + '</b><span>' + esc(when ? CFG.text.updated + " " + when : "") + "</span></a></li>");
  }
  const c = CFG.colors;
  const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(CFG.appName) + '</title><style>' +
    "body{margin:0;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:" + c.bg + ";color:" + c.text + "}" +
    "main{max-width:520px;margin:0 auto;padding:48px 20px}h1{font-size:24px;margin:0 0 8px}p{color:" + c.muted + ";margin:0 0 24px}" +
    "h2{font-size:15px;margin:0 0 10px}ul{list-style:none;margin:0 0 24px;padding:0;display:grid;gap:8px}" +
    "a{display:flex;flex-direction:column;padding:12px 14px;border-radius:12px;background:" + c.surface + ";border:1px solid " + c.line + ";color:inherit;text-decoration:none;min-height:44px}" +
    "a span{font-size:13px;color:" + c.muted + "}button{min-height:44px;padding:0 18px;border:0;border-radius:12px;background:" + c.pri + ";color:" + c.priInk + ";font:inherit;font-weight:700}" +
    ".app{font-weight:800;color:" + c.pri + ";margin-bottom:24px}" +
    "</style></head><body><main><div class=app>" + esc(CFG.appName) + "</div><h1>" + esc(CFG.text.title) + "</h1><p>" + esc(CFG.text.body) + "</p>" +
    (items.length ? "<h2>" + esc(CFG.text.saved) + "</h2><ul>" + items.join("") + "</ul>" : "<p>" + esc(CFG.text.none) + "</p>") +
    '<button onclick="location.reload()">' + esc(CFG.text.retry) + "</button></main></body></html>";
  return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "x-ms-offline": "1" } });
}

async function cacheFirst(request, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  const fresh = fetch(request)
    .then((res) => {
      if (res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => hit);
  return hit || fresh;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Переходы внутри приложения (данные RSC) не трогаем: без сети Next сделает обычный переход, и его обслужит SW.
  if (req.headers.get("RSC") || url.searchParams.has("_rsc")) return;
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(req, STATIC));
    return;
  }
  if (/^\\/api\\/schools\\/[^/]+\\/logo\\.svg$/.test(url.pathname) || url.pathname.endsWith("/manifest.webmanifest") || url.pathname.startsWith(BASE + "/install/icon/")) {
    event.respondWith(staleWhileRevalidate(req, SHELL));
    return;
  }
  if (req.mode === "navigate" && (url.pathname === BASE || url.pathname.startsWith(BASE + "/"))) {
    event.respondWith(page(req));
  }
});
`;
}
