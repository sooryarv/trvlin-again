import { Link } from 'expo-router';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PageTitle } from '@/components/PageTitle';
import { spacing, text, useColors } from '@/theme';

/** Shown for any address that isn't a real screen. */
export default function NotFoundScreen() {
  const colors = useColors();

  return (
    <SafeAreaView role="main" style={styles.screen}>
      <PageTitle isSmall>Page not found</PageTitle>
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
