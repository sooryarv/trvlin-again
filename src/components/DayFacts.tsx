import { factsText } from './dayNames';
import type { Facts } from './dayNames';

/** The small text of a day's card. On the website, the distance rolls when it changes. */
export function DayFacts({ facts }: { facts: Facts }) {
  return factsText(facts);
}
