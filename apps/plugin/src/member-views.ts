/**
 * #3313, #6790: THE MEMBER READS ONE CHECK MADE, KEPT FOR THE NEXT.
 *
 * Reading every member of every set (its snapshot, its stamp, its record) is nearly all of an Update check: about 2,070,000
 * host calls over the whole template, against 250,000 with the reads kept. A tick in Updates changes which sets are asked
 * about, or the brand they are laid against, and neither is in a read. So the hand-edit pass at open (`handEditsPass`) and
 * each check (`checkScoped`, `KeptViews.begin`) keep every set's read here, by the set's node id, and the next check lays its
 * plans against it. Only the read is kept, never an answer: every check works its answer out again.
 *
 * WHAT DROPS THEM. Every read goes together, never one set's alone: a member of one set can hold an instance of another's,
 * and Figma doesn't report "an instance sublayer updated by a change to a main component".
 *   · Any document change Figma reports (`dropFor`): this person's, another's (`origin: 'REMOTE'`), an Undo's or a restored
 *     version's, wherever it is in the file (#6790; until then, one outside every component kept them). The one change let by is
 *     data a plugin left on the document itself (the queue, the agent link's mailbox): no read holds any of it.
 *   · A variable's value (#3364) or the file's saved brand (#6790), which no document change tells. Both are printed as a check
 *     starts, after each set read, and as a check that used a kept read ends (`notePrint`): a print that moved, or that can't be
 *     read, drops every read. After each set, so a value changed and put back while the sets are read leaves nothing read between.
 *   · A write, as it starts and as it ends (`guarded` in `main.ts`): Theme, an update, a build, Clean up, an agent's.
 *   · A file that can't be watched keeps none (`watchViews`).
 * A read going on when anything is dropped isn't kept (`epoch`). A set now in another mode is read again (`viewOf`).
 * FIGMA SENDS ITS CHANGES IN BATCHES, so one can land after a check has used a read it drops. That check starts over, and
 * uses no kept read the second time (`checkScoped`).
 *
 * WHAT MAY MOVE WITH NOTHING DROPPED. Whether Figma reports every edit isn't known. The properties it lists for a change
 * (`NodeChangeProperty`) have no variable bindings, `strokesIncludedInLayout`, `isExposedInstance`, `targetAspectRatio` or main
 * component, and a read holds all of them. Nor is a value updated in another library's variables seen: only local ones are printed.
 * A check can then show what was there before.
 *
 * So THE APPLY NEVER USES A KEPT READ: it reads each set itself before it writes, and leaves one whose hash isn't the check's. The hash
 * holds every reading an edit is told by, the drawing, ink and words among them (#6907), so an edit no drop heard of still stands.
 *
 * Read again each time: how a member draws against the file's variables (`drawn`), and the set's publish status.
 *
 * Only sets are kept. A single-component def's read depends on the plans the brand projects (`readSingleView`).
 */
import type { HostSetView } from './update-plan';

const views = new Map<string, HostSetView>();
let epoch = 0;
let live = false;
/** The file's variables and saved brand as the kept views were read under; `undefined` while none is known. */
let printed: string | undefined;

/** Whether a view may be kept: only while the file's document changes are heard (`watch`). */
export const watchViews = (on: boolean): void => { live = on; if (!on) { dropViews(); printed = undefined; } };

/** Moved by every drop. A read begun at one epoch is kept only if no drop happened while it ran. */
export const viewEpoch = (): number => epoch;

/** Keeps a set's view, read from `since` (`viewEpoch` before the read began), unless anything was dropped since. */
export const keepView = (view: HostSetView, since: number): void => {
  if (live && printed !== undefined && since === epoch && view.id && !view.single) views.set(view.id, view);
};

/** The kept view of the set with node id `id`, if there is one. */
export const keptView = (id: string): HostSetView | undefined => (live ? views.get(id) : undefined);

/** How many views are kept: for a test. */
export const keptCount = (): number => views.size;

/** Every view dropped. */
export const dropViews = (): void => { views.clear(); epoch++; };

type PrintHost = { readonly variables: {
  getLocalVariablesAsync: () => Promise<readonly unknown[]>;
  getLocalVariableCollectionsAsync?: () => Promise<readonly unknown[]>;
} };

/**
 * #3364: THE FILE'S VARIABLES, PRINTED: each local variable's id, type and values by mode, and each collection's id, modes
 * and default mode, in the order the host gives them. Two prints are equal only when no value a member can resolve
 * through has moved. `null` when the host refuses the read.
 */
export const variablesPrint = async (host: PrintHost): Promise<string | null> => {
  try {
    const vars = await host.variables.getLocalVariablesAsync() as readonly { id?: unknown; resolvedType?: unknown; valuesByMode?: unknown }[];
    const cols = typeof host.variables.getLocalVariableCollectionsAsync === 'function'
      ? await host.variables.getLocalVariableCollectionsAsync() as readonly { id?: unknown; modes?: unknown; defaultModeId?: unknown }[] : [];
    return JSON.stringify([vars.map((v) => [v.id, v.resolvedType, v.valuesByMode]), cols.map((c) => [c.id, c.modes, c.defaultModeId])]);
  } catch { return null; }
};

/** The file's variables and saved brand as they are now: every view dropped when they differ from the print the views were read
 *  under, or cannot be read. Later reads are kept under this print. */
export const notePrint = (print: string | null): void => {
  if (print === null || (printed !== undefined && print !== printed)) dropViews();
  printed = print ?? undefined;
};

type Change = { readonly type: string; readonly node?: { readonly type?: string }; readonly properties?: readonly string[] };

/** Data a plugin left on the document itself, and nothing else. */
const documentData = (c: Change): boolean =>
  c.type === 'PROPERTY_CHANGE' && c.node?.type === 'DOCUMENT' && !!c.properties?.length && c.properties.every((p) => p === 'pluginData');

/** A batch of Figma's document changes: every view dropped on any change but `documentData`. */
export const dropFor = (changes: readonly Change[]): void => { if (live && !changes.every(documentData)) dropViews(); };
