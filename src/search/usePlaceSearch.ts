import { useEffect, useRef, useState } from 'react';

import { findPlaces } from './findPlaces';
import type { FoundPlace } from './types';

export type PlaceSearch =
  | { status: 'off' }
  | { status: 'searching'; words: string }
  | { status: 'failed'; words: string }
  | { status: 'done'; words: string; places: FoundPlace[] };

/** One search at a time. A new one, or leaving, drops the one before it. */
export function usePlaceSearch() {
  const [search, setSearch] = useState<PlaceSearch>({ status: 'off' });
  const running = useRef<AbortController>(undefined);
  useEffect(() => () => running.current?.abort(), []);

  async function start(words: string) {
    running.current?.abort();
    const mine = new AbortController();
    running.current = mine;
    setSearch({ status: 'searching', words });
    let result: PlaceSearch;
    try {
      result = { status: 'done', words, places: await findPlaces(words, mine.signal) };
    } catch {
      result = { status: 'failed', words };
    }
    if (!mine.signal.aborted) setSearch(result);
  }

  function stop() {
    running.current?.abort();
    setSearch({ status: 'off' });
  }

  return { search, start, stop };
}
