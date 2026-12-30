import { findPlaces } from './findPlaces';

const answer = (features: unknown[] = []) => ({ ok: true, json: async () => ({ features }) });
const nominatim = jest.fn();
const signal = () => new AbortController().signal;

/** Searches with a clock that skips ahead, so the tests don't have to wait. */
async function search(words: string) {
  const places = findPlaces(words, signal());
  // The test looks at a failure once the clock is done.
  places.catch(() => {});
  await jest.runAllTimersAsync();
  return places;
}

beforeEach(() => {
  jest.useFakeTimers();
  nominatim.mockReset().mockResolvedValue(answer());
  globalThis.fetch = nominatim;
});

afterEach(() => jest.useRealTimers());

test('Nominatim gets the words, safely packed into the address, and which site is asking', async () => {
  await search('café & bar, Zürich?');
  expect(nominatim).toHaveBeenCalledTimes(1);
  const [address, options] = nominatim.mock.calls[0];
  expect(address).toBe(
    'https://nominatim.openstreetmap.org/search?q=caf%C3%A9%20%26%20bar%2C%20Z%C3%BCrich%3F&format=geojson&addressdetails=1&limit=12&accept-language=en',
  );
  expect(options).toEqual({ signal: expect.anything(), referrerPolicy: 'origin' });
});

test('a search for a city says so, and isn’t mixed up with one for any place', async () => {
  const cities = findPlaces('porto', signal(), 'cities');
  await jest.runAllTimersAsync();
  await cities;
  await search('porto');
  const asked = nominatim.mock.calls.map(([address]) => address);
  expect(asked).toHaveLength(2);
  expect(asked[0]).toContain('?q=porto&featureType=city&');
  expect(asked[1]).not.toContain('featureType');
});

test('asking the same thing twice only bothers the server once', async () => {
  await search('tile museum');
  await search('tile museum');
  expect(nominatim).toHaveBeenCalledTimes(1);
});

test('a busy or broken server is an error, and trying again asks again', async () => {
  nominatim.mockResolvedValueOnce({ ok: false, status: 429 });
  await expect(search('castle')).rejects.toMatchObject({
    problem: 'refused',
    code: 429,
  });
  await expect(search('castle')).resolves.toEqual([]);
});

test('it can tell no connection from an answer that makes no sense', async () => {
  const problemWith = (words: string) =>
    search(words).catch((error: { problem: string }) => error.problem);
  nominatim.mockRejectedValueOnce(new TypeError('Load failed'));
  expect(await problemWith('no signal')).toBe('unreachable');
  nominatim.mockResolvedValueOnce({ ok: true, json: async () => JSON.parse('<html>') });
  expect(await problemWith('a web page')).toBe('unreadable');
  nominatim.mockResolvedValueOnce({ ok: true, json: async () => ({ message: 'hello' }) });
  expect(await problemWith('not a list')).toBe('unreadable');
});

test('it asks at most once a second, and skips a search that was cancelled while it waited', async () => {
  await search('first');
  const person = new AbortController();
  const cancelled = findPlaces('second', person.signal);
  const third = findPlaces('third', signal());
  await jest.advanceTimersByTimeAsync(990);
  expect(nominatim).toHaveBeenCalledTimes(1);
  person.abort();
  await Promise.all([expect(cancelled).rejects.toThrow(), jest.runAllTimersAsync()]);
  await third;
  expect(nominatim).toHaveBeenCalledTimes(2);
  expect(nominatim.mock.calls[1][0]).toContain('q=third');
});

test('it stops waiting after ten seconds, or when someone cancels', async () => {
  nominatim.mockImplementation(
    (_address, { signal: inside }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) =>
        inside.addEventListener('abort', () => reject(new Error('stopped'))),
      ),
  );
  await expect(search('slow')).rejects.toMatchObject({ problem: 'slow' });

  const person = new AbortController();
  const cancelled = findPlaces('cancelled', person.signal);
  await jest.advanceTimersByTimeAsync(2000);
  person.abort();
  await expect(cancelled).rejects.toMatchObject({ problem: 'unreachable' });
});
