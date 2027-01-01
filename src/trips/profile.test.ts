import { addCountry, finishQuestions, inUnit, removeCountry, setLastVisit } from './profile';
import { NO_TRIPS } from './types';

test('miles are worked out from kilometres', () => {
  expect(inUnit(42.195, 'miles').toFixed(1)).toBe('26.2');
  expect(inUnit(42.195, 'km')).toBe(42.195);
});

const wish = (code: string) => ({ code, list: 'wishlist', lastVisit: null });
const been = (code: string, lastVisit: string | null = null) => ({ code, list: 'visited', lastVisit });

test('a country can be on both lists, and leaves one without leaving the other', () => {
  const wished = addCountry(addCountry(NO_TRIPS, 'NO', 'wishlist'), 'PT', 'wishlist');
  const both = addCountry(wished, 'NO', 'visited');
  expect(both.countries).toEqual([wish('NO'), wish('PT'), been('NO')]);
  expect(removeCountry(both, 'NO', 'wishlist').countries).toEqual([wish('PT'), been('NO')]);
  expect(removeCountry(both, 'NO', 'visited').countries).toEqual([wish('NO'), wish('PT')]);
});

test('a last visit belongs to where you’ve been, and adding a country again keeps it', () => {
  const both = addCountry(addCountry(NO_TRIPS, 'NO', 'wishlist'), 'NO', 'visited');
  const dated = setLastVisit(both, 'NO', '2019-07');
  expect(dated.countries).toEqual([wish('NO'), been('NO', '2019-07')]);
  expect(addCountry(dated, 'NO', 'visited')).toBe(dated);
  expect(setLastVisit(dated, 'NO', null)).toEqual(both);
});

test('the questions come once, and saying you’re done with them changes nothing else', () => {
  const data = addCountry(NO_TRIPS, 'NO', 'visited');
  const done = finishQuestions(data);
  expect(done).toEqual({ ...data, profile: { ...data.profile, questionsAsked: true } });
});
