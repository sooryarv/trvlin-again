import { useLayoutEffect, useRef } from 'react';

import type { CloseInParts } from './useCloseIn';

/** A little longer than the ticket takes, so the globe comes to rest behind it. */
const SINK: KeyframeAnimationOptions = {
  duration: 1250,
  easing: 'cubic-bezier(0.35, 0.15, 0.15, 1)',
};
const FADE: KeyframeAnimationOptions = { duration: 300, easing: 'ease-out' };

/** On the website a View is an ordinary element. */
const elementOf = (part: CloseInParts['sky']) => part.current as unknown as Element;
const topOf = (element: Element) => element.getBoundingClientRect().top;
const measure = ({ sky, words }: CloseInParts) => ({
  globe: topOf(elementOf(sky).firstElementChild!),
  words: topOf(elementOf(words)),
});

/**
 * Lets the big globe sink towards you until it fills the screen, while the words fade. Call the
 * answer right before it should, so it knows where everything was. The page already shows how it
 * ends, and this only plays the way there.
 */
export function useCloseIn(parts: CloseInParts, isClose: boolean): () => void {
  const { sky, words } = parts;
  const before = useRef<ReturnType<typeof measure> | null>(null);

  // Before the page shows, so the end never flashes by first.
  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (!isClose || !was) return;

    const now = measure({ sky, words });
    const [fall, lift] = [was.globe - now.globe, was.words - now.words];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // As long as the ticket's own fade.
      elementOf(sky).animate([{ opacity: 0 }, { opacity: 1 }], 240);
      return;
    }
    elementOf(sky).animate([{ transform: `translateY(${fall}px)` }, { transform: 'none' }], SINK);
    elementOf(words).animate(
      [
        { opacity: 1, transform: `translateY(${lift}px)` },
        { opacity: 0, transform: `translateY(${lift + 26}px)` },
      ],
      FADE,
    );
  }, [isClose, sky, words]);

  return () => {
    before.current = measure(parts);
  };
}
