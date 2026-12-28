import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { MIN_TOUCH, useColors } from '@/theme';

/** A round back button that floats over a full-screen map. */
export function BackButton({ to, label }: { to: Href; label: string }) {
  const router = useRouter();
  const colors = useColors();

  return (
    <Pressable
      role="button"
      aria-label={label}
      // Works even if someone opened this screen straight from a link.
      onPress={() => router.dismissTo(to)}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.card, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <View style={[styles.chevron, { borderColor: colors.text }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: MIN_TOUCH / 2,
    boxShadow: '0 2px 12px rgba(0, 0, 0, 0.2)',
  },
  // Two sides of a small square, turned to point left.
  chevron: {
    width: 12,
    height: 12,
    marginLeft: 5,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    transform: [{ rotate: '45deg' }],
  },
});
