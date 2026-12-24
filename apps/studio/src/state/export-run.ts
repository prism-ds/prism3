/**
 * WHAT EXPORT SAYS ABOUT A DOWNLOAD (#5913 Q1, #5484 Q-EX4 A): `busy` while a file is being made, `failed` when it could
 * not be, nothing otherwise. One state per download, by its key, so one that waits or failed leaves the others alone.
 *
 * `make` makes the file and hands it to the browser. It fails by throwing or by answering `false`, now or later. A second
 * press while it is busy does nothing. An export made at once is never busy: it is over before the page could draw it.
 *
 * "Handed over" is all this can know: a browser can still refuse the download, and tells the page nothing.
 */
export type ExportState = 'busy' | 'failed';
type Made = boolean | void;

const states = new Map<string, ExportState>();
export const exportState = (key: string): ExportState | null => states.get(key) ?? null;

export const runExport = async (
  key: string, make: () => Made | Promise<Made>, changed: () => void,
  log: (message: string, error: unknown) => void = console.error,
): Promise<void> => {
  if (states.get(key) === 'busy') return;
  states.delete(key);
  let made: Made = false;
  try {
    const making = make();
    if (making instanceof Promise) { states.set(key, 'busy'); changed(); }
    made = await making;
  } catch (e) { log(`export ${key}: no file was made`, e); }
  if (made === false) states.set(key, 'failed'); else states.delete(key);
  changed();
};

/** Drops what failed, once it no longer describes what a press would do: the brand or an option changed, or the page was left.
 *  Every download's, or one's by its key. */
export const forgetFailed = (key?: string): void => { for (const [k, s] of states) if (s === 'failed' && (key ?? k) === k) states.delete(k); };
