import { useLayoutEffect, useRef } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

import { pageOf } from './pageOf';

const GLIDE = { duration: 280, easing: 'cubic-bezier(0.3, 0.1, 0.2, 1)' };

type Before = { isAbovePage: boolean; tops: [below: Element, top: number][] };

/**
 * Lets everything below a part of the page glide to its new place when that part changes size.
 * Call the answer right before the change. If the part has scrolled off the top, the page keeps
 * its place instead, so nothing moves under your finger.
 */
export function useGlide(part: RefObject<ComponentRef<typeof View> | null>): () => void {
  const before = useRef<Before | null>(null);
  // On the website a View is an ordinary element.
  const element = () => part.current as unknown as HTMLElement | null;

  // Before the page shows, so it never jumps first.
  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (!was) return;
    const moved = was.tops
      .map(([below, top]) => ({ below, by: top - below.getBoundingClientRect().top }))
      .filter(({ by }) => Math.abs(by) > 0.5);
    if (was.isAbovePage) {
      // Whatever sticks to the page hasn't moved, so this goes by the part that moved most.
      const by = moved.reduce((most, { by }) => (Math.abs(by) > Math.abs(most) ? by : most), 0);
      const page = pageOf(part.current as unknown as HTMLElement);
      if (page) page.scrollTop -= by;
    } else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const { below, by } of moved) {
        below.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], GLIDE);
      }
    }
  });

  return () => {
    const changing = element();
    if (!changing) return;
    const tops: Before['tops'] = [];
    for (let below = changing.nextElementSibling; below; below = below.nextElementSibling) {
      tops.push([below, below.getBoundingClientRect().top]);
    }
    const page = pageOf(changing);
    const top = page?.getBoundingClientRect().top ?? 0;
    before.current = { isAbovePage: changing.getBoundingClientRect().bottom <= top, tops };
  };
}
