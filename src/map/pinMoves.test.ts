import { changesIn, hopHeight, waits } from './pinMoves';

test('pins set off one after another, and a full day takes no longer than a short one', () => {
  expect(waits(0)).toEqual([]);
  expect(waits(1)).toEqual([0]);
  expect(waits(3)).toEqual([0, 160, 320]);
  expect(waits(9).at(-1)).toBeCloseTo(320);
});

const list = (ids: string) => [...ids];
const changes = (before: string, after: string) => {
  const { isOtherDay, arrived, moved } = changesIn(list(before), list(after));
  return { isOtherDay, arrived: arrived.join(''), moved: moved.join('') };
};

test('the place you moved hops, and with neighbours that’s both', () => {
  expect(changes('abcd', 'bcad').moved).toBe('a');
  expect(changes('abcd', 'dabc').moved).toBe('d');
  expect(changes('abcd', 'acbd').moved).toBe('cb');
  expect(changes('ab', 'ba').moved).toBe('ba');
});

test('a new place lands, and the ones after it only get a new number', () => {
  expect(changes('abc', 'abxc')).toEqual({ isOtherDay: false, arrived: 'x', moved: '' });
});

test('nothing hops when a place goes, or when nothing changed places', () => {
  expect(changes('abc', 'ac')).toEqual({ isOtherDay: false, arrived: '', moved: '' });
  expect(changes('abc', 'abc').moved).toBe('');
});

test('another day has none of the same places', () => {
  expect(changes('abc', 'xy')).toEqual({ isOtherDay: true, arrived: 'xy', moved: '' });
  expect(changes('', 'x').isOtherDay).toBe(true);
});

test('a dot on the small map hops once, bounces a little and ends on the ground', () => {
  const hop = Array.from({ length: 21 }, (_, step) => hopHeight(step / 20));
  expect([hop[0], hop[14], hop[20]]).toEqual([0, 0, 0]);
  expect(Math.max(...hop.slice(0, 14))).toBe(6);
  expect(Math.max(...hop.slice(14))).toBe(2);
});
