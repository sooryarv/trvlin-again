import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH, spacing, text, textSize, useColors } from '@/theme';

import { Button } from './Button';

/** Says the full-screen map couldn't load. It sits beside the back button, clear of the pins. */
export function MapNotice({ onRetry }: { onRetry: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.line },
        { top: insets.top + spacing.m, marginLeft: insets.left, marginRight: insets.right },
      ]}
    >
      <Text role="alert" style={[text.footnote, styles.words, { color: colors.text }]}>
        The map couldn’t load. Check your connection.
      </Text>
      <Button label="Try again" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: spacing.m + MIN_TOUCH + spacing.s,
    right: spacing.m,
    maxWidth: 420,
    flexDirection: 'row',
    // With large text, the button goes underneath.
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.m,
    minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: 14,
    boxShadow: '0 1px 8px rgba(0, 0, 0, 0.25)',
  },
  words: { flexGrow: 1, flexShrink: 1, flexBasis: textSize(140) },
});
