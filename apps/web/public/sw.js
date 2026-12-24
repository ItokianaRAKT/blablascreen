/* global self, caches, fetch, URL, Response */

// shortcut: old build files stay in the cache until this name changes; change it when they add up.
const CACHE = "app-v1";
const PAGES = ["/", "/sessions", "/settings"];
const FILES = ["/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

/** Whose answer lets Réglages show the account offline. */
const WHO_AM_I = "/api/auth/get-session";

const BUILD_FILE = /\/_next\/static\/[^"'\\\s)]+/g;

async function cacheFirst(request) {
  // Any cache: the page keeps the Malagasy voice in its own.
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && new URL(response.url).origin === self.location.origin) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

/** Keeps a page once all it needs is there, so that it never opens broken offline. */
async function savePage(path, response) {
  const files = new Set((await response.clone().text()).match(BUILD_FILE));
  await Promise.all(
    [...files].map(async (file) => {
      const answer = await cacheFirst(file);
      if (!answer.ok) throw new Error(`${file} answered ${answer.status}`);
      if (!file.includes(".css")) return;
      // The fonts are named relative to the style sheet.
      const css = await answer.text();
      const urls = [...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)]
        .map(([, url]) => new URL(url, new URL(file, self.location.origin)))
        .filter(({ pathname }) => pathname.startsWith("/_next/static/"));
      await Promise.all(urls.map(({ href }) => cacheFirst(href)));
    }),
  );
  const cache = await caches.open(CACHE);
  await cache.put(path, response);
}

async function networkFirst(event, key, save) {
  try {
    const response = await fetch(event.request);
    // A full disk or a lost connection must not break the page that is being shown.
    if (response.ok) event.waitUntil(save(response.clone()).catch(() => {}));
    return response;
  } catch {
    // The router then loads the whole page, which is there.
    return (await caches.match(key)) ?? Response.error();
  }
}

async function install() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES);
  for (const path of PAGES) {
    const response = await fetch(path, { cache: "no-cache" });
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    await savePage(path, response);
  }
  await self.skipWaiting();
}

async function activate() {
  // Not the Malagasy voice, which is in a cache with another name.
  const old = (await caches.keys()).filter((name) => name.startsWith("app-") && name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
  await self.clients.claim();
}

self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) => event.waitUntil(activate()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname, search } = new URL(request.url);
  if (request.method !== "GET") return;
  if (origin !== self.location.origin) {
    if (pathname.endsWith("/mgvoca.onnx")) event.respondWith(cacheFirst(request));
    return;
  }
  // IndexedDB already keeps what the other routes answer, and sign-out erases it from there.
  if (pathname.startsWith("/api/") && pathname !== WHO_AM_I) return;

  if (/^\/_next\/static\/|\.(png|svg)$/.test(pathname)) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === "navigate") {
    // The address only tells the page what to show, so one copy is enough.
    const save = async (response) => {
      if (PAGES.includes(pathname) && !search) await savePage(pathname, response);
    };
    event.respondWith(networkFirst(event, pathname, save));
  } else {
    const save = async (response) => (await caches.open(CACHE)).put(request, response);
    event.respondWith(networkFirst(event, request, save));
  }
});
