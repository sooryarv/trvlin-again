import { staysOpen } from './staysOpen';

test('a slow swipe stays open past halfway', () => {
  expect(staysOpen(-100, 0, 160)).toBe(true);
  expect(staysOpen(-60, 0, 160)).toBe(false);
  expect(staysOpen(0, 0, 160)).toBe(false);
});

test('a flick left opens it early, and a flick right closes it', () => {
  expect(staysOpen(-20, -1, 160)).toBe(true);
  expect(staysOpen(-150, 1, 160)).toBe(false);
});
