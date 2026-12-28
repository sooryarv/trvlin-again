import { Link } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { spacing, text, useColors } from '@/theme';

/** Shown for any address that isn't a real screen. */
export default function NotFoundScreen() {
  const colors = useColors();

  return (
    <SafeAreaView style={styles.screen}>
      <Text role="heading" aria-level={1} style={[text.title, { color: colors.text }]}>
        Page not found
      </Text>
      <Link href="/" replace style={[text.body, styles.link, { color: colors.accent }]}>
        Go to trips
      </Link>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.l },
  // Padding makes the link at least 44 points tall, Apple's minimum touch target.
  link: { padding: 14 },
});
