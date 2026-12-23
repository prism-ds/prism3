/**
 * EVERY ZERO-DELAY TIMER ANSWERS WITH `setImmediate` (#6153). Import it first in a suite that drives the executor whole.
 *
 * The executor hands control back between chunks with a `setTimeout(…, 0)` (`realYield`, `write-components.ts`), and Node
 * holds each one for 1 to 1.5 ms. A suite that builds hundreds of sets asks for tens of thousands, so a quarter of its
 * time was spent waiting with nothing to do. `setImmediate` is a macrotask as well: what a yield lets run first still
 * runs first, and what a timer defers is still deferred. Only the idle floor goes. `test-style-guide.ts` has yielded this
 * way since it was written, through its own `yieldTo`; here the calls that pass none are the ones that wait.
 *
 * A wait with a length is not touched: a back-off that asks for 500 ms gets 500 ms.
 */
const real = globalThis.setTimeout;
const fast = ((fn: (...a: unknown[]) => void, ms?: number, ...args: unknown[]) => (ms ? real(fn, ms, ...args) : setImmediate(fn, ...args))) as unknown as typeof setTimeout;
globalThis.setTimeout = fast;

/** Runs `fn` on Node's own timers, for the arm that proves the default yield works through a real one. */
export const onRealTimers = async <T>(fn: () => Promise<T>): Promise<T> => {
  globalThis.setTimeout = real;
  try { return await fn(); } finally { globalThis.setTimeout = fast; }
};
