import { readPlaces } from './readPlaces';
import { SearchError } from './types';
import type { FoundPlace, Problem } from './types';

/** Longer than this and it's kinder to say so than to keep someone waiting. */
const PATIENCE = 10_000;

/** Answers we already have, until the app closes. Photon is a shared free server. */
const answers = new Map<string, FoundPlace[]>();

/**
 * Asks Photon, a free search of OpenStreetMap. It only gets the words, never
 * anything about the trip. Fails with a SearchError that says what went wrong.
 */
export async function findPlaces(words: string, signal: AbortSignal): Promise<FoundPlace[]> {
  const known = answers.get(words);
  if (known) return known;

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
    const question = `q=${encodeURIComponent(words)}&limit=12&lang=en`;
    const response = await fetch(`https://photon.komoot.io/api/?${question}`, {
      signal: request.signal,
    });
    if (!response.ok) throw new SearchError('refused', response.status);
    problem = 'unreadable';
    const places = readPlaces(await response.json());
    answers.set(words, places);
    return places;
  } catch (error) {
    throw error instanceof SearchError ? error : new SearchError(problem);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
}
