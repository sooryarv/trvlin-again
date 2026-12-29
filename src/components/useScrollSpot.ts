import { useRef } from 'react';

import type { Scroller } from './Screen';

/**
 * Remembers where someone was on a page, so a search can use the top of it and then
 * bring them back.
 */
export function useScrollSpot() {
  const scroller = useRef<Scroller>(null);
  const now = useRef(0);
  const before = useRef<number | null>(null);

  function onScroll(y: number) {
    now.current = y;
  }

  function goToTop() {
    before.current ??= now.current;
    scroller.current?.scrollTo({ y: 0, animated: false });
  }

  function goBack() {
    const y = before.current;
    before.current = null;
    if (y === null) return;
    // What was on the page is back by the next frame.
    requestAnimationFrame(() => scroller.current?.scrollTo({ y, animated: false }));
  }

  return { scroller, onScroll, goToTop, goBack };
}
