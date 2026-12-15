/**
 * A run's time, as the Activity drawer shows it (#3471, owner decisions Q91 A and Q92 A): clock time, 12-hour, no
 * leading zero, a space, then uppercase AM/PM ("9:25 AM"), so it never reads as a duration the way "09:25" did. A run
 * from an earlier day than `now` also shows its date ("Nov 6, 9:25 AM"). The one place a run's time is formatted: the
 * drawer's rows, their earlier results and its bar row all draw through it.
 *
 * #5198 slice 5: History groups its runs under a day label (`dayLabel`), so a row there shows the clock alone
 * (`runClock`), and a run's receipt heads with its date and time whatever the day (`runStamp`, the owner's
 * "Dec 8, 4:10 PM").
 *
 * Read in the viewer's own time zone (the local `get*` readers), but never through the locale: the month names and the
 * AM/PM marker are written here, so the words are the same in every locale.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

const sameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** `at`'s clock time alone: "9:25 AM". */
export const runClock = (at: Date): string => {
  const h = at.getHours();
  return `${h % 12 || 12}:${String(at.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** `at` as the drawer shows it, read against `now`: "9:25 AM" today, "Nov 6, 9:25 AM" on an earlier day. */
export const runTime = (at: Date, now: Date): string =>
  (sameDay(at, now) ? runClock(at) : `${MONTHS[at.getMonth()]} ${at.getDate()}, ${runClock(at)}`);

/** #5198 slice 5: `at` with its date whatever the day, for a receipt's head: "Dec 8, 4:10 PM", and the year too when it is
 *  not `now`'s ("Dec 8, 2025, 4:10 PM"). */
export const runStamp = (at: Date, now: Date): string =>
  `${MONTHS[at.getMonth()]} ${at.getDate()}, ${at.getFullYear() === now.getFullYear() ? '' : `${at.getFullYear()}, `}${runClock(at)}`;

/** #5198 slice 5: History's day label for a run at `at`, read against `now`: "Today", "Yesterday", then the date ("Dec 8",
 *  with its year when it is not this year's). DRAFT (#5198): the q5 History board's day labels are approved as drawn, and
 *  this build could not read the board. */
export const dayLabel = (at: Date, now: Date): string => {
  if (sameDay(at, now)) return 'Today';
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (sameDay(at, y)) return 'Yesterday';
  return `${MONTHS[at.getMonth()]} ${at.getDate()}${at.getFullYear() === now.getFullYear() ? '' : `, ${at.getFullYear()}`}`;
};
