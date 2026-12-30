import { useLayoutEffect, useRef } from 'react';

import type { UnrollParts } from './useUnroll';

const UNROLL: KeyframeAnimationOptions = {
  duration: 450,
  easing: 'cubic-bezier(0.3, 0.1, 0.2, 1)',
};

/** On the website a View is an ordinary element. */
const elementOf = (part: UnrollParts[keyof UnrollParts]) => part.current as unknown as Element;
const boxOf = (part: UnrollParts[keyof UnrollParts]) => elementOf(part).getBoundingClientRect();

/**
 * Unrolls a button into a ticket. Call the answer right before opening it, so it knows where
 * everything was. The page already shows how it ends, and this only plays the way there.
 */
export function useUnroll(parts: UnrollParts, isOpen: boolean): () => void {
  const { sky, words, ticket, cover, stub } = parts;
  const before = useRef<Record<'sky' | 'words' | 'ticket', DOMRect> | null>(null);

  // Before the page shows, so the end never flashes by first.
  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (!isOpen || !was || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // The bottom of the sky is where the globe hangs.
    const rise = [
      { part: sky, by: was.sky.bottom - boxOf(sky).bottom },
      { part: words, by: was.words.top - boxOf(words).top },
    ];
    for (const { part, by } of rise) {
      elementOf(part).animate(
        [{ transform: `translateY(${by}px)` }, { transform: 'none' }],
        UNROLL,
      );
    }

    const [paper, piece] = [boxOf(ticket), boxOf(stub)];
    const round = 'round 14px';
    elementOf(ticket).animate(
      [
        { clipPath: `inset(0 0 ${paper.height - was.ticket.height}px 0 ${round})` },
        { clipPath: `inset(0 ${round})` },
      ],
      UNROLL,
    );
    const left = [
      piece.top - paper.top,
      paper.right - piece.right,
      paper.bottom - piece.bottom,
      piece.left - paper.left,
    ];
    elementOf(cover).animate(
      [
        { opacity: 1, clipPath: 'inset(0)' },
        { opacity: 1, clipPath: `inset(${left.map((side) => `${side}px`).join(' ')})` },
      ],
      UNROLL,
    );
  }, [isOpen, sky, words, ticket, cover, stub]);

  return () => {
    before.current = { sky: boxOf(sky), words: boxOf(words), ticket: boxOf(ticket) };
  };
}
