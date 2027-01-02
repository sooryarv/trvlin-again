import type { Borders } from '@/countries';
import { COUNTRIES } from '@/countries';
import { PIXEL } from '@/theme';
import type { Colors } from '@/theme';
import type { Country } from '@/trips';

import type { Sides } from './arrangeNames';
import { dipBetween, flyBetween, frameFor, slide, zoomAt } from './camera';
import type { Camera } from './camera';
import { tappedGlobe } from './createGlobe';
import { createNameTags } from './createNameTags';
import { createPainter, listCountries, MARGIN } from './createPainter';
import type { Listed } from './createPainter';
import { spotOn } from './drawPins';
import type { PlacedPin } from './drawPins';
import { findCountry, sizeOnScreen } from './findCountry';
import { listenToFingers } from './listenToFingers';
import type { Spot } from './listenToFingers';
import { leanTo } from './sphere';
import type { GlobePick, GlobePin, RestOn } from './types';
import { toWorld } from './world';
import type { World } from './world';

type Options = {
  colors: Colors;
  /** What someone tapped: a country, a pin, or null for the sea. */
  onPick: (pick: GlobePick | null) => void;
  /** Whether you're close, so there's a whole globe to go back to. */
  onNear: (isNear: boolean) => void;
};

/** What's on it, and what it faces if it didn't grow out of a small globe. */
type Shown = { pins: GlobePin[]; countries: Country[]; restOn: RestOn | null };

/** What `FullGlobe.web.tsx` can ask the globe to do. */
export type FullGlobeControls = {
  show: (next: Shown) => void;
  setBorders: (borders: Borders) => void;
  setColors: (colors: Colors) => void;
  /** How much of the screen is covered at the top and the bottom. It opens once it knows. */
  setCovered: (top: number, bottom: number) => void;
  /** Marks a country or a pin, and flies there. */
  pick: (pick: GlobePick | null) => void;
  /** Closer if it's more than 1, and further away if it's less. */
  zoom: (by: number) => void;
  /** Back to the whole globe. */
  showAll: () => void;
  /** Shrinks back into the small globe, if it came out of one. */
  close: (done: () => void) => void;
  remove: () => void;
};

/** How long it takes to grow out of the small globe, to go to something, and back. */
const GROW = 800;
const GO = 1100;
const BACK = 900;
/** How long it takes to make room for the card, or to settle after a finger let go. */
const SETTLE = 300;
/** How long it takes to appear and go if it doesn't grow or shrink. */
const FADE = 300;
/** From the whole globe to the closest, as its radius in our big pixels. */
const CLOSEST = 3000;
/** Borders start to appear a little closer than the whole globe, and are all there by 2. */
const BORDERS = { from: 1.15, over: 0.9 };
/** From here on there's a whole globe to go back to, and countries have names. */
const NEAR = 1.25;
/** A country always gets at least this close, and a pin this close. */
const COUNTRY = 1.75;
const PIN = 2.2;
/** A country needs to be this big before it gets a name, in points. */
const NAMED = 14;
/** How close a tap has to be to a pin, in points. Apple asks for 44 across. */
const ON_PIN = 22;
/** One press on plus, or on minus the other way round. */
const STEP = 1.8;
/** How far one press on an arrow key turns it, in our big pixels. */
const TURN = 20;
/** The dot patterns repeat after this many points, so both globes can line up. */
const PATTERN = 12 * PIXEL;

const NAMES = new Map(COUNTRIES.map(({ code, name }) => [code, name]));
const ease = (part: number) => (part < 0.5 ? 4 * part ** 3 : 1 - (-2 * part + 2) ** 3 / 2);
const keep = (least: number, value: number, most: number) => Math.max(least, Math.min(most, value));

/** What a flight ends on. That's in the middle of the screen, unless it says where. */
type Target = Omit<Camera, 'x' | 'y'> & Partial<Spot>;

/**
 * A globe as big as the screen. You can turn it every way, pinch it, and tap a country or a pin.
 * It grows out of the small globe that was tapped.
 */
