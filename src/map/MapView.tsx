import { StyleSheet, Text, View } from 'react-native';

import { textSize } from '@/theme/textSize';

import type { MapViewProps } from './types';

/**
 * The phone app's map will go here. The website uses `MapView.web.tsx`, which
 * Expo picks automatically.
 */
export function MapView({ children }: MapViewProps) {
  return (
    <View style={styles.placeholder}>
      <Text style={{ fontSize: textSize(17) }}>The map isn’t in the phone app yet.</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
