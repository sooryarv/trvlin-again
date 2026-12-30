import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

type Part = RefObject<ComponentRef<typeof View> | null>;

export type UnrollParts = {
  /** What moves up to make room for the keyboard. */
  sky: Part;
  words: Part;
  /** The ticket, the red paper that covers it at first, and the stub that's left of that. */
  ticket: Part;
  cover: Part;
  stub: Part;
};

/**
 * Unrolls a button into a ticket. Call the answer right before opening it. The phone app will
 * animate this its own way, so for now the ticket is simply there.
 */
export function useUnroll(_parts: UnrollParts, _isOpen: boolean): () => void {
  return () => {};
}
