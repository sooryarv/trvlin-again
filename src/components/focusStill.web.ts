import type { Field } from './focusStill';

/** An iPhone's keyboard is up well within this time, in milliseconds. */
const KEYBOARD = 1000;

/** Someone who has zoomed in needs the browser to bring the field to them. */
const isZoomedIn = () => (visualViewport?.scale ?? 1) > 1;

/** The page itself never scrolls, only the lists on it. So if it moved, Safari moved it. */
function putBack() {
  const isMoved = scrollX !== 0 || scrollY !== 0 || (visualViewport?.offsetTop ?? 0) > 0;
  if (isMoved && !isZoomedIn()) scrollTo({ left: 0, top: 0, behavior: 'instant' });
}

/**
 * Puts the cursor in a field that will be clear of the keyboard, without moving the page. Safari
 * moves a page up to show the field above its keyboard. While the field is still on its way, it
 * moves the page for where the field was, and then the field ends up above the screen.
 */
export function focusStill(field: Field) {
  const element = field.current as unknown as HTMLElement | null;
  if (!element || isZoomedIn()) return element?.focus();

  // For things that are moving, Safari can still go looking. Up here there's nothing to scroll to,
  // and it's back before anyone sees it.
  element.style.transform = 'translateY(-2000px)';
  element.focus({ preventScroll: true });
  element.style.transform = '';

  // If it moves the page all the same, put it back until the keyboard is up.
  const watch = new AbortController();
  const { signal } = watch;
  addEventListener('scroll', putBack, { signal });
  visualViewport?.addEventListener('scroll', putBack, { signal });
  visualViewport?.addEventListener('resize', putBack, { signal });
  setTimeout(() => {
    watch.abort();
    putBack();
  }, KEYBOARD);
}
