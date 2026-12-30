import { flushSync } from 'react-dom';

import type { UnrollParts } from './useUnroll';

/** Sets off gently, but soon enough to stay ahead of the iPhone's keyboard that comes up below it. */
const RISE = { duration: 900, easing: 'cubic-bezier(0.3, 0.2, 0.1, 1)' };
/** The paper takes a little longer, so it still unrolls while the ticket comes to rest. */
const UNROLL = { duration: 1150, easing: 'cubic-bezier(0.4, 0.15, 0.2, 1)' };

/** On the website these are ordinary elements. */
const elementOf = (part: UnrollParts[keyof UnrollParts]) => part.current as unknown as Element;
const boxOf = (part: UnrollParts[keyof UnrollParts]) => elementOf(part).getBoundingClientRect();
const measure = ({ ticket, stub, word }: UnrollParts) => ({
  ticket: boxOf(ticket),
  stub: boxOf(stub),
  word: boxOf(word),
});
type Places = ReturnType<typeof measure>;

function play(parts: UnrollParts, was: Places, now: Places) {
  const animate = (
    part: UnrollParts[keyof UnrollParts],
    from: Keyframe,
    to: Keyframe,
    timing: KeyframeAnimationOptions = UNROLL,
  ) => elementOf(part).animate([from, to], timing);

  animate(
    parts.whole,
    { transform: `translateY(${was.ticket.top - now.ticket.top}px)` },
    { transform: 'none' },
    RISE,
  );
  const round = 'round 14px';
  const rolledUp = `${now.ticket.height - was.ticket.height}px`;
  animate(
    parts.ticket,
    { clipPath: `inset(0 0 ${rolledUp} 0 ${round})` },
    { clipPath: `inset(0 ${round})` },
  );
  animate(parts.shadow, { bottom: rolledUp, opacity: 0 }, { bottom: '0px', opacity: 1 });
  const left = [
    now.stub.top - now.ticket.top,
    now.ticket.right - now.stub.right,
    now.ticket.bottom - now.stub.bottom,
    now.stub.left - now.ticket.left,
  ];
  animate(
    parts.cover,
    { opacity: 1, clipPath: 'inset(0)' },
    { opacity: 1, clipPath: `inset(${left.map((side) => `${side}px`).join(' ')})` },
  );

  // "Start" goes along with the red, and the rest of its words fade on the way.
  const x = was.word.left - now.word.left;
  const y = was.word.top - was.ticket.top - (now.word.top - now.ticket.top);
  animate(parts.word, { transform: `translate(${x}px, ${y}px)` }, { transform: 'none' });
  animate(parts.rest, { opacity: 1 }, { opacity: 0 }, { duration: 300 });
  elementOf(parts.blank).animate(
    [{ opacity: 1 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }],
    UNROLL.duration,
  );
}

/**
 * Unrolls a button into a ticket. The answer opens it, puts the cursor in it, and only then plays
 * the way there. In this order, because an iPhone only brings up its keyboard during the tap.
 */
export function useUnroll(parts: UnrollParts): (open: () => void, focus: () => void) => void {
  return (open, focus) => {
    const was = measure(parts);
    flushSync(open);
    focus();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      elementOf(parts.whole).animate([{ opacity: 0 }, { opacity: 1 }], 240);
    } else {
      play(parts, was, measure(parts));
    }
  };
}
