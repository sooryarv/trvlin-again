import 'maplibre-gl/dist/maplibre-gl.css';
import './mapView.css';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors } from '@/theme';
import type { Colors } from '@/theme';

import type { createMap, MapHandle } from './createMap';
import { loadMapCode } from './loadMapCode';
import { closeToSmallMap, openFromSmallMap } from './openAndClose';
import type { FullMapParts } from './openAndClose';
import type { MapStop, MapViewProps } from './types';
import { whenBack } from './whenBack';

const NO_STOPS: MapStop[] = [];
const FILL = { position: 'absolute', inset: 0 } as const;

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
  coveredTop = 0,
  leastCovered = covered,
  isLeaving = false,
  onLeft,
  onChoose,
  failure,
  children,
}: MapViewProps) {
  // A window, everything that moves inside it, and the map itself.
  const frame = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapHandle>(null);
  const [failed, setFailed] = useState(false);
  /** Until the map can start, the page behind stays in view. */
  const [isStarted, setIsStarted] = useState(false);
  /** Goes up by one each time the map is started again. */
  const [attempt, setAttempt] = useState(0);
  const colors = useColors();

  // These read the newest props without redrawing the whole map when they change.
  const choose = useEffectEvent((stop: MapStop) => onChoose?.(stop));
  const parts = (): FullMapParts | null =>
    frame.current && inside.current && container.current
      ? { frame: frame.current, inside: inside.current, map: container.current }
      : null;
  const start = useEffectEvent((create: typeof createMap) => {
    const all = parts();
    if (!all) return;
    let showFullMap = () => {};
    const handle = create(all.map, {
      stops,
      isTrail,
      covered,
      coveredTop,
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
      onBlank: setFailed,
    });
    handle.showStops(stops, isTrail);
    handle.choose(chosenId);
    map.current = handle;
    // Trying again later happens in place.
    if (!isStarted) showFullMap = openFromSmallMap(all, handle.view());
    setIsStarted(true);
  });

  useEffect(() => {
    let isGone = false;
    loadMapCode().then(
      (code) => {
        if (!isGone) start(code.createMap);
      },
      () => {
        setIsStarted(true);
        setFailed(true);
      },
    );
    return () => {
      isGone = true;
      map.current?.remove();
      map.current = null;
    };
  }, [attempt]);

  function tryAgain() {
    setFailed(false);
    setAttempt((before) => before + 1);
  }
  const back = useEffectEvent(tryAgain);
  useEffect(() => (failed ? whenBack(() => back()) : undefined), [failed]);

  const leave = useEffectEvent(() => {
    const all = parts();
    const closing = all && map.current ? closeToSmallMap(all, map.current.view()) : null;
    void Promise.resolve(closing).then(() => onLeft?.());
  });
  useEffect(() => {
    if (isLeaving) leave();
  }, [isLeaving]);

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
        ref={frame}
        style={{
          ...FILL,
          overflow: 'hidden',
          isolation: 'isolate',
          background: colors.map.land,
          visibility: isStarted ? undefined : 'hidden',
        }}
      >
        <div ref={inside} style={{ ...FILL, transformOrigin: '0 0' }}>
          <div
            ref={container}
            style={
              {
                ...FILL,
                // Keeps the pins and the credit under whatever is over the map.
                isolation: 'isolate',
                '--least-covered': `${leastCovered}px`,
                ...cssColors(colors),
              } as CSSProperties
            }
          />
        </div>
      </div>
      {failed && !isLeaving && failure?.(tryAgain)}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
