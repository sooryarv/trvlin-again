import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

type Part = RefObject<ComponentRef<typeof View> | null>;

/** What holds the big globe, and the words that make room for it. */
export type CloseInParts = { sky: Part; words: Part };

/**
 * Lets the big globe sink towards you until it fills the screen. Call the answer right before it
 * should. The phone app will animate this its own way, so for now the globe is simply there.
 */
export function useCloseIn(_parts: CloseInParts, _isClose: boolean): () => void {
  return () => {};
}
