type Files = { readFileSync: (path: string, encoding: 'utf8') => string };
const code = jest.requireActual<Files>('fs').readFileSync('src/offline/serviceWorker.js', 'utf8');
const SITE = 'https://trvlin.test';

type Answer = { ok: boolean; status: number; redirected: boolean; type: string; body: string };
type Request = { url: string; method: string; mode: string };

const answer = (body: string, more: Partial<Answer> = {}) => {
  const { type = 'text/javascript', ...rest } = more;
  const headers = { get: () => type };
  return { ok: true, status: 200, redirected: false, body, headers, ...rest };
};
const pathOf = (from: string | Request) =>
  new URL(typeof from === 'string' ? from : from.url, SITE).pathname;

/** A phone with a pretend cache and a pretend site, so nothing here needs a browser. */
function phone() {
  const copies = new Map<string, Map<string, unknown>>();
  const open = async (name: string) => {
    const copy = copies.get(name) ?? new Map<string, unknown>();
    copies.set(name, copy);
    return {
      put: async (path: string, response: unknown) => void copy.set(pathOf(path), response),
      match: async (path: string) => copy.get(pathOf(path)),
    };
  };
  const caches = {
    open,
    keys: async () => [...copies.keys()],
    delete: async (name: string) => copies.delete(name),
    match: async (path: string) =>
      [...copies.values()].map((copy) => copy.get(pathOf(path))).find(Boolean),
  };
  const site = { answer: async (path: string): Promise<unknown> => answer(`site ${path}`) };

  /** Starts one version of the app's service worker, like the browser does after an update. */
  function start(version: string, files: string[]) {
    const listeners: Record<string, (event: object) => void> = {};
    const self = {
      location: { origin: SITE },
      addEventListener: (name: string, listener: (event: object) => void) =>
        (listeners[name] = listener),
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    };
    const Page = function (this: object, body: string) {
      Object.assign(this, answer(body, { type: 'text/html' }));
    };
    new Function('self', 'caches', 'fetch', 'Response', 'COPY', code)(
      self,
      caches,
      (from: string | Request) => site.answer(pathOf(from)),
      Page,
      { version, page: `kept page ${version}`, files },
    );
    const wait = (name: string) =>
      new Promise((resolve, reject) =>
        listeners[name]({ waitUntil: (work: Promise<void>) => work.then(resolve, reject) }),
      );
    return {
      install: () => wait('install'),
      activate: () => wait('activate'),
      /** What the page gets for a request, or null if the service worker stays out of it. */
      ask(url: string, mode = 'cors', method = 'GET') {
        let given: Promise<{ body: string }> | null = null;
        const request = { url: new URL(url, SITE).href, method, mode };
        listeners.fetch({ request, respondWith: (it: typeof given) => (given = it) });
        return given as Promise<{ body: string }> | null;
      },
    };
  }
  return { copies, site, start };
}

const CODE = '/_expo/static/js/entry-1.js';
const FILES = [CODE, '/icon-192.png'];
const offline = async () => {
  throw new Error('offline');
};

async function installed() {
  const it = phone();
  const worker = it.start('1', FILES);
  await worker.install();
  await worker.activate();
  return { ...it, worker };
}

test('without a connection, any page and its files come from the copy', async () => {
  const { site, worker } = await installed();
  site.answer = offline;
  expect((await worker.ask('/trip/abc/map?day=2', 'navigate'))?.body).toBe('kept page 1');
  expect((await worker.ask(CODE))?.body).toBe(`site ${CODE}`);
  expect((await worker.ask('/icon-192.png'))?.body).toBe('site /icon-192.png');
});

test('with a connection, the page is always the newest one', async () => {
  const { site, worker } = await installed();
  site.answer = async () => answer('page 2');
  expect((await worker.ask('/', 'navigate'))?.body).toBe('page 2');
});

test('a weak connection or a broken site opens the copy too', async () => {
  const { site, worker } = await installed();
  site.answer = async () => answer('sorry', { ok: false, status: 503 });
  expect((await worker.ask('/', 'navigate'))?.body).toBe('kept page 1');

  jest.useFakeTimers();
  site.answer = () => new Promise(() => {});
  const opening = worker.ask('/', 'navigate');
  await jest.advanceTimersByTimeAsync(3000);
  jest.useRealTimers();
  expect((await opening)?.body).toBe('kept page 1');
});

test('the map, the search and anything it sends are left alone', async () => {
  const { worker } = await installed();
  expect(worker.ask('https://tiles.openfreemap.org/planet')).toBeNull();
  expect(worker.ask('/', 'cors', 'POST')).toBeNull();
  expect(worker.ask('/not-ours.js')).toBeNull();
});

test.each([
  ['is missing', { ok: false, status: 404 }],
  ['turns out to be the page', { type: 'text/html; charset=utf-8' }],
  ['leads to a login', { redirected: true }],
])('if a file of a new version %s, the copy from before stays', async (_, problem) => {
  const { site, start, worker } = await installed();
  site.answer = async (path) => answer('?', path.includes('entry-2') ? problem : {});
  const next = start('2', ['/_expo/static/js/entry-2.js']);
  await expect(next.install()).rejects.toThrow("Couldn't keep");
  site.answer = offline;
  expect((await worker.ask('/', 'navigate'))?.body).toBe('kept page 1');
  expect((await worker.ask(CODE))?.body).toBe(`site ${CODE}`);
});

test('a file without a fingerprint comes from the newest copy, whatever its address ends with', async () => {
  const { site, start } = await installed();
  site.answer = async (path) => answer(`newer ${path}`);
  const next = start('2', FILES);
  await next.install();
  await next.activate();
  site.answer = offline;
  expect((await next.ask('/icon-192.png?v=6.23.1'))?.body).toBe('newer /icon-192.png');
});

test('it keeps the last two versions, and downloads only what changed', async () => {
  const { copies, site, start } = await installed();
  const asked: string[] = [];
  site.answer = async (path) => {
    asked.push(path);
    return answer(`site ${path}`);
  };
  for (const version of ['2', '3']) {
    const next = start(version, [CODE, `/_expo/static/js/map-${version}.js`]);
    await next.install();
    await next.activate();
  }
  expect([...copies.keys()]).toEqual(['trvlin-2', 'trvlin-3']);
  expect(asked).toEqual(['/_expo/static/js/map-2.js', '/_expo/static/js/map-3.js']);
});
