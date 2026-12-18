/**
 * Browser downloads, paced under Chromium's burst cap (#4508).
 *
 * Chromium accepts at most 10 downloads per frame in a burst and drops the rest with no error and no event
 * (`RenderFrameImpl` download throttling). A per-group token export writes 26 files, so a designer got the first 10
 * and no message about the other 16. Starting each download at least `WINDOW_MS` after the one `CAP` places before
 * it keeps every start inside the cap, whatever the setting, and across clicks: the pacer is one queue for the page,
 * so three quick Download clicks cannot add up to a burst either.
 *
 * A stop-gap, not the packaging: owner decision #2425 A (a ZIP once there is more than one file, #4303) removes the
 * need, and this module with it. The clock and the sleep are injected so the schedule is tested without a browser
 * (`test-download-pacing.ts`); the real-browser count is `test-export-parity.mjs`.
 */
export const CAP = 10;
/** The cap's window is 1 s, measured from a burst's first download; 100 ms over it. */
export const WINDOW_MS = 1100;

export interface Pacer { run(start: () => void): Promise<void> }

export const createPacer = (
  now: () => number = Date.now,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Pacer => {
  const starts: number[] = [];   // when each recent download started, oldest first; at most CAP kept
  let tail: Promise<void> = Promise.resolve();
  return {
    run: (start) => {
      const turn = tail.then(async () => {
        if (starts.length >= CAP) {
          const wait = starts[starts.length - CAP] + WINDOW_MS - now();
          if (wait > 0) await sleep(wait);
        }
        start();
        starts.push(now());
        if (starts.length > CAP) starts.shift();
      });
      tail = turn.catch(() => undefined);
      return turn;
    },
  };
};

const pacer = createPacer();
/** Start `start` (one anchor click) when the cap allows. Resolves once it has started. */
export const paced = (start: () => void): Promise<void> => pacer.run(start);
