/**
 * WHAT SOMEBODY DOES TO A SHEET WHILE IT IS DRAWN (#6887). A draw hands the thread back many times, so a person can work on the
 * sheet before it is finished. Its print, taken at the end, would call their words Prism3's, and the next draw would remove them.
 * So what each piece says is noted the moment it is written, each finished piece is printed, and `changed` reads them all again.
 *
 * Asked before the print, with nothing between the two: whoever draws asks Figma for the components first (`mains`).
 */
import { apart, placeOf } from './brand-words';
import { panelPrint, type PNode } from './doc-panel';
import { exampleMark, examplesRead, type Mains } from './shown-words';
import { paintsKey, stable, type SgNode } from './style-guide';

/** On a sheet somebody changed while it was drawn, in place of its print: it matches nothing, so the sheet reads as edited. */
export const TOUCHED = 'touched';
/** What a person would change on a frame the draw goes on filling. Few, since each is asked of Figma twice. A value bound to a
 *  variable is read as the variable: Figma writes what it resolves to over it, by itself, once the frame is somewhere (#2379). */
const HOLDER = ['name', 'visible', 'opacity', 'cornerRadius', 'layoutMode', 'itemSpacing', 'paddingLeft'] as const;
const lookOf = (n: PNode): string => {
  const x = n as unknown as Record<string, unknown>, bound = (x.boundVariables ?? {}) as Record<string, unknown>;
  return JSON.stringify([paintsKey(x.fills), paintsKey(x.strokes), ...HOLDER.map((k) => stable(bound[k === 'cornerRadius' ? 'topLeftRadius' : k] ?? x[k]))]);
};
const saysOf = (n: PNode): string => JSON.stringify(n.type === 'TEXT' ? n.characters : Object.entries((n.componentProperties ?? {}) as Record<string, { type?: string; value?: unknown }>).filter(([, p]) => p.type === 'TEXT').map(([k, p]) => [k, p.value]));

export interface DrawWatch {
  readonly mains: Mains;
  /** The sheet, once there is one. */
  root?: PNode;
  /** A copy was made of `of`. */
  copy(n: unknown, of: unknown): void;
  /** An example was just made, and says what its component does. For one that can't be laid beside its component (`test-rtl-main.ts`, F). */
  example(n: unknown): void;
  /** The words just written on `n`, a text or a part's copy. */
  said(n: unknown): void;
  /** `n` is finished; `holder`: but for what goes in it. */
  seal(n: unknown, holder?: boolean): Promise<void>;
  /** The draw is about to take `n` out itself. */
  dropped(n: unknown): void;
  /** Layers that came with a part. */
  came(n: unknown): void;
  /** Whether anybody has changed the sheet. `made`: every layer the draw made. `partly`: it stopped partway, so a layer of its own
   *  that isn't in the sheet yet says nothing. */
  changed(made: readonly PNode[], partly?: boolean): Promise<boolean>;
}
export const watchDraw = (): DrawWatch => {
  const words = new Map<PNode, string>(), pieces: { n: PNode; holder: boolean; print: string }[] = [], out = new Set<PNode>(), ours = new Set<string>(), examples = new Set<string>(), mains: Mains = new Map();
  const printOf = (n: PNode, holder: boolean): Promise<string> | string => (holder ? lookOf(n) : panelPrint(n, false, mains));
  const w: DrawWatch = {
    mains,
    copy: (n, of) => { mains.set(String((n as PNode).id), of as SgNode); },
    example: (n) => { examples.add(exampleMark(n)); },
    said: (n) => { words.set(n as PNode, saysOf(n as PNode)); },
    seal: async (n, holder = false) => { pieces.push({ n: n as PNode, holder, print: await printOf(n as PNode, holder) }); },
    dropped: (n) => { out.add(n as PNode); for (const c of (n as PNode).children ?? []) w.dropped(c); },
    came: (n) => { for (const c of (n as PNode).children ?? []) { ours.add(String(c.id)); w.came(c); } },
    changed: async (made, partly = false) => {
      const root = w.root;
      if (!root || root.removed) return false;
      const inIt = (n: PNode | null | undefined): boolean => !!n && !n.removed && (n === root || String(n.id) === String(root.id) || inIt(n.parent as PNode | null));
      const gone = (n: PNode): boolean => !!n.removed || (!partly && !inIt(n));
      for (const [n, was] of words) if (!out.has(n) && (gone(n) || saysOf(n) !== was)) return true;
      for (const { n, holder, print } of pieces) if (!out.has(n) && (gone(n) || (await printOf(n, holder)) !== print)) return true;
      const ids = new Set([...ours, ...made.filter((n) => !n.removed).map((n) => String(n.id))]);
      const foreign = (n: PNode): boolean => (n.children ?? []).some((c) => !ids.has(String(c.id)) || (c.type !== 'INSTANCE' && !placeOf(c) && foreign(c)));
      // What is in a place for a brand's words is no change to the sheet (#7135).
      return foreign(root) || examplesRead(apart(root) as unknown as SgNode, mains, examples) !== 'same';
    },
  };
  return w;
};
