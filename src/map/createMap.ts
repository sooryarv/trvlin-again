import { LngLatBounds, Map, Marker, setWorkerUrl } from 'maplibre-gl';
import type { GeoJSONSource } from 'maplibre-gl';

import type { Colors } from '@/theme';

import type { FlatView } from './flatView';
import { mapStyle, START_VIEW, TRAIL } from './mapStyle';
import { changesIn, hopPins, landPins } from './pinMoves';
import { trailBetween } from './trail';
import type { Coordinates, MapStop } from './types';
import { whenBack } from './whenBack';
import { WORKER_URL } from './workerUrl';

setWorkerUrl(WORKER_URL);

type Options = {
  /** The map opens with all of these in view. */
  stops: MapStop[];
  colors: Colors;
  /** 1 is the normal text size. */
  textScale: number;
  isTrail: boolean;
  /** How much of the bottom is behind something else. */
  covered: number;
  /** The same for the top. */
  coveredTop: number;
  onChoose: (stop: MapStop) => void;
  onReady: () => void;
  /** The map never appeared, so there's nothing to look at. */
  onFail: () => void;
  /** Whether there's only empty paper to look at, because this part of the map didn't arrive. */
  onBlank: (isBlank: boolean) => void;
};

/** What the rest of `src/map` can ask a map to do. */
export type MapHandle = {
  showStops: (stops: MapStop[], isTrail: boolean) => void;
  /** Makes one pin stand out, and moves the map only if that pin is out of sight. */
  choose: (id: string | null) => void;
  setCovered: (covered: number) => void;
  /** Switches between the day and night maps, without moving the view. */
  setColors: (colors: Colors) => void;
  /** What it's looking at. */
  view: () => FlatView;
  remove: () => void;
};

