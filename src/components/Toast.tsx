import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { forgetUndo, undo, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';

import { Button } from './Button';
import { setToastHeight } from './toastHeight';

/** Long enough to read, reach for and change your mind. */
const SHOW_FOR = 10_000;

/**
 * Says what just happened and offers to undo it. If saving fails, it says that
 * instead, and stays until a save works.
 */
export function Toast() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { undoMessage, saveFailed, data } = useTrips();

  useEffect(() => {
    if (!undoMessage) return;
    const timer = setTimeout(forgetUndo, SHOW_FOR);
    return () => clearTimeout(timer);
    // A new change restarts the clock, even when the message is the same.
  }, [undoMessage, data]);

  const isShown = saveFailed || undoMessage !== null;
  useEffect(() => {
    if (!isShown) setToastHeight(0);
  }, [isShown]);

  const message = saveFailed
    ? 'Your last change isn’t saved. This device may be full.'
    : undoMessage;

  return (
    <View role="status" style={[styles.area, { bottom: insets.bottom + spacing.m }]}>
      {message && (
        <View
          onLayout={({ nativeEvent }) => setToastHeight(nativeEvent.layout.height)}
          style={[styles.toast, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          <Text style={[text.body, styles.message, { color: colors.text }]}>{message}</Text>
          {undoMessage && <Button label="Undo" bold onPress={undo} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Touches beside the message go through to the page.
  area: {
    position: 'absolute',
    left: spacing.m,
    right: spacing.m,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    maxWidth: 480,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: 16,
    boxShadow: '0 2px 12px rgba(0, 0, 0, 0.2)',
  },
  message: { flexShrink: 1, paddingVertical: spacing.s },
});
