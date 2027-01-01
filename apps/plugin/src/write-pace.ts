/**
 * HOW OFTEN UPDATE FILE HANDS THE THREAD BACK WHILE IT WRITES A SET (#6595, the owner's call, 2026-12-31). In real Figma a hand-back
 * after writes took 78 to 140 ms, so at one for every 50 ms of work (`PACE_MS`) more than half of the time was hand-backs. At one
 * for every 200 ms it is about a third.
 *
 * What it costs: a click, a pan or Stop waits up to about 150 ms longer to be heard, and a set's progress line says its reading again
 * about three times a second. Stop acts at the end of the set, as before, and that end comes sooner. Reading a set's variants again,
 * marking them and writing them share the one pace (`marking`, `update-apply.ts`). Checks, Theme, builds and
 * style guides keep `PACE_MS`.
 */
import { REAL_CLOCK, type HandBack } from './pace';

export const WRITE_PACE_MS = 200;

/** `hand`, asked only once `WRITE_PACE_MS` of work has run. It still decides: a hidden window spaces it out further (#4476), and a
 *  wait with a length is always kept. */
export const whileWriting = (hand: HandBack, now: () => number = REAL_CLOCK.now): ((ms?: number) => Promise<void>) => {
  let last = now();
  return async (ms) => {
    if (!ms && now() - last < WRITE_PACE_MS) return;
    await hand(ms);
    last = now();
  };
};
