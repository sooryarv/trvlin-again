import type { ComponentRef, ReactNode, Ref } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Parchment, TreasureMap } from '@/paper';
import { MIN_TOUCH, spacing, useColors } from '@/theme';

/** What a screen can hold on to if it needs to scroll its page. */
export type Scroller = ComponentRef<typeof ScrollView>;

type Props = {
  children: ReactNode;
  /** Buttons at the top: going back on the left, the main action on the right. */
  left?: ReactNode;
  right?: ReactNode;
  /** For a page with a picture at the top, which can go up behind the phone's clock. */
  isCover?: boolean;
  /** Draws a dashed trail down the page, between its cards. */
  hasTrail?: boolean;
  /** For scrolling to a part of the page. */
  scroller?: Ref<Scroller>;
  /** Told how far down the page someone is, and how much of it they see, while it scrolls. */
  onScroll?: (y: number, viewport: number) => void;
  /** Something in front of the page that stays where it is, like a pane. */
  over?: ReactNode;
};

/** A page that scrolls over old paper, with room for the notch and the Home bar. */
export function Screen({
  children,
  left,
  right,
  isCover = false,
  hasTrail = false,
  scroller,
  onScroll,
  over,
}: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      role="main"
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: isCover ? 0 : insets.top },
      ]}
    >
      <Parchment />
      {(left || right) && (
        <View style={[styles.width, styles.bar]}>
          <View>{left}</View>
          <View style={styles.actions}>{right}</View>
        </View>
      )}
      <ScrollView
        ref={scroller}
        scrollEventThrottle={50}
        onScroll={({ nativeEvent: { contentOffset, layoutMeasurement } }) =>
          onScroll?.(contentOffset.y, layoutMeasurement.height)
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.width,
          styles.page,
          { paddingTop: left || right ? spacing.s : spacing.xl },
          { paddingBottom: insets.bottom + BOTTOM_SPACE },
          isCover && { paddingTop: 0, paddingBottom: insets.bottom + spacing.m },
        ]}
      >
        <TreasureMap hasTrail={hasTrail} />
        {children}
      </ScrollView>
      {over}
    </View>
  );
}

/** How tall the row of buttons above a page is. */
export const BAR_HEIGHT = MIN_TOUCH + spacing.xs;

/** Lets the last thing on a page scroll clear of the undo message. */
export const BOTTOM_SPACE = 96;

/** Keeps lines a comfortable length on an iPad or computer. */
export const PAGE_WIDTH = 640;

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.s },
  screen: { flex: 1 },
  // At least as tall as the screen, so something can sit at its bottom.
  page: { flexGrow: 1 },
  width: { width: '100%', maxWidth: PAGE_WIDTH, alignSelf: 'center', paddingHorizontal: spacing.m },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: MIN_TOUCH,
    paddingTop: spacing.xs,
  },
});
