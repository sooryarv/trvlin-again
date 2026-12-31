import { partInView, restingSize, sheetHeights } from './sheetHeights';

const phone = sheetHeights(664, 160, 96);

test('half is half the screen, and tall leaves the top clear', () => {
  expect(phone).toEqual({ small: 160, half: 332, tall: 568 });
});

test('the heights stay in order on a phone on its side', () => {
  const { small, half, tall } = sheetHeights(300, 160, 96);
  expect(small).toBeLessThanOrEqual(half);
  expect(half).toBeLessThanOrEqual(tall);
});

test('half can take another share, and more than that if it has a lot to show', () => {
  expect(sheetHeights(664, 160, 96, 0.6).half).toBeCloseTo(398.4);
  expect(sheetHeights(664, 160, 96, 0.6, 420).half).toBe(420);
  expect(sheetHeights(664, 160, 96, 0.6, 900).half).toBe(568);
});

test('letting go slowly rests at the nearest height', () => {
  expect(restingSize(200, 0, phone)).toBe('small');
  expect(restingSize(300, 0, phone)).toBe('half');
  expect(restingSize(500, 0.1, phone)).toBe('tall');
});

test('a flick goes one step, from wherever the finger let go', () => {
  expect(restingSize(180, 1, phone)).toBe('half');
  expect(restingSize(340, 1, phone)).toBe('tall');
  expect(restingSize(568, 1, phone)).toBe('tall');
  expect(restingSize(560, -1, phone)).toBe('half');
  expect(restingSize(320, -1, phone)).toBe('small');
  expect(restingSize(160, -1, phone)).toBe('small');
});

describe('which day is being read', () => {
  // Three full days, then two short ones that can never reach the top.
  const days = [250, 250, 250, 90, 90];
  const viewport = 300;

  test('the first day at the top and the last day at the bottom', () => {
    expect(partInView(days, 0, viewport)).toBe(0);
    expect(partInView(days, 930 - viewport, viewport)).toBe(4);
  });

  test('every day gets a turn, in order', () => {
    const seen = new Set<number>();
    for (let offset = 0; offset <= 930 - viewport; offset += 5) {
      seen.add(partInView(days, offset, viewport));
    }
    expect([...seen]).toEqual([0, 1, 2, 3, 4]);
  });

  test('an iPhone’s bounce past either end changes nothing', () => {
    expect(partInView(days, -80, viewport)).toBe(0);
    expect(partInView(days, 5000, viewport)).toBe(4);
  });

  test('a list that fits without scrolling stays on the first day', () => {
    expect(partInView([90, 90], 0, viewport)).toBe(0);
  });
});
