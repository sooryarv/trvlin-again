import type { Borders } from '@/countries';
import { PIXEL } from '@/theme';
import type { Colors } from '@/theme';
import type { Country } from '@/trips';

import { createPainter, listCountries, MARGIN } from './createPainter';
import type { PlacedPin } from './drawPins';
import { leanTo, turnBetween } from './sphere';
import type { GlobeView } from './sphere';
import type { GlobePin, RestOn } from './types';
import { toWorld } from './world';
import type { World } from './world';

type Options = {
  colors: Colors;
  /** How it's turned at first, if it takes over from another globe. */
  from: GlobeView | null;
  /** Called with the chosen pin and where it is, or null when there isn't one to name. */
  onLabel: (label: Label | null) => void;
  /** Whether a tap opens the big globe right now. Otherwise it names a pin. */
  canGrow: () => boolean;
  onGrow: () => void;
};

/** The pin to name, and the others, so the name can keep off them. */
export type Label = PlacedPin & { others: PlacedPin[] };

/** What's on the globe, and what it comes to rest on. */
type Shown = { pins: GlobePin[]; countries: Country[]; restOn: RestOn | null };

/** What `Globe.web.tsx` can ask the globe to do. */
export type GlobeHandle = {
  show: (next: Shown) => void;
  /** Countries get their colours once their borders are here. */
  setBorders: (borders: Borders) => void;
  setColors: (colors: Colors) => void;
  /** Opens the big globe, for keyboards and VoiceOver. */
  grow: () => void;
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
/** How long it takes to turn when something changed, or when it takes over from another globe. */
const TURN = 900;
/** New countries fill in, and a new house drops, once the globe has almost come round to them. */
const FILL = { after: 350, takes: 800 };
const DROP = { after: 450, takes: 650, from: 46 };
/** A finger that moves less than this is a tap. */
const TAP_SLOP = 6;

type Spot = { latitude: number; longitude: number };

const isHome = ({ group }: GlobePin) => group === 'home';

/** How high the house is on its way down. It falls faster and faster, and bounces once. */
function liftAt(part: number): number {
  const fall = Math.min(1, part / 0.7);
  const bounce = Math.max(0, (part - 0.7) / 0.3);
  return (1 - fall ** 2) * DROP.from + Math.sin(bounce * Math.PI) * 4;
}

/** A small globe on the screen: how it's turned, where its middle is and its radius, in points. */
export type Seat = { view: GlobeView; x: number; y: number; radius: number };

/** The small globe that was tapped. The big one grows out of it, and goes back into it. */
type Tapped = {
  /** Where it is right now, or null if it isn't on the screen. */
  seat: () => Seat | null;
  /** There's only one globe, so the small one is gone while the big one is out. */
  hide: (isHidden: boolean) => void;
};

let tapped: Tapped | null = null;
export const tappedGlobe = () => tapped;

/** It only spins the first time the app opens, so it's never in the way after that. */
let hasSpun = false;

/** A globe drawn on a canvas. Flick it to spin it, or tap a pin to see its name. */
export function createGlobe(canvas: HTMLCanvasElement, options: Options): GlobeHandle {
  const painter = createPainter(canvas);
  if (!painter) {
    return {
      show: () => {},
      setBorders: () => {},
      setColors: () => {},
      grow: () => {},
      remove: () => {},
    };
  }

  const frameAround = canvas.parentElement ?? canvas;
  const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
  let { colors } = options;
  let view = options.from ?? START;
  let { pins, countries, restOn }: Shown = { pins: [], countries: [], restOn: null };
  let world: World | null = null;
  let placed: PlacedPin[] = [];
  let chosenId: string | null = null;
  let shown = '';
  /** What has just changed: a pin that became an X, the house, or what you added to a list. */
  let news: { since: number; endedId?: string; hasMoved: boolean; added: string[] } | null = null;
  let frame = 0;

  function draw() {
    // An even number of whole pixels keeps the globe round and every pixel square.
    const size = Math.floor(frameAround.clientWidth / PIXEL / 2) * 2;
    if (!size) return;
    painter!.resize(size, size);
    const elapsed = news ? performance.now() - news.since : Infinity;
    const partOf = ({ after = 0, takes }: { after?: number; takes: number }) =>
      Math.max(0, Math.min(1, (elapsed - after) / takes));
    const part = partOf({ takes: RING });
    placed = painter!.paint({
      view,
      ball: { x: size / 2, y: size / 2, radius: size / 2 - MARGIN },
      pins,
      listed: listCountries(countries, world, ({ code, list }) =>
        news?.added.includes(`${list} ${code}`) ? partOf(FILL) : 1,
      ),
      chosenId,
      homeLift: news?.hasMoved ? liftAt(partOf(DROP)) : 0,
      ring: news?.endedId && part < 1 ? { id: news.endedId, part } : null,
      colors,
    });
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
  function turnTo({ latitude, longitude }: Spot, duration: number, extra = 0) {
    turn(leanTo(latitude, longitude), duration, extra);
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
      return part < 1 || isBusy();
    });
  }

  /** Whether a country is still filling in or the house is still falling. */
  function isBusy() {
    if (!news) return false;
    const elapsed = performance.now() - news.since;
    return (
      (news.hasMoved && elapsed < DROP.after + DROP.takes) ||
      (news.added.length > 0 && elapsed < FILL.after + FILL.takes)
    );
  }

  /** Where to come to rest. A country isn't anywhere until its borders are here. */
  function findRest(): Spot | null {
    if (!restOn || 'latitude' in restOn) return restOn;
    const at = world?.lands[restOn.country]?.at;
    return at ? { latitude: at[0], longitude: at[1] } : null;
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
      // Nothing is left hanging halfway.
      news = null;
      draw();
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
      if (options.canGrow()) return grow();
      const { left, top } = canvas.getBoundingClientRect();
      tap(event.clientX - left, event.clientY - top);
    },
    { signal },
  );
  // The browser takes over when a finger moves up or down, so the page can scroll.
  canvas.addEventListener('pointercancel', () => (finger = null), { signal });

  function grow() {
    stop();
    chosenId = null;
    news = null;
    draw();
    tapped = self;
    options.onGrow();
  }

  const self: Tapped = {
    seat() {
      const { left, top, width } = canvas.getBoundingClientRect();
      if (!width) return null;
      const half = width / 2;
      return { view, x: left + half, y: top + half, radius: half - MARGIN * PIXEL };
    },
    hide: (isHidden) => (canvas.style.visibility = isHidden ? 'hidden' : ''),
  };

  const resizing = new ResizeObserver(draw);
  resizing.observe(frameAround);

  return {
    show(next) {
      const text = JSON.stringify(next);
      if (text === shown) return;
      const hasJustOpened = shown === '';
      shown = text;
      const before = { pins, countries };
      ({ pins, countries, restOn } = next);
      if (!pins.some(({ id }) => id === chosenId)) chosenId = null;

      news = null;
      // The globe only moves to show what's new, so there has to be something from before.
      if (!hasJustOpened && !prefersStill.matches) {
        const [old, home] = [before.pins, pins].map((all) => all.find(isHome));
        news = {
          since: performance.now(),
          endedId: pins.find(
            ({ id, group }) =>
              group === 'past' && before.pins.some((pin) => pin.id === id && pin.group !== 'past'),
          )?.id,
          hasMoved:
            home !== undefined &&
            (old?.latitude !== home.latitude || old.longitude !== home.longitude),
          added: countries
            .filter(({ code, list }) => !before.countries.some((c) => c.code === code && c.list === list))
            .map(({ code, list }) => `${list} ${code}`),
        };
      }
      const goesOn = hasJustOpened && options.from !== null;
      const rest = findRest();
      if (!rest) return goesOn ? turn(START, TURN) : draw();
      if (goesOn) turnTo(rest, TURN);
      else if (!hasSpun) turnTo(rest, 4200, 360);
      else turnTo(rest, hasJustOpened ? 0 : TURN);
      hasSpun = true;
    },
    setBorders(next) {
      const ready = toWorld(next);
      if (ready === world) return;
      const isLost = restOn !== null && !findRest();
      world = ready;
      const rest = findRest();
      if (!isLost || !rest) return draw();
      // The first country you tick waits for its borders, and fills in once they're here.
      if (news) news.since = performance.now();
      turnTo(rest, news ? TURN : 0);
    },
    setColors(next) {
      if (next === colors) return;
      colors = next;
      draw();
    },
    grow,
    remove() {
      if (tapped === self) tapped = null;
      stop();
      listening.abort();
      resizing.disconnect();
    },
  };
}
