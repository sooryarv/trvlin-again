import type { TextStorage } from './types';

const KEY = 'trvlin-again/trips';

/** Saves in the browser, so trips stay on this device and work offline. */
export const deviceStorage: TextStorage = {
  read: async () => localStorage.getItem(KEY),
  write: async (text) => localStorage.setItem(KEY, text),
  onOutsideChange(listener) {
    window.addEventListener('storage', listener);
    // iPhones pause tabs in the background, and a paused tab can miss that event.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') listener();
    });
  },
};
