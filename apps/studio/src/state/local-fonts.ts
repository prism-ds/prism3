/**
 * The fonts installed on this computer, for the web's font fields (#5484, Q-CT27 A). A browser lists them only through
 * the Local Font Access API (Chrome and Edge on a computer), only on a press, and only once the person allows it. The
 * list is held here for the life of the page: it is not saved, and nothing sends it anywhere.
 *
 * It is not the plugin's font list (`HostFonts`), which says what Figma can load and decides what a name's mark reads.
 * This one only fills the type-to-search list.
 */
import { invalidate } from './store';

type LocalFont = { readonly family: string };
type Query = () => Promise<readonly LocalFont[]>;
const query = (): Query | null => {
  if (PRISM3_HOST !== 'web') return null;
  const q = (window as unknown as { queryLocalFonts?: Query }).queryLocalFonts;
  return q ? q.bind(window) : null;
};

let names: readonly string[] = [];
let refused = false;
let asking = false;

/** Whether this browser can be asked at all. */
export const canListLocalFonts = (): boolean => query() !== null;
/** The families listed, sorted; none until asked and allowed. */
export const localFonts = (): readonly string[] => names;
/** Whether the last ask gave no list: refused, or the browser answered with none. */
export const localFontsRefused = (): boolean => refused;

/** Whether the browser has been asked and has not answered. */
export const localFontsAsking = (): boolean => asking;

/** Ask the browser, from a press. Redraws what shows a font field as it asks, and again when it answers. */
export const listLocalFonts = async (): Promise<void> => {
  const q = query();
  if (!q || asking) return;
  asking = true;
  refused = false;
  const answer = q();   // still inside the press, which the browser requires
  invalidate('fonts');
  try {
    names = [...new Set((await answer).map((f) => f.family))].sort((a, b) => a.localeCompare(b));
    refused = names.length === 0;
  } catch {
    refused = true;
  }
  asking = false;
  invalidate('fonts');
};
