import { darkColors, lightColors } from './colors';
import type { Colors } from './colors';
import type { MapColors } from './mapColors';

/** How bright a colour looks to people, from 0 to 1 (the WCAG formula). */
function brightness(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string) {
  const [darker, lighter] = [brightness(first), brightness(second)].sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

type AppColor = Exclude<keyof Colors, 'map' | 'pixelMap' | 'groups' | 'globe' | 'paper'>;

const pairs: [text: AppColor, behind: AppColor][] = [
  ['text', 'background'],
  ['text', 'card'],
  ['secondaryText', 'background'],
  ['secondaryText', 'card'],
  ['accent', 'background'],
  ['accent', 'card'],
  ['onAccent', 'accent'],
];

// Street and place names can end up on top of any of these.
const mapPairs: [text: keyof MapColors, behind: keyof MapColors][] = [
  ['label', 'land'],
  ['label', 'park'],
  ['label', 'sand'],
  ['label', 'ice'],
  ['label', 'building'],
  ['label', 'water'],
  ['label', 'street'],
  ['label', 'mainRoad'],
  ['label', 'motorway'],
  ['waterLabel', 'water'],
];

test('the contrast formula matches its known limits', () => {
  expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21);
  expect(contrast('#B3261E', '#B3261E')).toBeCloseTo(1);
});

// 4.5 to 1 is the accessibility minimum for normal-sized text.
describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s mode is readable', (_mode, colors) => {
  test.each(pairs)('%s on %s', (text, behind) => {
    expect(contrast(colors[text], colors[behind])).toBeGreaterThanOrEqual(4.5);
  });

  test.each(Object.entries(colors.groups))('the %s group', (_group, color) => {
    expect(contrast(color, colors.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color, colors.card)).toBeGreaterThanOrEqual(4.5);
  });

  // The darker parts of the paper are along its edges, and the trail keeps clear of words.
  const underWords = [...colors.paper.tones, colors.paper.coast];
  test.each(underWords)('small text on %s paper', (behind) => {
    for (const ink of [colors.text, colors.secondaryText, colors.accent]) {
      expect(contrast(ink, behind)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('the paper matches the page around it', () => {
    expect(colors.paper.tones[0]).toBe(colors.background);
  });

  test.each(mapPairs)('map %s on %s', (text, behind) => {
    expect(contrast(colors.map[text], colors.map[behind])).toBeGreaterThanOrEqual(4.5);
  });
});
