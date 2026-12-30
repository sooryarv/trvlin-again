import { useEffect, useRef } from 'react';
import type { ComponentRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { forgetUndo, undo, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';

import { Button } from './Button';
import { setToastHeight } from './toastHeight';
import { useNextTap } from './useNextTap';

/**
 * Says what just happened and offers to undo it, until you tap something else. Apple
 * advises against messages that leave by themselves: not everyone reads or reaches as fast.
 * If saving fails, it says that instead, and stays until a save works.
 */
export function Toast() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { undoMessage, saveFailed, data } = useTrips();

  const area = useRef<ComponentRef<typeof View>>(null);
  // Every change makes new data, so a second message is as new as the first.
  useNextTap(undoMessage === null ? null : data, area, forgetUndo);

  const isShown = saveFailed || undoMessage !== null;
  useEffect(() => {
    if (!isShown) setToastHeight(0);
  }, [isShown]);

  const message = saveFailed
    ? 'Your last change isn’t saved. This device may be full.'
    : undoMessage;

  return (
    <View ref={area} role="status" style={[styles.area, { bottom: insets.bottom + spacing.m }]}>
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
    // With very large text, Undo goes underneath.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: spacing.m,
    // On the website also never wider than the screen, however long a name is.
    maxWidth: (Platform.OS === 'web' ? 'min(480px, 100%)' : 480) as number,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: 16,
    boxShadow: '0 2px 12px rgba(0, 0, 0, 0.2)',
  },
  message: {
    flexShrink: 1,
    maxWidth: '100%',
    paddingVertical: spacing.s,
    // On the website, only a word too long to sit beside Undo sends it to the next line.
    ...(Platform.OS === 'web' && { flexGrow: 1, flexBasis: 0 }),
  },
});
