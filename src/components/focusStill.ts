import type { ComponentRef, RefObject } from 'react';
import type { TextInput } from 'react-native';

export type Field = RefObject<ComponentRef<typeof TextInput> | null>;

/** Puts the cursor in a field. In the phone app nothing has to hold the page still. */
export function focusStill(field: Field) {
  field.current?.focus();
}
