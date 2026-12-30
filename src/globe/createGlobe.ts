import { PIXEL } from '@/theme';
import type { Colors } from '@/theme';

import { drawGlobe, MARGIN } from './drawGlobe';
import type { PlacedPin } from './drawGlobe';
import { turnBetween } from './sphere';
import type { GlobeView } from './sphere';
import type { GlobePin } from './types';

type Options = {
  colors: Colors;
  /** How it's turned at first, if it takes over from another globe. */
  from: GlobeView | null;
  /** Called with the chosen pin and where it is, or null when there isn't one to name. */
  onLabel: (label: Label | null) => void;
};

/** The pin to name, and the others, so the name can keep off them. */
export type Label = PlacedPin & { others: PlacedPin[] };

/** What `Globe.web.tsx` can ask the globe to do. */
export type GlobeHandle = {
  show: (pins: GlobePin[], restOn: string | null) => void;
  setColors: (colors: Colors) => void;
  remove: () => void;
};

/** How it's turned when there's nothing to turn to. */
const START: GlobeView = { longitude: -9, tilt: 20 };

/** How close a tap has to be to a pin, in points. */
const REACH = 26;
/** Closer than this and the finger is on the pin itself. */
const ON_PIN = 12;
/** How long the ring takes to spread from a pin that turned into an X, in milliseconds. */
const RING = 700;
/** How long it takes to turn when it takes over from another globe. */
const TAKE_OVER = 900;
/** A finger that moves less than this is a tap. */
const TAP_SLOP = 6;

/** It only spins the first time the app opens, so it's never in the way after that. */
let hasSpun = false;

