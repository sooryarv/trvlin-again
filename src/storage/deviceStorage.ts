import type { TextStorage } from './types';

let saved: string | null = null;

/**
 * The phone app will save to the phone here. That needs a library we haven't
 * added yet, so for now it forgets everything when it closes. The website uses
 * `deviceStorage.web.ts`, which Expo picks automatically.
 */
export const deviceStorage: TextStorage = {
  read: async () => saved,
  write: async (text) => {
    saved = text;
  },
};
