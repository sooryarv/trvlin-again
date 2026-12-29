import { StyleSheet, Text, View } from 'react-native';

import { text, textSize, useColors } from '@/theme';

/**
 * The mark beside a place: its number on that day's map, a plain ring in Maybe,
 * or a dashed ring when it has no pin. A number of 0 means no pin.
 */
export function StopBadge({ number, isMaybe }: { number: number; isMaybe: boolean }) {
  const colors = useColors();
  if (number > 0 && isMaybe) return <View style={[styles.badge, { borderColor: colors.text }]} />;

  const isPinned = number > 0;
  const ring = isPinned ? colors.accent : colors.secondaryText;
  return (
    <View
      style={[
        styles.badge,
        { borderColor: ring },
        isPinned ? { backgroundColor: ring } : styles.dashed,
      ]}
    >
      <Text
        // "No pin" is written beside it, so the dash doesn't need reading out.
        aria-hidden={!isPinned}
        style={[text.footnote, styles.number, { color: isPinned ? colors.onAccent : ring }]}
      >
        {isPinned ? number : '–'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    // Grows with the number inside it, so it stays round with large text.
    minWidth: textSize(28),
    minHeight: textSize(28),
    borderWidth: 2,
    borderRadius: 999,
  },
  dashed: { borderWidth: 1.5, borderStyle: 'dashed' },
  number: { fontWeight: '700', fontVariant: ['tabular-nums'] },
});