/** A globe drawn on a canvas. Flick it to spin it, or tap a pin to see its name. */
export function createGlobe(canvas: HTMLCanvasElement, options: Options): GlobeHandle {
  const brush = canvas.getContext('2d');
  const mask = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!brush || !mask) return { show: () => {}, setColors: () => {}, remove: () => {} };

  const frameAround = canvas.parentElement ?? canvas;
  const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
  let { colors } = options;
  let view = options.from ?? START;
  let pins: GlobePin[] = [];
  let placed: PlacedPin[] = [];
  let chosenId: string | null = null;
  let shown = '';
  let ringing: { id: string; since: number } | null = null;
  let frame = 0;

  function draw() {
    // An even number of whole pixels keeps the globe round and every pixel square.
    const size = Math.floor(frameAround.clientWidth / PIXEL / 2) * 2;
    if (!size) return;
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      canvas.style.width = canvas.style.height = `${size * PIXEL}px`;
      mask!.canvas.width = mask!.canvas.height = size;
    }
    const part = ringing ? (performance.now() - ringing.since) / RING : 1;
    const ring = ringing && part < 1 ? { id: ringing.id, part } : null;
    placed = drawGlobe(brush!, mask!, { view, pins, chosenId, ring, colors });
    // The name waits until the globe is still.
    const chosen = placed.find(({ pin }) => pin.id === chosenId);
    const others = placed.filter((other) => other !== chosen);
    options.onLabel(!frame && chosen ? { ...chosen, others } : null);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  /** Draws every frame until `step` says it's finished. It's given the milliseconds so far. */
  function animate(step: (elapsed: number, sinceLast: number) => boolean) {
    stop();
    let start: number | null = null;
    let last = 0;
    const next = (now: number) => {
      start ??= now;
      const goesOn = step(now - start, Math.min(40, now - start - last));
      last = now - start;
      frame = goesOn ? requestAnimationFrame(next) : 0;
      draw();
    };
    frame = requestAnimationFrame(next);
  }

  /** Turns to a pin. `extra` adds whole turns on the way. */
  function turnTo({ latitude, longitude }: GlobePin, duration: number, extra = 0) {
    // Leaning only part of the way keeps the globe looking upright.
    turn({ longitude, tilt: Math.max(-28, Math.min(32, latitude * 0.6)) }, duration, extra);
  }

  /** Turns to another view, slowing down at the end. */
  function turn({ longitude, tilt }: GlobeView, duration: number, extra = 0) {
    const from = view;
    const degrees = turnBetween(from.longitude, longitude) + extra;
    const at = (part: number) => ({
      longitude: from.longitude + degrees * part,
      tilt: from.tilt + (tilt - from.tilt) * part,
    });
    if (prefersStill.matches || duration === 0) {
      stop();
      view = at(1);
      return draw();
    }
    animate((elapsed) => {
      const part = Math.min(1, elapsed / duration);
      view = at(1 - (1 - part) ** 3);
      return part < 1;
    });
  }

  /** Keeps turning after a flick, a little slower each frame. */
  function coast(speed: number) {
    let left = Math.max(-1.2, Math.min(1.2, speed));
    animate((_elapsed, sinceLast) => {
      view = { ...view, longitude: view.longitude + left * sinceLast };
      left *= Math.exp(-sinceLast / 650);
      return Math.abs(left) > 0.006;
    });
  }

  function tap(x: number, y: number) {
    const nearby = placed
      .map((spot) => ({ pin: spot.pin, away: Math.hypot(spot.x - x, spot.y - y) }))
      .filter(({ away }) => away < REACH)
      .sort((a, b) => a.away - b.away);
    const near = nearby.map(({ pin }) => pin);
    const under = nearby.filter(({ away }) => away < ON_PIN);
    if (near.length === 0) {
      chosenId = null;
      return draw();
    }
    // Right on one pin picks that pin. Between pins, or on it again, picks the next one along.
    const crowd = pins.filter((pin) => near.includes(pin));
    const current = crowd.findIndex((pin) => pin.id === chosenId);
    const isDirect = under.length === 1 && near[0].id !== chosenId;
    const next = isDirect || current < 0 ? near[0] : crowd[(current + 1) % crowd.length];
    chosenId = next.id;
    turnTo(next, 450);
  }

  let finger: { id: number; x: number; y: number; time: number; speed: number; moved: number } | null =
    null;
  let wasDragged = false;
  const listening = new AbortController();
  const { signal } = listening;

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (finger) return;
      stop();
      canvas.setPointerCapture(event.pointerId);
      const { pointerId: id, clientX: x, clientY: y, timeStamp: time } = event;
      finger = { id, x, y, time, speed: 0, moved: 0 };
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (event) => {
      if (finger?.id !== event.pointerId) return;
      const across = event.clientX - finger.x;
      if (finger.moved < TAP_SLOP) {
        const down = event.clientY - finger.y;
        finger.moved = Math.hypot(across, down);
        if (finger.moved < TAP_SLOP) return;
        // Mostly up or down means scrolling the page, so leave the globe alone.
        if (Math.abs(down) > Math.abs(across)) return void (finger = null);
      }
      // The surface under the finger moves with it.
      const degrees = (-across * 180) / Math.PI / (canvas.clientWidth / 2 - MARGIN * PIXEL);
      const time = Math.max(1, event.timeStamp - finger.time);
      finger = {
        ...finger,
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp,
        speed: finger.speed * 0.6 + (degrees / time) * 0.4,
      };
      chosenId = null;
      view = { ...view, longitude: view.longitude + degrees };
      draw();
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerup',
    (event) => {
      if (finger?.id !== event.pointerId) return;
      const { moved, speed, time } = finger;
      finger = null;
      wasDragged = moved >= TAP_SLOP;
      if (!wasDragged) return;
      // Holding still before letting go means "stop here", not a flick.
      const isFlick = event.timeStamp - time < 80 && Math.abs(speed) > 0.02;
      if (isFlick && !prefersStill.matches) coast(speed);
    },
    { signal },
  );
  // Listening for a click tells the browser this is something to tap. Without it, a tap on
  // a pin goes to the nearest button instead, which is the name of another trip.
  canvas.addEventListener(
    'click',
    (event) => {
      if (wasDragged) return;
      const { left, top } = canvas.getBoundingClientRect();
      tap(event.clientX - left, event.clientY - top);
    },
    { signal },
  );
  // The browser takes over when a finger moves up or down, so the page can scroll.
  canvas.addEventListener('pointercancel', () => (finger = null), { signal });

  const resizing = new ResizeObserver(draw);
  resizing.observe(frameAround);

  return {
    show(nextPins, restOn) {
      const next = JSON.stringify([nextPins, restOn]);
      if (next === shown) return;
      const hasJustOpened = shown === '';
      shown = next;
      const ended = nextPins.find(
        ({ id, group }) =>
          group === 'past' && pins.some((pin) => pin.id === id && pin.group !== 'past'),
      );
      ringing = ended && !prefersStill.matches ? { id: ended.id, since: performance.now() } : null;
      pins = nextPins;
      if (!pins.some(({ id }) => id === chosenId)) chosenId = null;
      const rest = pins.find(({ id }) => id === restOn);
      const goesOn = hasJustOpened && options.from !== null;
      if (!rest) return goesOn ? turn(START, TAKE_OVER) : draw();
      if (goesOn) turnTo(rest, TAKE_OVER);
      else if (!hasSpun) turnTo(rest, 4200, 360);
      else turnTo(rest, hasJustOpened ? 0 : 900);
      hasSpun = true;
    },
    setColors(next) {
      if (next === colors) return;
      colors = next;
      draw();
    },
    remove() {
      stop();
      listening.abort();
      resizing.disconnect();
    },
  };
}
