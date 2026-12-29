import { readPlaces } from './readPlaces';
import type { FoundPlace } from './types';

/** Longer than this and it's kinder to say so than to keep someone waiting. */
const PATIENCE = 10_000;

/** Answers we already have, until the app closes. Photon is a shared free server. */
const answers = new Map<string, FoundPlace[]>();

/**
 * Asks Photon, a free search of OpenStreetMap. It only gets the words, never
 * anything about the trip. Fails if it can't be reached, is busy or takes too long.
 */
export async function findPlaces(words: string, signal: AbortSignal): Promise<FoundPlace[]> {
  const known = answers.get(words);
  if (known) return known;

  const request = new AbortController();
  const stop = () => request.abort();
  signal.addEventListener('abort', stop);
  const timer = setTimeout(stop, PATIENCE);
  try {
    const question = `q=${encodeURIComponent(words)}&limit=12&lang=en`;
    const response = await fetch(`https://photon.komoot.io/api/?${question}`, {
      signal: request.signal,
    });
    if (!response.ok) throw new Error(`Photon answered ${response.status}`);
    const places = readPlaces(await response.json());
    answers.set(words, places);
    return places;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
}
