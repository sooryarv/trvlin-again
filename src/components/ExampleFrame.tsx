import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { closeExample, useExample } from '@/storage';
import { MIN_TOUCH, spacing, text, textSize, useColors } from '@/theme';

/**
 * Goes around the whole app. While someone looks at the example, a bar along the bottom says
 * so on every page, and takes them to their own trips.
 */
export function ExampleFrame({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { isExample } = useExample();

  return (
    <View style={styles.fill}>
      {/* The bar has the room for the Home bar, so the pages above it don't need any. */}
      <SafeAreaInsetsContext.Provider value={isExample ? { ...insets, bottom: 0 } : insets}>
        <View style={styles.fill}>{children}</View>
      </SafeAreaInsetsContext.Provider>
      {isExample && <ExampleBar />}
    </View>
  );
}

function ExampleBar() {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { hasOwnTrips } = useExample();

  function leave() {
    // Without trips, that's the front page, with its ticket already open.
    router.dismissTo(hasOwnTrips ? '/' : '/?start=open');
    closeExample();
  }

  return (
    <View
      role="region"
      aria-label="Example"
      style={[
        styles.bar,
        { backgroundColor: colors.text, paddingBottom: insets.bottom + spacing.s },
      ]}
    >
      <View style={styles.words}>
        <Text style={[text.headline, styles.large, { color: colors.background }]}>
          Just an example
        </Text>
        <Text style={[text.footnote, styles.small, { color: colors.background }]}>
          Nothing here is saved.
        </Text>
      </View>
      <Pressable
        role="button"
        onPress={leave}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.accent },
          pressed && styles.pressed,
        ]}
      >
        <Text style={[text.headline, styles.large, { color: colors.onAccent }]}>
          {hasOwnTrips ? 'Back to your trips' : 'Start your own'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.m,
    paddingTop: spacing.s,
    paddingHorizontal: spacing.m,
  },
  words: { flexShrink: 1, flexGrow: 1, maxWidth: 420 },
  // The bar is always on the screen, so its words stop growing before they crowd out the page.
  large: { fontSize: textSize(17, 20), lineHeight: textSize(22, 26) },
  small: { fontSize: textSize(13, 16), lineHeight: textSize(18, 22) },
  button: {
    justifyContent: 'center',
    minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.m,
    borderRadius: 12,
  },
  pressed: { opacity: 0.6 },
});
