/*
 * Keeps a copy of the app on the phone, so trips open without a connection. The browser
 * runs this file by itself, next to the page, and asks it for everything the page loads.
 *
 * `scripts/makeOfflineCopy.mjs` puts one line above this when the site is built:
 * `COPY`, with the page itself, a list of the files it needs, and a version made from both.
 */
/* global COPY */

const NAME = `trvlin-${COPY.version}`;
/** On a weak connection, open the copy after this long, in milliseconds. */
const PATIENCE = 3000;
/** Files with a fingerprint in their name never change, so a kept one is always right. */
const NEVER_CHANGES = /^\/(_expo\/static|assets)\//;

self.addEventListener('install', (event) => {
  event.waitUntil(keepCopy().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(removeOldCopies().then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  // The map and the search look after themselves.
  if (request.method !== 'GET' || origin !== self.location.origin) return;

  if (request.mode === 'navigate') event.respondWith(openPage(request));
  else if (NEVER_CHANGES.test(pathname)) event.respondWith(keptFirst(request));
  else if (COPY.files.includes(pathname)) event.respondWith(newestFirst(request, pathname));
});

/** All or nothing: if one file doesn't arrive, the copy from before stays in use. */
async function keepCopy() {
  const copy = await caches.open(NAME);
  await copy.put(
    '/',
    new Response(COPY.page, { headers: { 'content-type': 'text/html; charset=utf-8' } }),
  );
  await Promise.all(
    COPY.files.map(async (path) => {
      const kept = NEVER_CHANGES.test(path) && (await caches.match(path));
      if (kept) return copy.put(path, kept);
      const response = await fetch(path, {
        cache: NEVER_CHANGES.test(path) ? 'default' : 'no-cache',
      });
      // The site answers with its page when it doesn't have a file, or with a login.
      const isPage = (response.headers.get('content-type') ?? '').includes('text/html');
      if (!response.ok || response.redirected || isPage) throw new Error(`Couldn't keep ${path}`);
      return copy.put(path, response);
    }),
  );
}

/** Keeps the version before this one too, for a page that's still open on it. */
async function removeOldCopies() {
  const others = (await caches.keys()).filter(
    (name) => name.startsWith('trvlin-') && name !== NAME,
  );
  await Promise.all(others.slice(0, -1).map((name) => caches.delete(name)));
}

/** The newest version if the site answers in time, and otherwise the copy. */
async function openPage(request) {
  const copy = () => caches.open(NAME).then((kept) => kept.match('/'));
  let timer;
  const tooSlow = new Promise((resolve) => {
    timer = setTimeout(() => resolve(copy()), PATIENCE);
  });
  const fromSite = fetch(request).then(async (response) =>
    response.status >= 500 ? ((await copy()) ?? response) : response,
  );
  try {
    return (await Promise.race([fromSite, tooSlow])) ?? (await fromSite);
  } catch (error) {
    const kept = await copy();
    if (kept) return kept;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function keptFirst(request) {
  return (await caches.match(request.url)) ?? fetch(request);
}

/** From this version's own copy, whatever comes after a `?`, so it always fits the page. */
async function newestFirst(request, path) {
  try {
    return await fetch(request);
  } catch (error) {
    const kept = await caches.open(NAME).then((copy) => copy.match(path));
    if (kept) return kept;
    throw error;
  }
}
