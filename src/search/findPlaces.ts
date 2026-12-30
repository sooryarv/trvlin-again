import { readPlaces } from './readPlaces';
import { SearchError } from './types';
import type { FoundPlace, Problem } from './types';

/** Longer than this and it's kinder to say so than to keep someone waiting. */
const PATIENCE = 10_000;
/** Nominatim's rules allow one search a second. */
const GAP = 1000;
let lastAsked = 0;

/** Answers we already have, until the app closes. The rules ask us not to repeat a search. */
const answers = new Map<string, FoundPlace[]>();

/**
 * Asks Nominatim, OpenStreetMap's own search. It gets the words and which site is
 * asking, never anything about the trip. Fails with a SearchError that says what
 * went wrong. The rules: https://operations.osmfoundation.org/policies/nominatim/
 */
export async function findPlaces(
  words: string,
  signal: AbortSignal,
  only?: 'cities',
): Promise<FoundPlace[]> {
  // Nominatim counts towns and villages as cities too. It never answers this with an address.
  const kind = only ? '&featureType=city' : '';
  const question = `q=${encodeURIComponent(words)}${kind}&format=geojson&addressdetails=1&limit=12&accept-language=en`;
  const known = answers.get(question);
  if (known) return known;

  // Never below zero: browsers can turn a big negative wait into days.
  const wait = Math.max(0, lastAsked + GAP - Date.now());
  await new Promise((resolve) => setTimeout(resolve, wait));
  // Someone may have cancelled or searched for something else while this waited.
  if (signal.aborted) throw new SearchError('unreachable');
  lastAsked = Date.now();

  const request = new AbortController();
  const stop = () => request.abort();
  signal.addEventListener('abort', stop);
  // What it means if the next step fails.
  let problem: Problem = 'unreachable';
  const timer = setTimeout(() => {
    problem = 'slow';
    stop();
  }, PATIENCE);
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${question}`, {
      signal: request.signal,
      // The rules want to know which site is asking. Browsers say so by default; this makes sure.
      referrerPolicy: 'origin',
    });
    if (!response.ok) throw new SearchError('refused', response.status);
    problem = 'unreadable';
    const places = readPlaces(await response.json(), only);
    answers.set(question, places);
    return places;
  } catch (error) {
    throw error instanceof SearchError ? error : new SearchError(problem);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
}
