import { useTheme } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MapView } from '@/map';
import type { Coordinates, MapStop } from '@/map';
import { textSize } from '@/theme/textSize';

// Fixed places for the map test. Real trips replace these in step 3.
const TEST_STOPS: MapStop[] = [
  { id: 'belem-tower', name: 'Belém Tower', latitude: 38.6916, longitude: -9.216 },
  { id: 'lx-factory', name: 'LX Factory', latitude: 38.7035, longitude: -9.1789 },
  { id: 'sao-jorge-castle', name: 'São Jorge Castle', latitude: 38.7139, longitude: -9.1335 },
];

/** For now the home screen is just the map, so it's easy to test on a phone. */
export default function HomeScreen() {
  const [spot, setSpot] = useState<Coordinates | null>(null);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <MapView stops={TEST_STOPS} markedSpot={spot} onTap={setSpot}>
      {/* Sits above the map credit, and lets touches through to the map. */}
      <View style={[styles.cardArea, { bottom: insets.bottom + 32 }]}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text role="status" style={[styles.cardText, { color: colors.text }]}>
            {spot
              ? `${spot.latitude.toFixed(5)}, ${spot.longitude.toFixed(5)}`
              : 'Tap the map to get a location'}
          </Text>
        </View>
      </View>
    </MapView>
  );
}

const styles = StyleSheet.create({
  cardArea: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  card: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    boxShadow: '0 2px 12px rgba(0, 0, 0, 0.2)',
  },
  cardText: { fontSize: textSize(17), fontVariant: ['tabular-nums'], textAlign: 'center' },
});
