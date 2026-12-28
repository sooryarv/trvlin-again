import { StyleSheet, Text, View } from 'react-native';

import { spacing, text, useColors } from '@/theme';

import type { MapViewProps } from './types';

/**
 * The phone app's map will go here. The website uses `MapView.web.tsx`, which
 * Expo picks automatically.
 */
export function MapView({ children }: MapViewProps) {
  const colors = useColors();

  return (
    <View style={styles.placeholder}>
      <Text style={[text.body, { color: colors.text }]}>The map isn’t in the phone app yet.</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.l },
});
