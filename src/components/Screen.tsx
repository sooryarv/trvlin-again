import type { ComponentRef, ReactNode, Ref } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH, spacing, useColors } from '@/theme';

/** What a screen can hold on to if it needs to scroll its page. */
export type Scroller = ComponentRef<typeof ScrollView>;

type Props = {
  children: ReactNode;
  /** Buttons at the top: going back on the left, the main action on the right. */
  left?: ReactNode;
  right?: ReactNode;
  /** For scrolling to a part of the page. */
  scroller?: Ref<Scroller>;
  /** Told how far down the page someone is, each time it comes to rest. */
  onScroll?: (y: number) => void;
};

/** A page that scrolls, with room for the notch and the Home bar. */
export function Screen({ children, left, right, scroller, onScroll }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {(left || right) && (
        <View style={[styles.width, styles.bar]}>
          <View>{left}</View>
          <View style={styles.actions}>{right}</View>
        </View>
      )}
      <ScrollView
        ref={scroller}
        onScroll={(event) => onScroll?.(event.nativeEvent.contentOffset.y)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.width,
          { paddingTop: left || right ? spacing.s : spacing.xl },
          { paddingBottom: insets.bottom + BOTTOM_SPACE },
        ]}
      >
        {children}
      </ScrollView>
    </View>
  );
}

/** Lets the last thing on a page scroll clear of the undo message. */
const BOTTOM_SPACE = 96;

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.s },
  screen: { flex: 1 },
  // The limit keeps lines a comfortable length on an iPad or computer.
  width: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: spacing.m },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: MIN_TOUCH,
    paddingTop: spacing.xs,
  },
});