export function createFullGlobe(
  frameAround: HTMLElement,
  canvas: HTMLCanvasElement,
  nameFrame: HTMLElement,
  options: Options,
): FullGlobeControls | null {
  const painter = createPainter(canvas);
  if (!painter) return null;

  const nameTags = createNameTags(nameFrame);
  const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
  let { colors } = options;
  let { pins, countries, restOn }: Shown = { pins: [], countries: [], restOn: null };
  let listed: Listed[] = [];
  let world: World | null = null;
  let chosen: GlobePick | null = null;
  let camera: Camera = { longitude: -9, tilt: 20, radius: 1, x: 0, y: 0 };
  let covered = { top: 0, bottom: 0 };
  /** How big the screen is, and where the canvas starts. It can start a little outside. */
  let screen = { width: 0, height: 0, left: 0, top: 0 };
  let phase: 'waiting' | 'open' | 'closing' = 'waiting';
  let placed: PlacedPin[] = [];
  let isNear = false;
  let frame = 0;
  let isFlying = false;
  let naming: ReturnType<typeof setTimeout> | undefined;

  const room = () => Math.max(120, screen.height - covered.top - covered.bottom);
  /** How big the whole globe is: as big as fits between the buttons and the card. */
  const whole = () => Math.max(60, Math.min(screen.width / 2 - 14, room() / 2 - 16)) / PIXEL;
  const middle = (): Spot => ({
    x: (screen.width / 2 - screen.left) / PIXEL,
    y: (covered.top + room() / 2 - screen.top) / PIXEL,
  });
  const nearness = () => camera.radius / whole();
  const isMine = (code: string) => countries.some((country) => country.code === code);

  /** Where the small globe is right now, as a camera. */
  function seat(): Camera | null {
    const small = tappedGlobe()?.seat();
    if (!small) return null;
    const { left, top } = frameAround.getBoundingClientRect();
    // Both globes share their dots, so what's left after that is only a rounding error.
    const neat = (at: number) => Math.round((at / PIXEL) * 100) / 100;
    return {
      ...small.view,
      radius: small.radius / PIXEL,
      x: neat(small.x - left - screen.left),
      y: neat(small.y - top - screen.top),
    };
  }

  /** Makes the canvas fill the screen, with its dots right on top of those of the small globe. */
  function resize() {
    const { clientWidth: width, clientHeight: height } = frameAround;
    screen = { width, height, left: 0, top: 0 };
    const small = tappedGlobe()?.seat();
    if (small) {
      const { left, top } = frameAround.getBoundingClientRect();
      const start = (at: number) => {
        const edge = at - small.radius - MARGIN * PIXEL;
        return (((edge % PATTERN) + PATTERN) % PATTERN) - PATTERN;
      };
      screen = { ...screen, left: start(small.x - left), top: start(small.y - top) };
    }
    canvas.style.left = `${screen.left}px`;
    canvas.style.top = `${screen.top}px`;
    painter!.resize(
      Math.ceil((width - screen.left) / PIXEL),
      Math.ceil((height - screen.top) / PIXEL),
    );
  }

  function draw() {
    if (phase === 'waiting' || !screen.width) return;
    placed = painter!.paint({
      view: camera,
      ball: camera,
      detail: keep(0, (nearness() - BORDERS.from) / BORDERS.over, 1),
      world,
      listed,
      chosen: chosen && 'country' in chosen ? (world?.lands[chosen.country] ?? null) : null,
      pins,
      chosenId: chosen && 'pin' in chosen ? chosen.pin : null,
      colors,
    });
    nameTags.follow(onScreen);
  }

  /** Draws once for the next picture, however often fingers move before that. */
  function drawSoon() {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      draw();
    });
  }

  /** Where a place is on the screen, in points. */
  function onScreen({ latitude, longitude }: { latitude: number; longitude: number }) {
    const { x, y, isNear } = spotOn(camera, camera, latitude, longitude);
    return {
      x: Math.round(x * PIXEL + screen.left),
      y: Math.round(y * PIXEL + screen.top),
      isNear,
    };
  }

  function clearNames() {
    clearTimeout(naming);
    nameTags.clear();
  }

  /** Once it's still, your countries get their names, as far as there's room. */
  function showNames() {
    clearNames();
    tellNear();
    if (!world || phase !== 'open' || nearness() < NEAR) return;
    const wanted = [...new Set(countries.map(({ code }) => code))].flatMap((code) => {
      const land = world!.lands[code];
      const size = land ? sizeOnScreen(land, camera) : 0;
      // The card already names the one you picked.
      if (size < NAMED || (chosen && 'country' in chosen && chosen.country === code)) return [];
      const [latitude, longitude] = land.at;
      return [{ latitude, longitude, size, name: NAMES.get(code) ?? code }];
    });
    const { width, height, left, top } = screen;
    const pinSpots = placed.map(({ x, y }) => ({ x: x + left, y: y + top }));
    nameTags.show(wanted, onScreen, pinSpots, findButtons(), [
      4,
      covered.top + 4,
      width - 4,
      height - covered.bottom - 4,
    ]);
  }

  /** Where the buttons over the globe are. */
  function findButtons(): Sides[] {
    const frameBox = frameAround.getBoundingClientRect();
    return [...frameAround.querySelectorAll('[role=button]')].map((button) => {
      const { left, top, right, bottom } = button.getBoundingClientRect();
      const [x, y] = [frameBox.left, frameBox.top];
      return [left - x, top - y, right - x, bottom - y];
    });
  }

  function nameSoon() {
    clearTimeout(naming);
    naming = setTimeout(showNames, 140);
  }

  function tellNear() {
    const next = phase === 'open' && (chosen !== null || nearness() > NEAR);
    if (next === isNear) return;
    isNear = next;
    options.onNear(next);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    isFlying = false;
  }

  /** Draws every frame until `step` says it's finished. It's given the milliseconds since the last. */
  function animate(step: (sinceLast: number, elapsed: number) => boolean, done = showNames) {
    stop();
    const start = performance.now();
    let last = start;
    const next = (now: number) => {
      const goesOn = step(keep(0, now - last, 50), Math.max(0, now - start));
      last = now;
      draw();
      if (goesOn) return void (frame = requestAnimationFrame(next));
      frame = 0;
      isFlying = false;
      done();
    };
    frame = requestAnimationFrame(next);
  }

  /** Flies to another view. It keeps asking which, because the card can change size meanwhile. */
  function fly(to: () => Target, duration: number, done = showNames) {
    const from = camera;
    const end = () => ({ ...middle(), ...to() });
    clearNames();
    if (prefersStill.matches || duration === 0) {
      stop();
      camera = end();
      draw();
      return done();
    }
    const dip = dipBetween(from, end(), screen.width / PIXEL);
    animate((_sinceLast, elapsed) => {
      const part = Math.min(1, elapsed / duration);
      camera = part < 1 ? flyBetween(from, end(), ease(part), dip) : end();
      return part < 1;
    }, done);
    isFlying = true;
  }

  const limit = (radius: number) => keep(whole(), radius, CLOSEST);

  /** Bit by bit back to the middle of the screen, if it was caught on its way there. */
  function settle(sinceLast: number): boolean {
    const part = 1 - Math.exp(-sinceLast / 110);
    const to = middle();
    const radius = limit(camera.radius);
    const isOff =
      Math.hypot(to.x - camera.x, to.y - camera.y) > 0.3 || Math.abs(radius - camera.radius) > 0.3;
    camera = {
      ...camera,
      x: isOff ? camera.x + (to.x - camera.x) * part : to.x,
      y: isOff ? camera.y + (to.y - camera.y) * part : to.y,
      radius: isOff ? camera.radius + (radius - camera.radius) * part : radius,
    };
    return isOff;
  }

  /** Closer or further away, smoothly, around a spot. */
  function zoom(by: number, { x, y }: Spot = camera) {
    clearNames();
    const end = limit(camera.radius * by);
    if (prefersStill.matches) {
      stop();
      camera = zoomAt(camera, end, x, y);
      draw();
      return showNames();
    }
    animate((sinceLast) => {
      const left = Math.log(end / camera.radius) * Math.exp(-sinceLast / 90);
      const isDone = Math.abs(left) < 0.004;
      camera = zoomAt(camera, isDone ? end : end / Math.exp(left), x, y);
      return settle(sinceLast) || !isDone;
    });
  }

  /** Keeps turning after a flick, a little slower each frame. */
  function coast(across: number, down: number) {
    let speed = { across, down };
    animate((sinceLast) => {
      camera = slide(camera, speed.across * sinceLast, speed.down * sinceLast);
      const slower = Math.exp(-sinceLast / 320);
      speed = { across: speed.across * slower, down: speed.down * slower };
      const isSettling = settle(sinceLast);
      return isSettling || Math.hypot(speed.across, speed.down) > 0.008;
    });
  }

  function pick(next: GlobePick | null) {
    chosen = next;
    tellNear();
    if (!next) {
      draw();
      return nameSoon();
    }
    if (phase !== 'open') return;
    if ('country' in next) {
      const land = world?.lands[next.country];
      // It's picked already, and it goes there once the borders are here.
      if (!land) return;
      return fly(() => {
        const [width, height] = [(screen.width - 36) / PIXEL, (room() * 0.62) / PIXEL];
        const { radius, ...view } = frameFor(land.box, width, height);
        return { ...view, radius: keep(whole() * COUNTRY, radius, CLOSEST) };
      }, GO);
    }
    const pin = pins.find(({ id }) => id === next.pin);
    if (!pin) return;
    const { radius } = camera;
    const view = { longitude: pin.longitude, tilt: keep(-80, pin.latitude, 80) };
    fly(() => ({ ...view, radius: Math.max(radius, whole() * PIN) }), GO);
  }

  function tap(spot: Spot) {
    const away = (pin: PlacedPin) => Math.hypot(pin.x - spot.x * PIXEL, pin.y - spot.y * PIXEL);
    const [nearest] = [...placed].sort((a, b) => away(a) - away(b));
    if (nearest && away(nearest) < ON_PIN) return options.onPick({ pin: nearest.pin.id });
    const country = world && findCountry(world, camera, spot, isMine);
    options.onPick(country ? { country } : null);
  }

  /** Where to look when it didn't grow out of a small globe. */
  function restingView() {
    const at = restOn && ('country' in restOn ? world?.lands[restOn.country]?.at : restOn);
    if (!at) return camera;
    return Array.isArray(at) ? leanTo(at[0], at[1]) : leanTo(at.latitude, at.longitude);
  }

  function open() {
    resize();
    if (!screen.width) return;
    phase = 'open';
    const small = seat();
    const grows = small !== null && !prefersStill.matches;
    camera = small ?? { ...camera, ...restingView(), ...middle(), radius: whole() };
    draw();
    if (grows) tappedGlobe()?.hide(true);
    else canvas.animate({ opacity: [0, 1] }, FADE);
    const { longitude, tilt } = camera;
    fly(
      () => ({ longitude, tilt, radius: whole() }),
      grows ? GROW : 0,
      () => {
        if (chosen) pick(chosen);
        else showNames();
      },
    );
  }

  const listening = new AbortController();
  listenToFingers(
    canvas,
    {
      isOn: () => phase === 'open',
      onGrab() {
        stop();
        clearTimeout(naming);
      },
      onSlide(across, down) {
        camera = slide(camera, across, down);
        drawSoon();
      },
      onPinch(by, { x, y }) {
        // It gives a little when it can't get any smaller, and then goes back by itself.
        const radius = keep(whole() * 0.9, camera.radius * by, CLOSEST);
        camera = zoomAt(camera, radius, x, y);
        drawSoon();
      },
      onLetGo: (across, down) => (prefersStill.matches ? coast(0, 0) : coast(across, down)),
      onTap: tap,
      onDoubleTap: (spot) => zoom(2, spot),
      onWheel(by, { x, y }) {
        stop();
        camera = { ...zoomAt(camera, limit(camera.radius * by), x, y), ...middle() };
        drawSoon();
        nameSoon();
      },
    },
    listening.signal,
  );
  canvas.addEventListener(
    'keydown',
    (event) => {
      if (phase !== 'open' || event.metaKey || event.ctrlKey || event.altKey) return;
      const turns: Record<string, [across: number, down: number]> = {
        ArrowLeft: [TURN, 0],
        ArrowRight: [-TURN, 0],
        ArrowUp: [0, TURN],
        ArrowDown: [0, -TURN],
      };
      const turn = turns[event.key];
      if (turn) {
        stop();
        camera = { ...slide(camera, ...turn), ...middle() };
        drawSoon();
        nameSoon();
      } else if (event.key === '+' || event.key === '=') zoom(STEP);
      else if (event.key === '-') zoom(1 / STEP);
      else return;
      event.preventDefault();
    },
    { signal: listening.signal },
  );

  const resizing = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = frameAround;
    // A page behind another has no size, and it's the same again once it's back.
    if (phase !== 'open' || !clientWidth) return;
    if (clientWidth === screen.width && clientHeight === screen.height) return;
    const ratio = nearness();
    stop();
    resize();
    camera = { ...camera, ...middle(), radius: whole() * ratio };
    draw();
    showNames();
  });
  resizing.observe(frameAround);

  return {
    show(next) {
      ({ pins, countries, restOn } = next);
      listed = listCountries(countries, world);
      draw();
      if (phase === 'open' && !frame) nameSoon();
    },
    setBorders(next) {
      const ready = toWorld(next);
      if (ready === world) return;
      world = ready;
      listed = listCountries(countries, world);
      if (phase !== 'open') return;
      if (chosen && !isFlying) return pick(chosen);
      draw();
      if (!frame) showNames();
    },
    setColors(next) {
      if (next === colors) return;
      colors = next;
      draw();
    },
    setCovered(top, bottom) {
      const ratio = nearness();
      covered = { top, bottom };
      if (phase === 'waiting') return open();
      // A flight finds out by itself.
      if (phase === 'closing' || isFlying) return;
      const { longitude, tilt } = camera;
      fly(() => ({ longitude, tilt, radius: Math.min(CLOSEST, whole() * ratio) }), SETTLE);
    },
    pick,
    zoom: (by) => zoom(by),
    showAll() {
      chosen = null;
      const { longitude, tilt } = camera;
      fly(() => ({ longitude, tilt: leanTo(tilt, 0).tilt, radius: whole() }), BACK);
    },
    close(done) {
      const small = seat();
      phase = 'closing';
      chosen = null;
      clearNames();
      if (small && !prefersStill.matches) {
        return fly(
          () => small,
          GROW,
          () => {
            tappedGlobe()?.hide(false);
            done();
          },
        );
      }
      stop();
      tappedGlobe()?.hide(false);
      canvas.animate({ opacity: [1, 0] }, { duration: FADE, fill: 'forwards' }).onfinish = done;
    },
    remove() {
      tappedGlobe()?.hide(false);
      stop();
      clearTimeout(naming);
      listening.abort();
      resizing.disconnect();
    },
  };
}
