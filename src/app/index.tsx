import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TripCard } from '@/components/TripCard';
import { spacing, text, useColors } from '@/theme';

/** The home screen. One sample trip stands in until you can create your own. */
export default function TripsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl },
      ]}
    >
      <Text role="heading" aria-level={1} style={[text.largeTitle, { color: colors.text }]}>
        Trips
      </Text>
      <Link href="/map" asChild>
        <Pressable style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
          <TripCard name="Lisbon" dates="12–15 May 2027" days={4} places={3} stamp="Sample" />
        </Pressable>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // The width limit keeps cards a comfortable size on an iPad or computer.
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: spacing.m,
    gap: spacing.m,
  },
});
