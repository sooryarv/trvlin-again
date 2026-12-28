import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { MapView } from '@/map';
import type { Coordinates, MapStop } from '@/map';
import { spacing, text, useColors } from '@/theme';

// Fixed places for the map test. Real trips replace these later in step 3.
const TEST_STOPS: MapStop[] = [
  { id: 'belem-tower', name: 'Belém Tower', latitude: 38.6916, longitude: -9.216 },
  { id: 'lx-factory', name: 'LX Factory', latitude: 38.7035, longitude: -9.1789 },
  { id: 'sao-jorge-castle', name: 'São Jorge Castle', latitude: 38.7139, longitude: -9.1335 },
];

/** The map test. It grows into the trip screen in step 4. */
export default function MapScreen() {
  const [spot, setSpot] = useState<Coordinates | null>(null);
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <MapView stops={TEST_STOPS} markedSpot={spot} onTap={setSpot}>
        {/* Sits above the map credit, and lets touches through to the map. */}
        <View style={[styles.cardArea, { bottom: insets.bottom + spacing.xl }]}>
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text role="status" style={[text.body, styles.cardText, { color: colors.text }]}>
              {spot
                ? `${spot.latitude.toFixed(5)}, ${spot.longitude.toFixed(5)}`
                : 'Tap the map to get a location'}
            </Text>
          </View>
        </View>
      </MapView>
      {/* Outside the map, so there's a way back even if the map can't load. */}
      <View
        style={[styles.back, { top: insets.top + spacing.m, left: insets.left + spacing.m }]}
      >
        <BackButton to="/" label="Back to trips" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  back: { position: 'absolute' },
  cardArea: {
    position: 'absolute',
    left: spacing.m,
    right: spacing.m,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  card: {
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderRadius: 16,
    boxShadow: '0 2px 12px rgba(0, 0, 0, 0.2)',
  },
  cardText: { fontVariant: ['tabular-nums'], textAlign: 'center' },
});
