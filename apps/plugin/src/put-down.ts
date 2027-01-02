/**
 * WHAT A THEME RUN PUTS DOWN AS IT GOES (#7102, #678), beside a record it writes only at its end. A run cut off, its plugin closed, never gets there, so each entry that moves is put
 * down in the turn its variable or style is written, before Figma has control back: the file never holds one of Prism3's own values with nothing to say so.
 *
 * IN PARTS under `key.ahead.N`, each up to `AHEAD` characters, since one part is written again at each turn that moves an entry. The next run adds parts after the ones it found.
 */
import type { SharedDataPort } from './persist-figma';
import { NS } from './persist-figma';

const AHEAD = 4_000;
const partKey = (key: string, i: number): string => `${key}.ahead.${i}`;
/** Every entry put down since the record `key` was last closed, in the order they were. */
export const readPutDown = (root: SharedDataPort, key: string): { parts: number; entries: [string, string][] } => {
  const entries: [string, string][] = [];
  let parts = 0;
  for (let text = root.getSharedPluginData(NS, partKey(key, 0)); text; text = root.getSharedPluginData(NS, partKey(key, ++parts))) { try { entries.push(...Object.entries(JSON.parse(text) as Record<string, string>)); } catch { /* one part lost */ } }
  return { parts, entries };
};
/** Take them away, once the record holds them: a whole theme's are fifty parts or so, so `tick` is offered after each call. With none it ends in the one turn. THE LAST PART GOES FIRST, so one
 *  cut off leaves the first ones, which are read, and none past a gap for a later run's to run into. */
export const clearPutDown = async (root: SharedDataPort, key: string, tick?: () => Promise<void>): Promise<void> => {
  let n = 0;
  while (root.getSharedPluginData(NS, partKey(key, n))) { n++; if (tick) await tick(); }
  while (n--) { root.setSharedPluginData(NS, partKey(key, n), ''); if (tick) await tick(); }
};

/** One run's. `from`: the parts already there. `stop` ends it, so nothing due lands after the record is closed. */
export const putDown = (root: SharedDataPort, key: string): { from(parts: number): void; put(id: string, entry: string): void; stop(): void; readonly part: number } => {
  let part = 0, going: Record<string, string> = {}, size = 0, due = false, stopped = false;
  const flush = (): void => { if (!due || stopped) return; due = false; try { root.setSharedPluginData(NS, partKey(key, part), JSON.stringify(going)); } catch { /* the record is no reason to fail the theme */ } if (size > AHEAD) { part++; going = {}; size = 0; } };
  return {
    from: (parts) => { part = parts; },
    put: (id, entry) => {
      size += entry.length - (going[id]?.length ?? -id.length - 6);
      going[id] = entry;
      // A microtask runs before Figma has control back, where the plugin could be closed.
      if (!due) { due = true; void Promise.resolve().then(flush); }
    },
    stop: () => { stopped = true; going = {}; },
    get part() { return part; },
  };
};
