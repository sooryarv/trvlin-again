import 'maplibre-gl/dist/maplibre-gl.css';
import './mapView.css';

import { useTheme } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { textSize } from '@/theme/textSize';

import { createMap } from './createMap';

/** A map that fills the space it's given. */
export function MapView() {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const { colors } = useTheme();

  useEffect(() => {
    if (!container.current) return;
    return createMap(container.current, {
      onReady: () => setFailed(false),
      onFail: () => setFailed(true),
    });
  }, []);

  return (
    <View style={styles.fill}>
      <div ref={container} style={{ position: 'absolute', inset: 0 }} />
      {failed && (
        <View style={[styles.message, { backgroundColor: colors.background }]}>
          <Text role="alert" style={[styles.messageText, { color: colors.text }]}>
            The map couldn’t load. Check your connection, then refresh the page.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  message: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  messageText: { fontSize: textSize(17), textAlign: 'center' },
});
