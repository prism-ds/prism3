/** What Prism3's own records say of a component (#4365 PR 2): read on the main thread (`component-records.ts`), judged in the
 *  panel (`component-status.ts`). Plain data, so it names nothing from Figma. */
export interface RecordFacts {
  /** The definition this component goes by: a set's name, or a single component's before its slash. Null: no such definition. */
  def: string | null;
  /** From a library, so the brand settings it was built with are in another file. */
  remote: boolean;
  members: number;
  /** Variants carrying a stamp Prism3 wrote, and of those, the ones whose as-built record can be read. */
  stamped: number; recorded: number;
  /** Variants whose record was taken as they stood, or that an update stopped part-way through: they prove nothing. */
  unproven: number; partWay: number;
  /** Variants that draw other than their own variables say, or whose prototype links lead to a variant that is gone: damage, which
   *  Update file repairs, and nobody's edit. */
  damaged: number;
  /** What differs from the record, by layer path (`.` is the variant itself), with how many variants. Empty for a library's: a
   *  record holds each variable by its id, and a library's ids are others here, so it can't show an edit. */
  edits: { part: string; how: 'changed' | 'added' | 'removed'; members: number }[];
  edited: number;
  /** Variants with no stamp among ones that have one: added by hand. */
  byHand: string[];
  /** Variants an update kept when the definition dropped them, and marked deprecated: nothing is left to do on them. */
  retained: string[];
  /** Against today's definition in this file's brand. Null when that can't be asked: no definition, or a library's. */
  plan: { older: number; absent: string[]; dropped: string[] } | null;
}