/** Draws a map inside an element. */
export function createMap(container: HTMLElement, options: Options): MapHandle {
  const { textScale, coveredTop } = options;
  let { stops, covered } = options;
  let shownColors = options.colors;
  let trail = trailBetween(options.isTrail ? options.stops : []);
  let shown = '';
  let map: Map;
  try {
    map = new Map({
      container,
      style: mapStyle({ colors: options.colors, trail, textScale }),
      center: [START_VIEW.longitude, START_VIEW.latitude],
      zoom: START_VIEW.zoom,
      // Show the credit in full, not folded into a button. The map data's licence asks for it.
      attributionControl: { compact: false },
      // North stays up, so nobody gets lost and we don't need a compass button.
      dragRotate: false,
      touchPitch: false,
    });
  } catch {
    // The browser can't draw maps at all, for example with WebGL turned off.
    options.onFail();
    const nothing = () => {};
    return {
      showStops: nothing,
      choose: nothing,
      setCovered: nothing,
      setColors: nothing,
      view: () => START_VIEW,
      remove: nothing,
    };
  }
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();

  /** Whether all the stops are framed. Not any more once someone moves the map themselves. */
  let isFramed = false;
  map.on('movestart', (event) => {
    if (event.originalEvent) isFramed = false;
  });

  /** Where the map will be once all the stops are framed. */
  let goal: ReturnType<Map['cameraForBounds']>;

  /** Shows every stop in the part of the map that isn't covered. */
  function frame(move: 'jump' | 'glide' | 'fly') {
    if (stops.length === 0) return;
    const room = container.clientHeight - covered - coveredTop;
    // Space for the pins, but never so much that a short map has no room left.
    const padding = Math.min(56, room / 4);
    const bounds = boundsOf(stops);
    const options = {
      padding: {
        top: padding + coveredTop,
        left: padding,
        right: padding,
        bottom: padding + covered,
      },
      // Never so close that a single stop loses its surroundings.
      maxZoom: 15,
    };
    isFramed = true;
    goal = map.cameraForBounds(bounds, options);
    // MapLibre skips the movement by itself for Reduce Motion.
    if (move === 'fly') map.fitBounds(bounds, options);
    else if (move === 'glide') map.fitBounds(bounds, { ...options, linear: true, duration: 300 });
    else map.jumpTo(goal ?? {});
  }
  frame('jump');

  let pins: { id: string; marker: Marker }[] = [];
  let chosen: string | null = null;
  /** Pins that are about to land or hop, once the map is where it's going. */
  let waiting: { start: () => void }[] = [];

  function movePins() {
    waiting.forEach((pin) => pin.start());
    waiting = [];
  }
  // A flight slows down so much that its last bit would be a wait, so the pins don't wait for it.
  map.on('move', () => {
    if (!waiting.length || !goal?.center || goal.zoom === undefined) return;
    const away = map.project(goal.center).dist(map.project(map.getCenter()));
    if (away < 60 && Math.abs(goal.zoom - map.getZoom()) < 0.3) movePins();
  });
  // Someone who grabs the map ends its flight too.
  map.on('moveend', movePins);

  // The trail is part of the map drawing, so it has to wait for the map's style.
  const drawTrail = () => map.getSource<GeoJSONSource>(TRAIL)?.setData(trail);
  map.on('style.load', drawTrail);

  // One missing tile is fine. Not reaching the map data at all, or seeing nothing, is not.
  let isReady = false;
  let hasFailed = false;
  let isMissingTiles = false;
  map.on('load', () => {
    // MapLibre also says "load" after giving up on the map data.
    if (hasFailed) return;
    isReady = true;
    options.onReady();
  });
  map.on('error', (event) => {
    console.warn('Map problem:', event.error?.message);
    if ('tile' in event) {
      isMissingTiles = true;
    } else if (!isReady) {
      hasFailed = true;
      options.onFail();
    }
  });
  map.on('idle', () => {
    if (!isReady) return;
    const isDrawn = () => map.queryRenderedFeatures().some(({ source }) => source !== TRAIL);
    options.onBlank(isMissingTiles && !isDrawn());
  });
  // MapLibre doesn't ask again for tiles that failed, so start the drawing over.
  const stopWaiting = whenBack(() => {
    if (!isMissingTiles) return;
    isMissingTiles = false;
    map.setStyle(mapStyle({ colors: shownColors, trail, textScale }), { diff: false });
  });

  const place = (element: HTMLElement, { latitude, longitude }: Coordinates) =>
    // Without subpixel positions, pins would snap to whole pixels and jiggle.
    new Marker({ element, subpixelPositioning: true }).setLngLat([longitude, latitude]).addTo(map);

  return {
    showStops(nextStops, isTrail) {
      // Compare the places themselves, so redrawing the screen never moves the map.
      const next = JSON.stringify([nextStops, isTrail]);
      if (next === shown) return;
      // The first time, the map is already unfolding, so nothing else moves.
      const isFirst = shown === '';
      const ids = nextStops.map(({ id }) => id);
      const { arrived, moved } = changesIn(
        pins.map(({ id }) => id),
        ids,
      );
      stops = nextStops;
      pins.forEach(({ marker }) => marker.remove());
      pins = stops.map((stop, index) => ({
        id: stop.id,
        marker: place(stopPin(stop, isTrail ? index + 1 : null, options.onChoose), stop),
      }));
      trail = trailBetween(isTrail ? stops : []);
      drawTrail();
      // An empty day keeps the view where it was.
      if (!isFirst) frame('fly');
      shown = next;
      // Only now, because setting off ends the flight before this one.
      const pinsOf = (wanted: string[]) =>
        pins.filter(({ id }) => wanted.includes(id)).map(({ marker }) => marker.getElement());
      waiting = isFirst ? [] : [landPins(pinsOf(arrived)), hopPins(pinsOf(moved))];
      if (!map.isMoving()) movePins();
    },
    choose(id) {
      for (const pin of pins) {
        const element = pin.marker.getElement();
        if (pin.id === id) element.setAttribute('aria-current', 'true');
        else element.removeAttribute('aria-current');
      }
      if (id === chosen) return;
      chosen = id;
      const marker = pins.find((pin) => pin.id === id)?.marker;
      if (!marker || isFramed) return;
      const { x, y } = map.project(marker.getLngLat());
      const edge = 24;
      const isInSight =
        x > edge &&
        x < container.clientWidth - edge &&
        y > edge + coveredTop &&
        y < container.clientHeight - covered - edge;
      if (!isInSight)
        map.easeTo({ center: marker.getLngLat(), offset: [0, (coveredTop - covered) / 2] });
    },
    setCovered(next) {
      // When almost nothing shows, moving the map would only be a distraction.
      if (next === covered || next > container.clientHeight * 0.7) return;
      const change = next - covered;
      covered = next;
      if (isFramed) frame('glide');
      // Someone chose this view, so keep the middle of it in the middle of what's left.
      else map.panBy([0, change / 2], { duration: 300 });
    },
    setColors(colors) {
      if (colors === shownColors) return;
      shownColors = colors;
      map.setStyle(mapStyle({ colors, trail, textScale }));
    },
    view() {
      const { lat: latitude, lng: longitude } = map.getCenter();
      return { latitude, longitude, zoom: map.getZoom() };
    },
    remove() {
      stopWaiting();
      map.remove();
    },
  };
}

function boundsOf(stops: MapStop[]) {
  const bounds = new LngLatBounds();
  stops.forEach((stop) => bounds.extend([stop.longitude, stop.latitude]));
  return bounds;
}

/** A pin you can tap: a number on a trail, or a plain ring for a place in Maybe. */
function stopPin(stop: MapStop, number: number | null, onChoose: (stop: MapStop) => void) {
  // `mapView.css` draws it, in the colours `MapView` sets.
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = number ? 'stop-pin' : 'stop-pin maybe-pin';
  // MapLibre moves the button, so what you see is inside it, where it can move by itself.
  const face = document.createElement('span');
  face.textContent = number ? String(number) : '';
  pin.append(face);
  // VoiceOver reads this instead of just a number.
  pin.setAttribute('aria-label', number ? `Stop ${number}: ${stop.name}` : stop.name);
  pin.addEventListener('click', () => onChoose(stop));
  return pin;
}
