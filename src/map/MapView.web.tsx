import 'maplibre-gl/dist/maplibre-gl.css';
import './mapView.css';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, text, useColors } from '@/theme';
import type { Colors } from '@/theme';

import { createMap } from './createMap';
import type { MapHandle } from './createMap';
import type { MapStop, MapViewProps } from './types';

const NO_STOPS: MapStop[] = [];

/** Hands our colours to `mapView.css`, so pins and the credit change with the mode. */
const cssColors = (colors: Colors) =>
  ({
    backgroundColor: colors.map.land,
    '--ink': colors.text,
    '--paper': colors.card,
    '--stamp': colors.accent,
    '--on-stamp': colors.onAccent,
  }) as CSSProperties;

/** How much bigger than normal the reader likes their text, within reason for a map. */
function textScale() {
  const { fontSize } = getComputedStyle(document.documentElement);
  return Math.min(1.5, Math.max(1, parseFloat(fontSize) / 17));
}

/** A map that fills the space it's given. */
export function MapView({ stops = NO_STOPS, markedSpot = null, onTap, children }: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapHandle>(null);
  const [failed, setFailed] = useState(false);
  const colors = useColors();

  // These read the newest props without redrawing the whole map when they change.
  const opening = useEffectEvent(() => ({ stops, colors, textScale: textScale() }));
  const handleTap = useEffectEvent((location: Parameters<NonNullable<typeof onTap>>[0]) =>
    onTap?.(location),
  );

  useEffect(() => {
    if (!container.current) return;
    const handle = createMap(container.current, {
      ...opening(),
      onTap: (location) => handleTap(location),
      onReady: () => setFailed(false),
      onFail: () => setFailed(true),
    });
    map.current = handle;
    return () => handle.remove();
  }, []);

  useEffect(() => map.current?.showStops(stops), [stops]);
  useEffect(() => map.current?.markSpot(markedSpot), [markedSpot]);
  useEffect(() => map.current?.setColors(colors), [colors]);

  return (
    <View style={styles.fill}>
      {/* `isolate` keeps pins inside the map, so they can't cover anything on top of it. */}
      <div
        ref={container}
        style={{ position: 'absolute', inset: 0, isolation: 'isolate', ...cssColors(colors) }}
      />
      {failed ? (
        <View style={[styles.message, { backgroundColor: colors.background }]}>
          <Text role="alert" style={[text.body, styles.messageText, { color: colors.text }]}>
            The map couldn’t load. Check your connection, then refresh the page.
          </Text>
        </View>
      ) : (
        children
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
    padding: spacing.l,
  },
  messageText: { textAlign: 'center' },
});
