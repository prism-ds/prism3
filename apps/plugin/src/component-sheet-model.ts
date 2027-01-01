/** A component's sheet as the panel plans it and the main thread draws it (#4365 PR 3). Every word and every value is
 *  decided in the plan (`component-sheet-plan.ts`); the drawing (`component-sheet.ts`) adds none. Plain data. */
import type { ComponentSpec, RtlSpec } from '@prism3/engine/components';
import type { AgentFacts } from './agent-facts';
import type { ReadSpec } from './component-read';
import type { Status } from './component-status';

/** One redline: the part it measures (its path below the specimen's root), what it measures, and its label before
 *  the px (`space/200`, `min height size/md/height`, or `min width 104 · derived`). `px` is set when the label carries
 *  its own number. */
export interface RedlineMark { path: string[]; prop: 'paddingLeft' | 'paddingRight' | 'paddingTop' | 'height' | 'minHeight' | 'gap' | 'minWidth' | 'buildWidth'; label: string; px?: number }
export interface SheetCell {
  text: string;
  /** A second, quieter line. For a variable's color it is the hex, which only the file can resolve, so the drawing adds it. */
  note?: string;
  paint?: { var: string; opacity?: number } | { hex: string } | { style: string };
}
/** One direction of a right-to-left drawing (#5510): a variant, and what is set on the copy of it. Nothing is set on the component. */
export interface PairSide {
  member: string; caption: string; marks: RedlineMark[];
  /** It's a variant of the right-to-left set. */
  turned?: true;
  /** The switches turned on, so each part that trades places is on the drawing. */
  show: string[];
  /** Sample words, by the words Prism3 built the layer with. A layer somebody has reworded keeps its own. */
  words?: Record<string, string>;
  /** Where typing goes on: the text it's marked on. `ltr`: its words are always left to right. `without`: the caption where it can't be marked. */
  typing?: { path: string[]; ltr?: true; without: string };
}
export interface SheetTable {
  title?: string; /** The columns after the name; empty for one plain column. */ head: string[]; rows: { name: string; cells: SheetCell[] }[];
  /** The variant each column describes, on a stage over the table (#4488). `inverse`: they are made for an inverse surface. */
  shows?: { inverse?: true; of: { member: string; caption: string }[] };
}
export interface SheetSection {
  id: string; title: string; line: string;
  /** A section people write (Q4365.5 A): which one, and what its frame says until somebody has. */
  author?: { id: string; mark: string };
  /** One variant, by its layer name, with its measurements drawn over it. */
  example?: { member: string; caption: string; marks: RedlineMark[] };
  /** The same variant in each direction, side by side (#5510). */
  pair?: PairSide[];
  tables: SheetTable[];
  /** Text drawn in a mono face, cut to its first `lines` lines on the sheet. The layer holds all of it (#7135). */
  code?: { text: string; lines: number };
}
export interface SheetPlan {
  v: 1;
  /** The component it documents: found again by its key from any file, or by its id in its own. */
  component: { id: string; name: string; key?: string };
  title: string; path: string; lede: string;
  column: { title: string; text: string }[];
  sections: SheetSection[];
  /** What it was drawn from (`printText`), so a later read can say which blocks are out of date. */
  print: string;
}
/** What a plan is made from, put together by `component-sheet-read.ts`. */
export interface SheetRead {
  read: ReadSpec; key?: string; status: Status[]; print: string;
  /** Prism3 built it: its guidance is written, though maybe not in this file. */
  ours: boolean;
  /** Its definition's, for the file's brand: what a file can't hold, and a number's rule. Null where it isn't ours, comes from a
   *  library, or the brand can't be read. */
  spec: ComponentSpec | null;
  /** What its definition says for an agent (#7135). Absent where there is no `spec`, and on a right-to-left set read by itself, which the
   *  sheet of the component it comes from covers. */
  agents?: AgentFacts;
  /** What changes right to left (#5510), where the file's brand has a right-to-left script and any part of it says. `set`: its
   *  right-to-left set in Figma, where the brand lists it or the file has it. `members`: that set's variants, where the file has it. */
  rtl?: { spec: RtlSpec; set?: string; members?: string[] };
}
/** The component's set in the other direction, where the file has one: its name and its variants'. */
export interface TurnedSet { name: string; members: string[] }
/** One component, as Docs › Specs says it while it is selected (#7131), read by `sheet-pick.ts`. */
export type PickedComponent = {
  /** The layer selected, and the component it stands for. A draw is asked for by both, so it never depends on the selection. */
  layer: string; id: string;
  name: string; /** A Prism3 build stamped it. */ ours: boolean; library: boolean;
  /** A copy of it is what is selected. */ copy?: true;
  /** The open page has its sheet. */ drawn: boolean;
  /** One Prism3 built in this file: the component Docs lists it under. */ lead?: string;
  /** Its sheet goes under it: the name of the page it is on. Absent, the sheet goes on the open page. */ page?: string;
  /** A right-to-left set, which its component's sheet covers: `page` is that component's. */ turned?: true;
  /** How many sets of its name the file has, where that is more than one. */ twins?: number;
  /** Changed by hand since its sheet was drawn. Read after the rest, so it arrives a moment later. */ edited?: true;
};
/** What is selected in Figma. `none`: why no sheet can be drawn for it. */
export type SheetPick = { picked: PickedComponent } | { picked: null; none: 'nothing' | 'several' | 'detached' | 'other' };
/** What Draw now asks for (#7131): the component the dialog named, and what the dialog said would happen to Docs' choice. `keep`: the person
 *  ticked that it is kept up to date, the one way a sheet moves None. `list`: it joins Only some, if the file is still on that. */
export type SheetAsk = { layer: string; id: string; join?: 'keep' | 'list' };
