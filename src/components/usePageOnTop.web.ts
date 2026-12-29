import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { Text } from 'react-native';

type Title = RefObject<ComponentRef<typeof Text> | null>;

/** On the website a Text is an ordinary element. */
const asElement = (title: Title) => title.current as unknown as HTMLElement | null;

/** The browser already reads out the first page by itself. */
let isFirstPage = true;

/**
 * Tells VoiceOver and keyboards which page they're on. The website swaps its pages without
 * loading a new one, so nobody else does. A new page starts at its title. A page that's
 * behind another can't be reached, and once it's back on top, so is your place on it.
 */
export function usePageOnTop(title: Title, tab: string) {
  const isOnTop = useIsFocused();
  const last = useRef<{ element: HTMLElement; hadRing: boolean } | null>(null);

  // Expo Router's own titles are for the bar at the top of a phone app, not the browser's tab.
  useEffect(() => {
    if (isOnTop) document.title = tab;
  }, [isOnTop, tab]);

  useEffect(() => {
    const page = asElement(title)?.closest('main');
    const remember = ({ target }: FocusEvent) => {
      // Coming back to a text field would bring up the keyboard, and nobody asked for that.
      if (!(target instanceof HTMLElement) || target instanceof HTMLInputElement) return;
      last.current = { element: target, hadRing: target.matches(':focus-visible') };
    };
    page?.addEventListener('focusin', remember);
    return () => page?.removeEventListener('focusin', remember);
  }, [title]);

  useEffect(() => {
    const heading = asElement(title);
    const page = heading?.closest('main');
    if (!page) return;
    page.inert = !isOnTop;
    if (!isOnTop) return;
    if (isFirstPage) {
      isFirstPage = false;
      return;
    }
    const spot = last.current?.element.isConnected ? last.current : null;
    // Never scrolls. Where you were on the page is somebody else's job.
    (spot?.element ?? heading)?.focus({ preventScroll: true, focusVisible: spot?.hadRing });
  }, [title, isOnTop]);
}
