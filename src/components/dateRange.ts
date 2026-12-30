import type { DateText } from '@/trips';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parts(date: DateText) {
  const [year, month, day] = date.split('-').map(Number);
  return { year, month: MONTHS[month - 1], day };
}

/** Two dates as people write them: "12–15 May 2027". It never repeats a month or year. */
export function dateRange(start: DateText, end: DateText): string {
  const [from, to] = [parts(start), parts(end)];
  const last = `${to.day} ${to.month} ${to.year}`;
  if (start === end) return last;
  if (from.year !== to.year) return `${from.day} ${from.month} ${from.year} – ${last}`;
  if (from.month !== to.month) return `${from.day} ${from.month} – ${last}`;
  return `${from.day}–${last}`;
}

/** One day of a trip: "Wed 12 May". */
export function weekday(date: DateText): string {
  return `${WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]} ${dayMonth(date)}`;
}

/** The same without its weekday, for where there's little room: "12 May". */
export function dayMonth(date: DateText): string {
  const { month, day } = parts(date);
  return `${day} ${month}`;
}

/** "1 place", "2 places". */
export function count(amount: number, thing: string): string {
  return `${amount} ${thing}${amount === 1 ? '' : 's'}`;
}

/** A month on its own, "July 2019", or only its year. */
export function monthYear(month: string): string {
  const [year, number] = month.split('-');
  return number ? `${MONTHS[Number(number) - 1]} ${year}` : year;
}
