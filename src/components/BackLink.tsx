import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { iconSize, MIN_TOUCH, spacing, text, useColors } from '@/theme';

/** "‹ Trips" at the top left, as on an iPhone. */
export function BackLink({ to, label }: { to: Href; label: string }) {
  const router = useRouter();
  const colors = useColors();

  return (
    <Pressable
      role="button"
      aria-label={`Back to ${label}`}
      // Works even if someone opened this screen straight from a link.
      onPress={() => router.dismissTo(to)}
      style={({ pressed }) => [styles.back, pressed && styles.pressed]}
    >
      <View style={[styles.chevron, { borderColor: colors.accent }]} />
      <Text style={[text.body, { color: colors.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    minHeight: MIN_TOUCH,
    paddingLeft: spacing.xs,
    paddingRight: spacing.m,
  },
  pressed: { opacity: 0.6 },
  // Two sides of a small square, turned to point left.
  chevron: {
    width: iconSize(11),
    height: iconSize(11),
    borderLeftWidth: iconSize(2.5),
    borderBottomWidth: iconSize(2.5),
    transform: [{ rotate: '45deg' }],
  },
});
