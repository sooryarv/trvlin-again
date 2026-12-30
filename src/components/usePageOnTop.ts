import type { ComponentRef, RefObject } from 'react';
import type { Text } from 'react-native';

/** Phone apps already do this by themselves when a new page slides in. */
export function usePageOnTop(_title: RefObject<ComponentRef<typeof Text> | null>, _tab: string) {}
