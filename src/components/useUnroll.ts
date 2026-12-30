import type { ComponentRef, RefObject } from 'react';
import type { Text, View } from 'react-native';

type Part = RefObject<ComponentRef<typeof View> | null>;
type Word = RefObject<ComponentRef<typeof Text> | null>;

export type UnrollParts = {
  /** The ticket with its shadow, and each of them alone. */
  whole: Part;
  shadow: Part;
  ticket: Part;
  /** The red paper that covers it at first, and the stub that's left of that. */
  cover: Part;
  stub: Part;
  /** More red, over the stub's notches and the line you'd tear along. */
  blank: Part;
  /** "Start", and the end of "Start a trip". */
  word: Word;
  rest: Word;
};

/**
 * Unrolls a button into a ticket. The answer opens it and then puts the cursor in it. The phone
 * app will animate this its own way, so for now the ticket is simply there.
 */
export function useUnroll(_parts: UnrollParts): (open: () => void, focus: () => void) => void {
  return (open, focus) => {
    open();
    focus();
  };
}
