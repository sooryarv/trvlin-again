import { swipeRest } from './swipeRest';

test('a slow swipe stays open past halfway, on either side', () => {
  expect(swipeRest(-100, 0, 160)).toBe(-1);
  expect(swipeRest(100, 0, 160)).toBe(1);
  expect(swipeRest(-60, 0, 160)).toBe(0);
  expect(swipeRest(0, 0, 160)).toBe(0);
});

test('a flick opens it early, or closes it, whichever way it went', () => {
  expect(swipeRest(-20, -1, 160)).toBe(-1);
  expect(swipeRest(20, 1, 160)).toBe(1);
  expect(swipeRest(-150, 1, 160)).toBe(0);
  expect(swipeRest(150, -1, 160)).toBe(0);
});
