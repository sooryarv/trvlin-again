import 'maplibre-gl/dist/maplibre-gl.css';
import './mapView.css';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, text, useColors } from '@/theme';
import type { Colors } from '@/theme';

import type { createMap, MapHandle } from './createMap';
import { growSmallMap } from './growSmallMap';
import { loadMapCode } from './loadMapCode';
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
export function MapView({
  stops = NO_STOPS,
  isTrail = true,
  chosenId = null,
  covered = 0,
  leastCovered = covered,
  onChoose,
  children,
}: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapHandle>(null);
  const [failed, setFailed] = useState(false);
  const colors = useColors();

  // These read the newest props without redrawing the whole map when they change.
  const choose = useEffectEvent((stop: MapStop) => onChoose?.(stop));
  const start = useEffectEvent((create: typeof createMap) => {
    if (!container.current) return;
    let showFullMap = () => {};
    const handle = create(container.current, {
      stops,
      isTrail,
      covered,
      colors,
      textScale: textScale(),
      onChoose: (stop) => choose(stop),
      onReady: () => {
        setFailed(false);
        showFullMap();
      },
      onFail: () => {
        setFailed(true);
        showFullMap();
      },
    });
    handle.showStops(stops, isTrail);
    handle.choose(chosenId);
    map.current = handle;
    showFullMap = growSmallMap(container.current, handle.view());
  });

  useEffect(() => {
    let isGone = false;
    loadMapCode().then(
      (code) => {
        if (!isGone) start(code.createMap);
      },
      () => setFailed(true),
    );
    return () => {
      isGone = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // In this order, so a new day is framed for the space it's about to have.
  useEffect(() => map.current?.setCovered(covered), [covered]);
  useEffect(() => {
    map.current?.showStops(stops, isTrail);
    map.current?.choose(chosenId);
  }, [stops, isTrail, chosenId]);
  useEffect(() => map.current?.setColors(colors), [colors]);

  return (
    <View style={styles.fill}>
      {/* `isolate` keeps pins inside the map, so they can't cover anything on top of it. */}
      <div
        ref={container}
        style={
          {
            position: 'absolute',
            inset: 0,
            isolation: 'isolate',
            '--least-covered': `${leastCovered}px`,
            ...cssColors(colors),
          } as CSSProperties
        }
      />
      {failed ? (
        <View
          style={[
            styles.message,
            { backgroundColor: colors.background, paddingBottom: covered + spacing.l },
          ]}
        >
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
