import './dayFacts.css';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { useColors } from '@/theme';

import { factsText } from './dayNames';
import type { Facts } from './dayNames';

/** How long the wheels turn, and how long the number stays red after that, in milliseconds. */
const ROLL = 900;
const STAYS_RED = 350;
/** Most days are shorter than 1000 of either unit, so three wheels before the point are ready to turn. */
const WHEELS = 3;
const NOTHING = '0.0';

/** The small text of a day's card. The distance rolls like the counter in a car. */
export function DayFacts({ facts }: { facts: Facts }) {
  const { accent } = useColors();
  const { when, unit } = facts;
  const length = facts.length ?? NOTHING;
  const number = useRef<HTMLSpanElement>(null);
  /** What the wheels show. It's one frame behind, so a first distance has 0.0 to roll from. */
  const [shown, setShown] = useState(length);
  /** The last distance that finished rolling. */
  const [settled, setSettled] = useState(length);

  useEffect(() => {
    // The browser has to have seen the old number, or it goes straight to the new one.
    number.current?.getBoundingClientRect();
    const frame = requestAnimationFrame(() => setShown(length));
    const timer = setTimeout(() => setSettled(length), ROLL + STAYS_RED);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [length]);

  if (facts.length === null) return when;

  const [whole, tenths] = shown.split('.');
  const digits = [...whole.padStart(WHEELS)];
  return (
    <>
      {/* VoiceOver reads this as one line, and never the wheels. */}
      <span className="facts-to-read">{factsText(facts)}</span>
      <span aria-hidden>
        {when} ·{' '}
        <span
          ref={number}
          className={length === settled ? 'rolling' : 'rolling is-changing'}
          style={{ '--roll': `${ROLL}ms`, '--red': accent } as CSSProperties}
        >
          {digits.map((digit, index) => (
            // Counted from the point, so the ones stay the ones when a wheel joins in front.
            <Wheel key={digits.length - index} digit={digit} />
          ))}
          .<Wheel digit={tenths} />
        </span>{' '}
        {unit} in a straight line
      </span>
    </>
  );
}

/** One digit, on a strip from 0 to 9. A space is a wheel that isn't needed yet. */
function Wheel({ digit }: { digit: string }) {
  return (
    <span
      className={digit === ' ' ? 'wheel is-spare' : 'wheel'}
      style={{ '--digit': Number(digit) } as CSSProperties}
    />
  );
}
