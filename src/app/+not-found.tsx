import { Link, useTheme } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { textSize } from '@/theme/textSize';

/** Shown for any address that isn't a real screen. */
export default function NotFoundScreen() {
  const { colors } = useTheme();

  return (
    <SafeAreaView style={styles.screen}>
      <Text role="heading" aria-level={1} style={[styles.title, { color: colors.text }]}>
        Page not found
      </Text>
      <Link href="/" replace style={[styles.link, { color: colors.primary }]}>
        Go to home
      </Link>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: textSize(22), fontWeight: '700', textAlign: 'center' },
  // Padding makes the link at least 44 points tall, Apple's minimum touch target.
  link: { fontSize: textSize(17), padding: 14 },
});
