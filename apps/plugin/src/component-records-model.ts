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
  /** What differs from the record, by layer path (`.` is the variant itself), with how many variants. */
  edits: { part: string; how: 'changed' | 'added' | 'removed'; members: number }[];
  edited: number;
  /** Variants with no stamp among ones that have one: added by hand. */
  byHand: string[];
  /** Against today's definition in this file's brand. Null when that can't be asked: no definition, or a library's. */
  plan: { older: number; absent: string[]; dropped: string[] } | null;
}
