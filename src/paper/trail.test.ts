import { layTrail } from './trail';
import type { Box, Page, Step } from './trail';

const WIDTH = 390;
const box = (left: number, top: number, width: number, height: number): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});
const card = (top: number, height: number) => box(16, top, WIDTH - 32, height);

/** A trip with a title, its dates, the search field and a card for each day. */
function tripPage(days: number): Page {
  const cards = [card(80, 60), ...Array.from({ length: days }, (_, i) => card(150 + i * 286, 270))];
  const end = cards.at(-1)!.bottom;
  const words = [box(16, 8, 90, 34), box(16, 42, 180, 22), box(WIDTH - 134, end + 16, 118, 170)];
  return { width: WIDTH, height: end + 200, start: null, cards, words };
}

/** The trip list: the globe, the key under it, and a heading above each pass. */
function listPage(columns = 4): Page {
  const globe = box(65, 60, 260, 260);
  const each = (WIDTH - 32) / columns;
  const key = Array.from({ length: columns }, (_, i) =>
    box(16 + each * i + 14, 345, each - 28, 44),
  );
  const cards = [card(480, 110), card(666, 110), card(852, 110)];
  const headings = cards.map(({ top }) => box(16, top - 44, 110, 28));
  return { width: WIDTH, height: 1140, start: globe, cards, words: [...key, ...headings] };
}

const inPoints = ({ x, y }: Step) => ({ x: x * 2 + 2, y: y * 2 + 2 });
const isInside = ({ x, y }: { x: number; y: number }, { left, right, top, bottom }: Box) =>
  x > left && x < right && y > top && y < bottom;

describe.each([
  ['a one day trip', tripPage(1)],
  ['a two week trip', tripPage(14)],
  ['the trip list', listPage()],
  ['a list with three groups', listPage(3)],
  ['a page with nothing on it', { width: WIDTH, height: 700, start: null, cards: [], words: [] }],
])('the trail on %s', (_name, page) => {
  const steps = layTrail(page);
  const crosses = steps.filter(({ isCross }) => isCross).map(inPoints);

  test('never runs through words', () => {
    const inWords = steps.filter((step) => page.words.some((w) => isInside(inPoints(step), w)));
    expect(inWords).toEqual([]);
  });

  test('stays on the paper', () => {
    for (const { x, y } of steps.map(inPoints)) {
      expect(x).toBeGreaterThan(10);
      expect(x).toBeLessThan(page.width - 10);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(page.height);
    }
  });

  test('ends on an X near the bottom of the page', () => {
    expect(steps.at(-1)?.isCross).toBe(true);
    expect(crosses.at(-1)!.y).toBeGreaterThan(page.height - 130);
  });

  test('puts every X where all of it shows', () => {
    for (const { x, y } of crosses) {
      const around = box(x - 13, y - 13, 26, 26);
      const covered = [...page.cards, ...page.words].filter(
        (b) =>
          b.left < around.right &&
          b.right > around.left &&
          b.top < around.bottom &&
          b.bottom > around.top,
      );
      expect(covered).toEqual([]);
    }
  });
});

test('some of the trail shows between every two days', () => {
  const page = tripPage(5);
  const steps = layTrail(page).map(inPoints);
  page.cards.slice(1, -1).forEach(({ bottom }, i) => {
    const next = page.cards[i + 2].top;
    expect(steps.filter(({ y }) => y > bottom && y < next).length).toBeGreaterThan(20);
  });
});

test('the trail sets off from the globe', () => {
  const page = listPage();
  expect(isInside(inPoints(layTrail(page)[0]), page.start!)).toBe(true);
});

test('there’s no trail through a title that fills the page', () => {
  const page = tripPage(2);
  const long = { ...page, words: [box(16, 8, WIDTH - 32, 68), page.words[2]] };
  const steps = layTrail(long).map(inPoints);
  expect(steps.filter(({ y }) => y < 76)).toEqual([]);
  expect(layTrail(long).at(-1)?.isCross).toBe(true);
});

test('dashes have gaps between them', () => {
  const steps = layTrail({ width: WIDTH, height: 700, start: null, cards: [], words: [] });
  const jumps = steps
    .slice(1)
    .filter(({ x, y }, i) => Math.hypot(x - steps[i].x, y - steps[i].y) > 3);
  expect(jumps.length).toBeGreaterThan(5);
});
