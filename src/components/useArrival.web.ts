import { useLayoutEffect, useState } from 'react';

import type { ArrivalParts, StartParts } from './useArrival';

const FLIGHT: KeyframeAnimationOptions = {
  duration: 760,
  easing: 'cubic-bezier(0.3, 0.1, 0.2, 1)',
};

/** What the front page looked like at the moment someone tapped Start. */
type Start = { tripId: string; globe: DOMRect; ticket: DOMRect; copy: HTMLElement };

let sent: Start | null = null;

const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** On the website a View is an ordinary element. */
const elementOf = (part: ArrivalParts['pass']) => part.current as unknown as HTMLElement | null;
const middleOf = ({ left, top, width, height }: DOMRect) => [left + width / 2, top + height / 2];

/** Called by the front page right before a new trip goes to the list. */
export function sendToList(tripId: string, from: StartParts) {
  const [globe, ticket] = [elementOf(from.sky)?.firstElementChild, elementOf(from.ticket)];
  if (!globe || !ticket || prefersStill()) return;
  sent = {
    tripId,
    globe: globe.getBoundingClientRect(),
    ticket: ticket.getBoundingClientRect(),
    copy: ticket.cloneNode(true) as HTMLElement,
  };
}

/**
 * The list scrolls under a bar, which would cut the top off a globe this big. During the flight
 * it reaches up behind the bar, while everything in it stays where it was.
 */
function reachUp(inside: HTMLElement) {
  let page = inside.parentElement;
  while (page && !/auto|scroll/.test(getComputedStyle(page).overflowY)) page = page.parentElement;
  if (!page) return () => {};
  const { style, offsetTop } = page;
  style.marginTop = `${-offsetTop}px`;
  style.paddingTop = `${offsetTop}px`;
  return () => {
    style.marginTop = style.paddingTop = '';
  };
}

/** Plays the flight. The list starts out looking like the front page did. */
function fly({ globe, ticket, copy }: Start, compass: HTMLElement, pass: HTMLElement) {
  // It grows around the middle of the compass, so that decides how far it has to move.
  const ball = compass.lastElementChild!.getBoundingClientRect();
  const scale = globe.width / ball.width;
  const [was, is, around] = [globe, ball, compass.getBoundingClientRect()].map(middleOf);
  const [x, y] = [0, 1].map((axis) => was[axis] - around[axis] - scale * (is[axis] - around[axis]));
  compass.animate(
    [{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: 'none' }],
    FLIGHT,
  );

  const far = ticket.top - pass.getBoundingClientRect().top;
  pass.animate(
    [
      { transform: `translateY(${far}px)` },
      { transform: `translateY(${far * 0.35}px) rotate(-2.5deg)`, offset: 0.6 },
      { transform: 'none' },
    ],
    FLIGHT,
  );
  copy.inert = true;
  Object.assign(copy.style, { position: 'absolute', inset: '0', height: '100%' });
  pass.append(copy);
  copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, delay: 180, fill: 'both' });
}

/** Once the list has it, the next visit to the list is an ordinary one. */
function forget() {
  sent = null;
}

/**
 * Takes a new trip from the front page into the list. A copy of the ticket covers the new pass
 * and fades as it flies to its place, while the big globe shrinks into its compass. It answers
 * which trip that was, and whether it's still on its way.
 */
export function useArrival({ globe, pass }: ArrivalParts) {
  const [start] = useState(() => sent);
  const [isMoving, setIsMoving] = useState(start !== null);

  // Before the page shows, so the end never flashes by first.
  useLayoutEffect(() => {
    forget();
    const [compass, paper] = [elementOf(globe), elementOf(pass)];
    if (!start) return;
    const settle = compass ? reachUp(compass) : () => {};
    if (compass && paper) fly(start, compass, paper);
    const land = () => {
      start.copy.remove();
      settle();
    };
    const timer = setTimeout(() => {
      land();
      setIsMoving(false);
    }, FLIGHT.duration as number);
    return () => {
      clearTimeout(timer);
      land();
    };
  }, [start, globe, pass]);

  return { tripId: start?.tripId ?? null, isMoving };
}
