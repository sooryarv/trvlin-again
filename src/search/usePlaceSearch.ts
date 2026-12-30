import { useEffect, useRef, useState } from 'react';

import { findPlaces } from './findPlaces';
import { SearchError } from './types';
import type { FoundPlace, Problem } from './types';

export type PlaceSearch =
  | { status: 'off' }
  | { status: 'searching'; words: string }
  | { status: 'failed'; words: string; problem: Problem; code?: number }
  | { status: 'done'; words: string; places: FoundPlace[] };

/** One search at a time. A new one, or leaving, drops the one before it. It can stick to cities. */
export function usePlaceSearch(only?: 'cities') {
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
      result = { status: 'done', words, places: await findPlaces(words, mine.signal, only) };
    } catch (error) {
      const { problem, code } =
        error instanceof SearchError ? error : new SearchError('unreadable');
      result = { status: 'failed', words, problem, code };
    }
    if (!mine.signal.aborted) setSearch(result);
  }

  function stop() {
    running.current?.abort();
    setSearch({ status: 'off' });
  }

  return { search, start, stop };
}
