/** A component's sheet as the panel plans it and the main thread draws it (#4365 PR 3). Every word and every value is
 *  decided in the plan (`component-sheet-plan.ts`); the drawing (`component-sheet.ts`) adds none. Plain data. */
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
export interface SheetTable { title?: string; /** The columns after the name; empty for one plain column. */ head: string[]; rows: { name: string; cells: SheetCell[] }[] }
export interface SheetSection {
  id: string; title: string; line: string;
  /** A section people write (Q4365.5 A): which one, and what its frame says until somebody has. */
  author?: { id: string; mark: string };
  /** One variant, by its layer name, with its measurements drawn over it. */
  example?: { member: string; caption: string; marks: RedlineMark[] };
  tables: SheetTable[];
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
