import { findPlaces } from './findPlaces';

const answer = (features: unknown[] = []) => ({ ok: true, json: async () => ({ features }) });
const photon = jest.fn();
const signal = () => new AbortController().signal;

beforeEach(() => {
  photon.mockReset().mockResolvedValue(answer());
  globalThis.fetch = photon;
});

test('Photon only gets the words, safely packed into the address', async () => {
  await findPlaces('café & bar, Zürich?', signal());
  expect(photon).toHaveBeenCalledTimes(1);
  const [address, options] = photon.mock.calls[0];
  expect(address).toBe(
    'https://photon.komoot.io/api/?q=caf%C3%A9%20%26%20bar%2C%20Z%C3%BCrich%3F&limit=12&lang=en',
  );
  expect(Object.keys(options)).toEqual(['signal']);
});

test('asking the same thing twice only bothers the server once', async () => {
  await findPlaces('tile museum', signal());
  await findPlaces('tile museum', signal());
  expect(photon).toHaveBeenCalledTimes(1);
});

test('a busy or broken server is an error, and trying again asks again', async () => {
  photon.mockResolvedValueOnce({ ok: false, status: 429 });
  await expect(findPlaces('castle', signal())).rejects.toMatchObject({
    problem: 'refused',
    code: 429,
  });
  await expect(findPlaces('castle', signal())).resolves.toEqual([]);
});

test('it can tell no connection from an answer that makes no sense', async () => {
  const problemWith = (words: string) =>
    findPlaces(words, signal()).catch((error: { problem: string }) => error.problem);
  photon.mockRejectedValueOnce(new TypeError('Load failed'));
  expect(await problemWith('no signal')).toBe('unreachable');
  photon.mockResolvedValueOnce({ ok: true, json: async () => JSON.parse('<html>') });
  expect(await problemWith('a web page')).toBe('unreadable');
  photon.mockResolvedValueOnce({ ok: true, json: async () => ({ message: 'hello' }) });
  expect(await problemWith('not a list')).toBe('unreadable');
});

test('it stops waiting after ten seconds, or when someone cancels', async () => {
  jest.useFakeTimers();
  photon.mockImplementation(
    (_address, { signal: inside }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) =>
        inside.addEventListener('abort', () => reject(new Error('stopped'))),
      ),
  );
  const slow = findPlaces('slow', signal());
  jest.advanceTimersByTime(10_000);
  await expect(slow).rejects.toMatchObject({ problem: 'slow' });

  const person = new AbortController();
  const cancelled = findPlaces('cancelled', person.signal);
  person.abort();
  await expect(cancelled).rejects.toThrow();
  jest.useRealTimers();
});
