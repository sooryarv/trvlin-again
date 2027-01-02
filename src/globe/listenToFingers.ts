import { PIXEL } from '@/theme';

/** A spot on the canvas, in our big pixels. */
export type Spot = { x: number; y: number };

type Listeners = {
  /** Whether it listens at all right now. */
  isOn: () => boolean;
  /** A finger landed, so whatever was moving stops. */
  onGrab: () => void;
  onSlide: (across: number, down: number) => void;
  /** Two fingers got this much further apart, with this spot between them. */
  onPinch: (by: number, between: Spot) => void;
  /** All fingers are gone. After a flick there's still some speed, in big pixels a millisecond. */
  onLetGo: (across: number, down: number) => void;
  onTap: (spot: Spot) => void;
  onDoubleTap: (spot: Spot) => void;
  /** A mouse wheel, or two fingers on a trackpad. */
  onWheel: (by: number, spot: Spot) => void;
};

/** A finger that moves less than this is a tap. */
const TAP_SLOP = 3;
/** Two taps this soon after each other belong together. */
const DOUBLE = 300;
/** Holding still for this long before letting go means "stop here", not a flick. */
const STILL = 80;
/** Slower than this is no flick either. */
const SLOW = 0.03;

/** Turns fingers, a mouse or a trackpad on a canvas into slides, pinches and taps. */
export function listenToFingers(
  canvas: HTMLCanvasElement,
  { isOn, onGrab, onSlide, onPinch, onLetGo, onTap, onDoubleTap, onWheel }: Listeners,
  signal: AbortSignal,
) {
  const fingers = new Map<number, Spot>();
  let speed = { across: 0, down: 0 };
  /** How far the only finger has moved. Once there's a second one, it can't be a tap any more. */
  let moved = 0;
  let lastMove = 0;
  let lastTap = -Infinity;

  const spotOf = ({ clientX, clientY }: MouseEvent): Spot => {
    const { left, top } = canvas.getBoundingClientRect();
    return { x: (clientX - left) / PIXEL, y: (clientY - top) / PIXEL };
  };

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (!isOn() || event.button !== 0) return;
      onGrab();
      canvas.setPointerCapture(event.pointerId);
      if (fingers.size === 0) moved = 0;
      fingers.set(event.pointerId, spotOf(event));
      speed = { across: 0, down: 0 };
      lastMove = event.timeStamp;
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (event) => {
      const was = fingers.get(event.pointerId);
      if (!was || !isOn()) return;
      const now = spotOf(event);
      const [across, down] = [now.x - was.x, now.y - was.y];
      const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
      if (other) {
        moved = Infinity;
        // Two fingers turn it together, and how far they are apart decides how big it is.
        onSlide(across / 2, down / 2);
        const before = Math.hypot(was.x - other.x, was.y - other.y);
        const apart = Math.hypot(now.x - other.x, now.y - other.y);
        const between = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
        if (before > 4 && apart > 4) onPinch(apart / before, between);
      } else {
        // Until it's clear that it isn't a tap, the globe stays where it is.
        if (moved < TAP_SLOP) moved = Math.hypot(across, down);
        if (moved < TAP_SLOP) return;
        onSlide(across, down);
        const time = Math.max(1, event.timeStamp - lastMove);
        speed = {
          across: speed.across * 0.6 + (across / time) * 0.4,
          down: speed.down * 0.6 + (down / time) * 0.4,
        };
      }
      fingers.set(event.pointerId, now);
      lastMove = event.timeStamp;
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerup',
    (event) => {
      if (!fingers.delete(event.pointerId) || fingers.size > 0 || !isOn()) return;
      if (moved < TAP_SLOP) {
        const isDouble = event.timeStamp - lastTap < DOUBLE;
        lastTap = isDouble ? -Infinity : event.timeStamp;
        return (isDouble ? onDoubleTap : onTap)(spotOf(event));
      }
      const isFlick =
        moved < Infinity &&
        event.timeStamp - lastMove < STILL &&
        Math.hypot(speed.across, speed.down) > SLOW;
      onLetGo(isFlick ? speed.across : 0, isFlick ? speed.down : 0);
    },
    { signal },
  );
  canvas.addEventListener(
    'pointercancel',
    ({ pointerId }) => {
      if (fingers.delete(pointerId) && fingers.size === 0 && isOn()) onLetGo(0, 0);
    },
    { signal },
  );
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      // A pinch on a trackpad comes in as a wheel too, in smaller steps.
      if (isOn()) onWheel(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0022)), spotOf(event));
    },
    { signal, passive: false },
  );
}
