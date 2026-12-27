/**
 * A SLOT FOR A PART OF STUDIO THAT THE WEB FETCHES LATER (#4869). What draws the part reads it here and never imports it, so
 * the web page can leave it out of `main.js` and fetch it once it is idle (`src/web-on-demand.ts`). The plugin has every
 * part in its one file and provides each before the studio boots (`apps/plugin/src/ui/`).
 */
export type Slot<T> = {
  /** The part in hand: the plugin's, or the web's once it has loaded. */
  readonly get: () => T | null;
  readonly provide: (part: T) => void;
  readonly provideLoader: (load: () => Promise<T>) => void;
  /** Fetch it, once: a call while it is on its way waits for the same fetch, and one after a failure asks again. */
  readonly load: () => Promise<void>;
};

export const slot = <T>(name: string): Slot<T> => {
  let part: T | null = null;
  let loader: (() => Promise<T>) | null = null;
  let loading: Promise<void> | null = null;
  return {
    get: () => part,
    provide: (p) => { part = p; },
    provideLoader: (l) => { loader = l; },
    load: async () => {
      if (part) return;
      if (!loader) throw new Error(`${name}: the host provided neither the module nor a loader`);
      await (loading ??= loader().then((p) => { part = p; }).finally(() => { loading = null; }));
    },
  };
};
