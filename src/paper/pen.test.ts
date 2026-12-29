import { depthsOf, movePen, penGoal, stepsUntil } from './pen';

/** A trail straight down a 2000 point page. */
const steps = Array.from({ length: 1000 }, (_, y) => ({ x: 9, y }));
const depths = depthsOf(steps);
const PHONE = { screen: 700, page: 2000 };

test('a page draws its trail as far as you look, not all the way down', () => {
  const drawn = stepsUntil(depths, penGoal({ ...PHONE, top: 0 }));
  expect(depths[drawn - 1]).toBeGreaterThan(400);
  expect(depths[drawn - 1]).toBeLessThan(PHONE.screen);
});

test('at the end of the page the whole trail is there', () => {
  expect(stepsUntil(depths, penGoal({ ...PHONE, top: 1300 }))).toBe(steps.length);
  // The iPhone lets a page be pulled past its end for a moment.
  expect(stepsUntil(depths, penGoal({ ...PHONE, top: 1360 }))).toBe(steps.length);
});

test('a page that fits on the screen gets its whole trail', () => {
  expect(penGoal({ top: 0, screen: 700, page: 700 })).toBeGreaterThan(700);
  expect(penGoal({ top: 0, screen: 700, page: 500 })).toBeGreaterThan(500);
});

test('scrolling down never asks for less trail', () => {
  const goals = Array.from({ length: 131 }, (_, i) => penGoal({ ...PHONE, top: i * 10 }));
  expect(goals).toEqual([...goals].sort((a, b) => a - b));
});

test('a trail that goes up a little keeps its order', () => {
  expect(depthsOf([4, 9, 7, 12].map((y) => ({ x: 0, y })))).toEqual([8, 18, 18, 24]);
});

describe('the pen', () => {
  /** How long it takes to do this many steps, on a screen this many times a second. */
  const secondsFor = (count: number, rate: number) => {
    let at = 0;
    let frames = 0;
    while (at < count) {
      at = movePen(at, count, 1 / rate);
      frames++;
    }
    expect(at).toBe(count);
    return frames / rate;
  };

  test('catches up within a second and a half, also after a big jump', () => {
    expect(secondsFor(300, 60)).toBeLessThan(1.5);
    expect(secondsFor(9000, 60)).toBeLessThan(1.5);
  });

  test('goes as fast on a 120 times a second screen', () => {
    expect(secondsFor(600, 120)).toBeCloseTo(secondsFor(600, 60), 1);
  });

  test('stays put when there is nothing to draw', () => {
    expect(movePen(40, 40, 0.016)).toBe(40);
    expect(movePen(40, 12, 0.016)).toBe(40);
  });
});
