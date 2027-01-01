/**
 * THE LOOK FOR ANOTHER BRAND IN THE FILE (#6739, owner decision A, 2026-12-31): while a panel is open, it says when the
 * file's saved brand is no longer the one this window knows, once the new one is saved.
 *
 * WHAT A LOOK COSTS. One read of the saved brand's text on the document root, every `LOOK_MS`, whatever the size of the
 * file: no variable, style, page or layer is read. The text is parsed only when it differs from the last look's.
 *
 * WHAT A WINDOW KNOWS is `knows`: the brand it opened on, last wrote (its own panel or an agent in it), or last put on
 * screen. A window's own writes are therefore never a change. None of a write in flight is read (`busy`): the brand is
 * saved before the write that saved it has ended.
 *
 * A person's undo or redo of a Theme write changes the saved brand like anyone else's write, so it is seen too (#6720).
 */
import { KEY, NS, brandMark, type SharedDataPort } from './persist-figma';

/** How often the saved brand is looked at while a panel is open. */
export const LOOK_MS = 3000;

export type BrandWatch = {
  /** Look once. */
  readonly look: () => void;
  /** This window now knows the file's brand as `mark` (`brandMark`). */
  readonly knows: (mark: string) => void;
  /** The panel has put a brand on screen, or taken one off, and drops its line by itself: the next look tells it either
   *  way, whatever was last said. */
  readonly forget: () => void;
  /** A panel opened: it knows nothing said before, and looks from now on. */
  readonly open: () => void;
  readonly close: () => void;
};

export const createBrandWatch = (o: {
  readonly root: () => SharedDataPort;
  readonly busy: () => boolean;
  /** The file holds another brand than the window knows (`moved`), and whether this build can load it. */
  readonly say: (moved: boolean, loadable: boolean) => void;
}): BrandWatch => {
  let known: string | null = null;
  let text: string | null = null;
  let seen: { mark: string; loadable: boolean } = { mark: '', loadable: false };
  /** The mark the panel was last told of, null when it was told nothing differs, undefined when what it shows isn't known. */
  let said: string | null | undefined = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  const look = (): void => {
    if (known === null || o.busy()) return;
    let now: string;
    try { now = o.root().getSharedPluginData(NS, KEY); } catch { return; }   // the next look tries again
    if (now !== text) { text = now; seen = brandMark(o.root()); }
    // A file with no brand has none to load.
    const moved = seen.mark !== '' && seen.mark !== known ? seen.mark : null;
    if (moved === said) return;
    said = moved;
    o.say(moved !== null, moved !== null && seen.loadable);
  };
  const close = (): void => { if (timer !== null) clearInterval(timer); timer = null; };
  return {
    look,
    knows: (mark) => { known = mark; },
    forget: () => { said = undefined; },
    open: () => {
      close();
      said = null;
      timer = setInterval(look, LOOK_MS);
      (timer as { unref?: () => void }).unref?.();   // Node's test runs end with a panel still open
    },
    close,
  };
};
