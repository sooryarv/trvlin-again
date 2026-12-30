import { inUnit } from './profile';

test('miles are worked out from kilometres', () => {
  expect(inUnit(42.195, 'miles').toFixed(1)).toBe('26.2');
  expect(inUnit(42.195, 'km')).toBe(42.195);
});
