/**
 * The studio's BrandInput session — the state every page reads, held in one module that touches no
 * DOM (#896, UI redesign F2).
 *
 * WHY THIS IS ITS OWN MODULE. `main.ts` owned this state as module-level `let`s beside ten thousand
 * lines of DOM code, and ran DOM side effects at import time, so none of it could be loaded under
 * `tsx` — the last-good rule below was assertable only by driving a browser. Here it has no `document`,
 * no `window`, no `localStorage` and no build-time define, so `test-store.ts` imports it in Node and
 * asserts on it directly.
 *
 * HOW `main.ts` READS IT. The session fields are exported `let` bindings. An ES import of a `let` is a
 * LIVE binding — every read sees the current value — but it is read-only at the importer, so a
 * reassignment has to come through one of the setters here. That is the point: the compiler now lists
 * every writer. Mutating the object a binding holds (`brandState.gradients = …`) is unchanged and needs
 * no setter.
 *
 * WHO SUBSCRIBES (UI redesign P2). The repaint end state is store subscribers: a writer invalidates a
 * topic and every surface that reads it repaints. P2 lands it for HOST messages — `handleHostMessage` in
 * `main.ts` invalidates the `HostTopic`s that `topicsFor` (`state/host-session.ts`) names, and each
 * legacy surface that reads host state subscribes once, beside its own painter. The brand topics
 * (`brand`, `origin`, `mode`, `page`) still have no subscribers: the `apply()` / `applyFull()` /
 * `renderBar()` / `build()` call sites pick their own repaint until the new shell (S1) subscribes to them
 * and S13 deletes the tiers. Subscribing the legacy tiers to them now would repaint twice per edit.
 *
 * Persistence is INJECTED (`setPersist`), not imported: the web host writes the last-good brand to
 * `localStorage` and the plugin writes nothing, and the entry — the one module allowed to know which
 * host it is in — wires that. Unset, a rebuild persists nothing, which is what a Node test wants.
 */
import { brandTheme, fileBrandSlug, modesAsBrands, type BrandInput, type GradientInput, type Theme, resolvePreview, type ResolvedPreview } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { resolvedModes } from './verdict';
import { stashBefore, stashEdit, type UndoLoad } from './undo-load';
import { canonical, provenanceOf, noOrigin, isDirty, type Origin, type Provenance } from '../provenance';
import { resetProvenance } from './reset-brand';
import type { PageKey } from '../shell/pages';
import { studioMessage } from './floor-refusal';
import { brandWords, mergeWords, type BrandWord } from './report';

export type Mode = ResolvedPreview['modes'][number];

/** The keys `page` can hold: the legacy pages. DERIVED from the page data in `shell/pages.ts` (UI redesign
 *  S1.3, plan §3.7): each page's `legacy` list, plus the Figma menu's Style guide. A domain slice that
 *  moves a page empties its list, which takes the key out of this type. The labels, the order and which
 *  host shows which destination belong to the rail (`NAV` in `main.ts`), which is checked against this
 *  BOTH WAYS there: `satisfies` makes a destination the data does not know a compile error, and
 *  `everyPageHasANavRow` does the same for a key here with no rail row (#1846). Two lists, written in two
 *  places, checked against each other. `shell/pages.ts` is DOM-free, so this module stays Node-loadable. */
export type { PageKey };

// Boot from a VALIDATED example brand — the emitted schema/example-brands.json (a test.ts gate asserts
// every brand there resolves all-green on the preview contracts). prism3 is the canonical default theme
// (#1296): a bright blue (#1E1EFF) as the one interactive color, italic Playfair Display headings over
// an Inter UI.
export const BRANDS = exampleBrands as Record<string, BrandInput>;
/** The example the studio and the plugin open with — the canonical default theme (#1296). Named once,
 *  so the web demo behind the start screen and the plugin's placeholder cannot boot different brands. */
export const BOOT_BRAND = 'prism3';

// ---- the session -----------------------------------------------------------------------------------
// Unassigned until `initSession` runs; the entry calls it before anything renders.

/** The mutable working copy the inputs edit. */
export let brandState: BrandInput;
/** Where `brandState` came from, and the baseline it is measured against (#722 / #721). */
export let provenance: Provenance;
/** The provenance object BOOT created, kept by identity so the plugin's fresh-file trigger can ask
 *  "has anything happened yet?" (#1197).
 *
 *  Identity, not value, and the difference is a bug this caught rather than a precaution. Every user
 *  choice goes through `loadInput`, which ASSIGNS a new provenance — so `provenance === bootProvenance`
 *  is exactly "nothing has been chosen in this session". The value-based version of the same test
 *  ("origin is example/<boot brand> and nothing is dirty") reads TRUE after a designer picks that
 *  brand's chip, because boot's placeholder is the same example, and a late host message then discarded a brand they had
 *  just chosen. Two states that are equal by value and different in every way that matters. */
export let bootProvenance: Provenance;
export let theme: Theme;
// The last input that resolved cleanly — the ramps + anchor badges render from THIS, so when a
// live edit fails (lastError set) the flagged anchor swatch still matches the shown ramp (M-16).
export let lastGoodInput: BrandInput;

// ---- the session's brand words (#3883) --------------------------------------------------------------
// Report a problem scrubs a brand's words out of the Activity lines, and an Activity line is an operation's latest
// result, which stays across brand loads, renames and a failed restore. So the words are collected from every brand
// the session holds, not read off the one on screen when the report opens: each resolved brand (`initSession`,
// every good `resolve`), and each brand posted to the host (`main.ts`, which also adds the live and failed-restore
// brands when the report reads). Never pruned: a word stays scrubbed for the rest of the session.
let seenWords: BrandWord[] = [];
/** Add `b`'s words to the session's list. */
export const noteBrandWords = (b: BrandInput | null | undefined): void => {
  if (b) seenWords = mergeWords(seenWords, brandWords(b as unknown as Record<string, unknown>));
};
/** Every brand word the session has held, longest first. */
export const sessionBrandWords = (): readonly BrandWord[] => seenWords;
/** The brand a post to the host carries: `lastGoodInput`, its words added to the session's first. A rename skips
 *  `rebuild()` (`syncIdentity`), so a post is the one moment the root an Activity line will name is known. Here, not in
 *  `main.ts`, so `test-report.ts` runs it: rename, post, load another brand, and the renamed root is still scrubbed. */
export const postedInput = (): BrandInput => { noteBrandWords(lastGoodInput); return lastGoodInput; };
export let rp: ResolvedPreview;
export let currentMode: Mode;
export let lastError: string | null = null;
export let page: PageKey = 'palettes';

/**
 * The start screen's gate — now a READING of the origin, not an independent boolean (#721).
 *
 * It was `let firstRun = false` set in two places. A flag beside the state can disagree with it; a
 * reading cannot. It is also what makes *returning* to the empty state ordinary rather than a
 * feature: "+ New brand" sets the origin to `none` and the start screen follows, so
 * `preview an example → decide to start blank` is two origin changes instead of a wizard re-entered.
 *
 * The web reaches it at boot, from an empty `localStorage`; the plugin reaches it when the host
 * answers `restore-input-empty` (#1197); either reaches it again through `clearOrigin`.
 */
export const firstRun = (): boolean => provenance.origin.kind === 'none';

// ---- invalidation --------------------------------------------------------------------------------

/** What the HOST changed (P2). Named for the fact that moved, not for a painter, so a second reader of the
 *  same fact subscribes rather than edits a switch. `topicsFor` in `state/host-session.ts` maps each host
 *  message to these, purely.
 *   - `host`: a fact the chrome bar shows — the boot read-back, a restore refusal, a prune, any verdict.
 *   - `host:detail`: a verdict landed, so which detail is open (and what it says) may have moved.
 *   - `host:components`, `host:filesetup`, `host:styleguide`: that action's verdict, which its page row shows.
 *   - `host:progress`: the in-flight component build's fraction — a text swap, never a re-render.
 *   - `fonts`: the families the host can load, which the Typography page reads. */
export type HostTopic =
  | 'host' | 'host:detail' | 'host:components' | 'host:filesetup' | 'host:styleguide' | 'host:progress' | 'fonts'
  /** The Build style guides page (S11.2): the file's catalog arrived, or a table of the panel's run moved. */
  | 'host:sgpage'
  /** #2909: the file's Documentation settings (`doc-settings`). */
  | 'host:docs'
  /** #4882: what each Docs output is in the file (`docs-state`). */
  | 'host:docstate'
  /** #2909: Update file's checklist read (`file-sets`). */
  | 'host:update'
  /** #3170: the status strip's reading (`run-progress`), and Update file's run starting, moving and ending. */
  | 'host:run';

/** What changed. `brand`: the working input, the resolved theme or the error (every `rebuild`, and a
 *  wholesale load). `origin`: the provenance was reassigned. `mode`: the mode being viewed. `page`: the
 *  rail destination. `search`: the settings search query. `search:hits`: how many settings it matched on
 *  the page in view. `identity`: the brand's name or namespace moved WITHOUT a rebuild (`syncIdentity`, UI
 *  redesign S3), so whatever shows the name repaints without a re-resolve. `bar`: the top bar's own state moved (a
 *  menu or dialog opened or closed, an import staged; UI redesign S13.1), which `shell/bar.ts` repaints from. Plus the
 *  host topics above. */
export type Topic = 'brand' | 'origin' | 'mode' | 'page' | 'search' | 'search:hits' | 'identity' | 'bar' | HostTopic;
const subscribers = new Map<Topic, Set<() => void>>();

/** Call `fn` whenever `topic` is invalidated. Returns the unsubscribe. */
export const subscribe = (topic: Topic, fn: () => void): (() => void) => {
  let set = subscribers.get(topic);
  if (!set) subscribers.set(topic, (set = new Set()));
  set.add(fn);
  return () => { set!.delete(fn); };
};

/** Tell `topic`'s subscribers, and only them, that it changed. A snapshot of the set is walked, so a
 *  subscriber that unsubscribes (or subscribes another) mid-notification does not skip or double-run
 *  one of its siblings. */
export const invalidate = (topic: Topic): void => {
  const set = subscribers.get(topic);
  if (set) for (const fn of [...set]) fn();
};

// ---- persistence (injected) ------------------------------------------------------------------------

/** A persist call gets the brand and the provenance it is measured against, so a host can keep both (#3880). */
type Persist = (input: BrandInput, provenance: Provenance) => void;
let persist: Persist | null = null;
/** Wire the host's persistence. The web entry passes a `localStorage` writer; the plugin passes none,
 *  because Figma shared-data is written by the plugin's main thread on Apply, not from here. */
export const setPersist = (fn: Persist | null): void => { persist = fn; };

/** While a drag is held (`holdPersist`, a slider from its first `input` to its release), a good rebuild owes a write
 *  instead of making one, and the release writes the last-good brand once (#2487 B1): a drag stores once, not on
 *  every tick. Every other rebuild writes as before. */
let persistHolds = 0;
let persistOwed = false;
const writePersist = (): void => {
  if (persistHolds) persistOwed = true;
  else persist?.(brandState, provenance);
};
export const holdPersist = (): void => { persistHolds++; };
export const releasePersist = (): void => {
  if (!persistHolds || --persistHolds) return;
  if (persistOwed) { persistOwed = false; persist?.(lastGoodInput, provenance); }
  if (backOwed) { backOwed = false; tellBack(); }   // #6053: a drag let go on a value the engine refused
};

// ---- lifecycle -------------------------------------------------------------------------------------

/** How many times the working brand has been replaced, or rewritten from outside a field: started, loaded, restored from
 *  the file, reset, put back by an Undo, a file brand added or removed. Every writer below counts, before anything redraws.
 *  What a page holds outside the brand, such as a name typed and not saved (#5484), belongs to one count and not the next. */
export let brandReplaced = 0;
/** For a replacement the count cannot see yet: Reset in the plugin waits on the host, and adding a file brand writes in place. */
export const dropTypedNames = (): void => { brandReplaced++; };

/** Start the session on `input`: resolve it, take it as the last-good input and the boot provenance,
 *  and view its first mode. The input must already resolve — the entry validates a restored brand
 *  before booting on it, and falls back to an example if it does not. `baseline`, when given, is what
 *  the input is measured against: a web reload restores the one it persisted (#3880). Without it, the
 *  input is its own baseline, as every other boot is. `made` is this same `input` already resolved, by the check a reload
 *  makes first (#6132). */
export const initSession = (input: BrandInput, origin: Origin, baseline?: BrandInput, made?: { readonly theme: Theme; readonly rp: ResolvedPreview }): void => {
  brandReplaced++;
  brandState = input;
  provenance = provenanceOf(origin, baseline ?? brandState);
  bootProvenance = provenance;
  colorsNow();
  theme = made?.theme ?? brandTheme(brandState);
  lastGoodInput = structuredClone(brandState);
  seenWords = [];
  noteBrandWords(lastGoodInput);
  rp = made?.rp ?? resolvePreview(theme, undefined, resolvedModes(theme));
  currentMode = rp.modes[0];
  lastError = null;
  took = true;
};

/** How many times the engine has refused the working brand: a refusal in the same words is still a new one (#5484). */
export let refusals = 0;
/** Whether the working brand, as it stood before the edit being resolved, is one the engine took. False only for a brand
 *  that arrived refused (a file's, or a reset to one): its edits stay, since each may be a step toward a brand that opens. */
let took = true;
/** True while `rebuild` tells the pages that a refused edit went back (#6053): a control then shows the brand's value even
 *  while it has focus. A held drag is left alone until its release, which says it (`releasePersist`). */
export let wentBack = false;
let backOwed = false;
const tellBack = (): void => { wentBack = true; try { invalidate('brand'); } finally { wentBack = false; } };

/** Re-resolve from the current brandState. On failure keep the last-good theme/rp and record the message.
 *
 *  A REFUSED EDIT GOES BACK AT ONCE (#6053, as #5734 did for an added brand's settings). Kept in the working brand, it
 *  made the engine refuse every later edit with it, so nothing made after it was stored, exported or sent to Figma. The
 *  brand goes back to the last one the engine took, and `lastError` keeps the reason until an edit is taken. Returns
 *  whether an edit went back. */
const resolve = (): boolean => {
  try {
    const t = brandTheme(brandState);
    rp = resolvePreview(t, undefined, resolvedModes(t));   // the verdict's cached copy: one resolve per edit (#4234)
    theme = t;
    lastGoodInput = structuredClone(brandState);   // M-16: what a post, an export and storage read
    noteBrandWords(lastGoodInput);   // #3883
    lastError = null;
    took = true;
    writePersist();   // persist the last-good brand (web only — the plugin injects no writer; best-effort)
    return false;
  } catch (e) {
    refusals++;
    lastError = studioMessage((e as Error).message, brandState);   // a floor refusal in the studio's words (Q67 B)
    if (took) brandState = structuredClone(lastGoodInput);
    return took;
  }
};
/** #5484: the theme the engine would make after `write`, to read what a pick would give before it is made. `write` runs on a
 *  copy of the brand, so the brand, the theme, undo and storage stay as they are. Null when the engine refuses it. */
export const themeAfter = (write: () => void): Theme | null => {
  const live = brandState;
  brandState = structuredClone(live);
  try { write(); return brandTheme(brandState); } catch { return null; } finally { brandState = live; }
};
export const rebuild = (): void => {
  const back = resolve();
  colorsNow();
  backOwed = back && persistHolds > 0;
  if (back && !backOwed) tellBack(); else invalidate('brand');
};

/**
 * Propagate the IDENTITY fields (`id` / `root`) from the live `brandState` into the LAST-GOOD input,
 * WITHOUT a `rebuild()` — the cheap, per-keystroke half of the #1196 fix.
 *
 * The Name and Namespace fields skip `rebuild()` so the text caret survives keystrokes (#1073/#1075's
 * skip-rebuild-on-rename lineage). But `rebuild()` was the ONLY refresher of `lastGoodInput` (read by
 * Apply's `postTheme`, web persist, the design.md export, and the export filename), so an ISOLATED
 * identity edit — no lever change after it — never reached it. This copies the identity fields across
 * and re-persists so all of those are correct the instant the field changes, with no re-resolve:
 *  · Apply posts `lastGoodInput` (a BrandInput the plugin re-resolves), so the fresh `root` reaches
 *    the plugin's emission from here alone;
 *  · web persist writes `lastGoodInput`, so a reopen restores the fresh name/namespace;
 *  · `slug(lastGoodInput.id)` and `toDesignMd(lastGoodInput)` pick up the fresh id and display name.
 *
 * It does NOT touch the resolved `theme`. That was the original fix's mistake: `theme.root` and
 * `theme.namespace` are SEPARATE fields — `buildTree` roots the tree at `theme.root` but resolves every
 * color ref under `theme.namespace` (`= <root>.core.palette`, set by `brandTheme`), and `resolveAllModes`
 * bakes ~74% of the aliased refs from `theme.namespace`. Patching only `theme.root` left the tree rooted
 * at the new namespace with the color refs still pointing at the old one — dangling aliases, WORSE than
 * the coherent-but-wrong pre-fix state. Identity is not "pure namespacing you can copy in": the local
 * `theme` used by the DTCG export must be RE-RESOLVED, which `ensureThemeFresh` does at the export boundary.
 *
 * Persists `lastGoodInput` (not the live `brandState`) so the M-15/M-16 invariant holds — a concurrent
 * failing lever edit must not reach storage, but the identity change, always valid on its own, must.
 */
export const syncIdentity = (): void => {
  lastGoodInput.id = brandState.id;
  if (brandState.name === undefined) delete lastGoodInput.name;
  else lastGoodInput.name = brandState.name;
  lastGoodInput.root = brandState.root;
  persist?.(lastGoodInput, provenance);   // web reopen reads the fresh identity
  invalidate('identity');     // S3: the bar's brand name follows the Brand page's name field
};

/**
 * Re-resolve the module-level `theme` from `brandState` when the namespace has drifted since the last
 * resolve — the load-bearing half of the #1196 fix, deferred to the DTCG-export boundary so it stays
 * off the typing path (a `rebuild()` per keystroke would re-resolve the whole theme while the designer
 * types the root). A namespace change moves `brandState.root` but skips `rebuild()` for the caret, so
 * `theme` (rooted + color-namespaced at the OLD root) goes stale. The token export reads that local
 * `theme` via `buildTree(theme)`; called first, this makes the tree's root AND every ref inside it agree
 * on the current namespace. A no-op when nothing drifted (the common case), so it is free on every other
 * export. If a concurrent invalid lever edit makes `rebuild()` throw, `theme` keeps its last-good value —
 * coherent under the old namespace (M-16: emit the last-good, never a failing live state).
 */
export const ensureThemeFresh = (): void => {
  if (theme.root !== (brandState.root ?? 'prism')) rebuild();
};

/** Replace the working brand wholesale and reset the view onto it: first page, first mode.
 *
 *  `origin` IS REQUIRED, AND THAT IS THE ENFORCEMENT (#722, implementing #721). A writer cannot assign
 *  the working brand without saying where it came from — it fails `typecheck` at the call site rather
 *  than passing and leaving `provenance` describing the previous load. `main.ts`'s `loadBrand` is the
 *  one caller; it resets its own menus and re-renders around this. */
export const loadInput = (input: BrandInput, origin: Origin): void => {
  brandReplaced++;
  brandState = structuredClone(input);
  // Set from the SAME value assigned above, before any edit can land — the baseline is what was
  // loaded, not what the state happens to hold when someone next asks.
  provenance = provenanceOf(origin, brandState);
  took = false;   // a brand arriving, not an edit: a refused one stays, so what is on screen is what was opened
  // ONE BATCH, IN THE ORDER RESOLVE, MODE, PAGE (#2487 A13). Every fact is set before anyone is told, so no subscriber
  // paints the new page against the old theme, and each topic is told once.
  resolve();
  colorsNow();
  currentMode = rp.modes[0];
  page = 'palettes';
  invalidate('origin');
  invalidate('brand');
  invalidate('mode');
  invalidate('page');
};

/** Put `input` in as the working brand, as an EDIT: the origin and baseline stay, so the file now differs from what it
 *  loaded and Apply, the overwrite confirm and Reset all see it (#5345 step 3: a brand added to this file as modes). The
 *  caller has already had the engine take it (`assertEngineTakes`). The view stays where it is. */
export const putInput = (input: BrandInput): void => {
  brandReplaced++;
  brandState = structuredClone(input);
  rebuild();
};

/** What Undo load keeps before a load replaces the working brand (#1037): the live input, its provenance, and the
 *  last-good input behind it, which differs from the live one when that brand arrived refused. Here rather than
 *  at the call site so the argument choice is tested (review of f3cca512): `main.ts`'s `loadReplacing` calls this. */
export const stashForLoad = (name: string, asked?: boolean): UndoLoad | null => stashBefore(brandState, provenance, name, lastGoodInput, asked);

/** Make `edit`, which returns null when it is taken, and hand back what its Undo puts back, or null when it was refused
 *  (#4472: removing a brand). `name` is what the edit took, for the offer's words. */
export const editWithUndo = (name: string, edit: () => string | null): UndoLoad | null => {
  const keep = stashEdit(brandState, provenance, name, lastGoodInput);
  entriesBefore.set(keep.input, { modes: new Map(entriesNow()), colors: new Map(colorsNow().now) });
  if (edit() !== null) return null;
  brandReplaced++;
  const after = structuredClone(brandState);
  rebuild();
  return { ...keep, after };
};

/** Put back a brand a load replaced, WITH ITS PROVENANCE (#1037, Undo load): the same reset as `loadInput`, except that
 *  the origin and baseline are the ones it had, not new ones from `input`. So unsaved edits come back still unsaved, and
 *  the overwrite confirm still guards them. `loadInput` would make them the baseline and the confirm would stop asking. */
export const restoreInput = (input: BrandInput, prov: Provenance, lastGood: BrandInput, keepView = false): void => {
  brandReplaced++;
  brandState = structuredClone(input);
  // #4215: an Undo load back to the brand boot put there is a choice, so it must not read as "nothing chosen"
  // (`provenance === bootProvenance`, #1197). The boot marker moves to a copy, so the brand keeps the provenance it had,
  // and what is kept beside it (`keptGradients`, #6058).
  if (prov === bootProvenance) bootProvenance = provenanceOf(prov.origin, prov.baseline);
  provenance = prov;
  const were = entriesBefore.get(input);
  if (were) { modeEntries.set(prov, new Map(were.modes)); colorsBy.get(prov)!.now = new Map(were.colors); }
  took = false;   // as `loadInput`
  resolve();
  colorsNow();
  // The brand may be one that arrived refused (review of 6e73dba1): then the resolve above fails
  // and would leave the LOADED example's theme, last-good input and persisted copy in place. Resolve the last-good brand
  // it had instead, so the theme, what Apply posts and what a web reload opens are the user's again; `lastError` keeps the
  // refusal, so the field still flags the edit, as it did before the load.
  if (lastError !== null) {
    theme = brandTheme(lastGood);
    rp = resolvePreview(theme, undefined, resolvedModes(theme));
    lastGoodInput = structuredClone(lastGood);
    if (persistHolds) persistOwed = true;
    else persist?.(lastGoodInput, provenance);
  }
  // #4808 (owner decision, 2026-12-03): a reset, and its Undo, keep the page and mode in view; only the values change
  // back. A mode the brand put back does not have gives way to its first.
  // The mode is told only when it moved: a page that pins Light (`frame.ts` `syncModePin`) reads any `mode` write while
  // pinned as a new starting point and drops the mode it keeps for the way out.
  const modeWas = currentMode;
  if (!keepView || !rp.modes.includes(currentMode)) currentMode = rp.modes[0];
  if (!keepView) page = 'palettes';
  invalidate('origin');
  invalidate('brand');
  if (!keepView || currentMode !== modeWas) invalidate('mode');
  invalidate('page');
};

/**
 * WHICH COLOR A NAME IS (#6183, #6532, #4472). A name can't say: one color's new name can be another's old one. So each brand
 * color has an identity for the session, a symbol that every rename keeps and no other color is given, and what follows a
 * color holds that. `now` is the color under each name in the working brand. `file.holds` is each color as the brand Reset
 * puts back has it, name and value: the load's until a save, then the save's. It is shared by every load a Reset makes, so a
 * run posted before a Reset still marks it after.
 *
 * A RESET PUTS A STOP BACK ONLY WHERE BOTH AGREE: the brand it puts back has the color's name with the color's own value. Any
 * other stop goes to primary, and the Reset says so. So what Studio never saw (another window's save, an agent's) can cost a
 * gradient its color, and can't give it another one.
 */
type BrandColor = NonNullable<BrandInput['brandColors']>[number];
type Colors = { now: Map<string, symbol>; file: { holds: Map<symbol, BrandColor> } };
const colorsBy = new WeakMap<Provenance, Colors>();
const colorNamed = (list: BrandInput['brandColors'], name: string): BrandColor | undefined => list?.find((c) => c.name === name);
/** The working brand's colors, after any edit: a name it no longer has is dropped, and a color it didn't have is a new one. */
const colorsNow = (): Colors => {
  const list = brandState.brandColors ?? [], had = colorsBy.get(provenance), r: Colors = had ?? { now: new Map(), file: { holds: new Map() } };
  for (const n of r.now.keys()) if (!colorNamed(list, n)) r.now.delete(n);
  for (const c of list) if (!r.now.has(c.name)) {
    const id = Symbol(c.name), was = had ? undefined : colorNamed(provenance.baseline.brandColors, c.name);
    r.now.set(c.name, id);
    if (was && canonical(was) === canonical(c)) r.file.holds.set(id, was);
  }
  colorsBy.set(provenance, r);
  return r;
};
/** Brand colors were renamed, or removed (to null). All in one step, for a brand's rename: one's new name can be another's old one. */
export const moveColors = (moves: ReadonlyMap<string, string | null>): void => {
  const { now } = colorsBy.get(provenance)!, ids = [...moves].map(([from, to]) => [now.get(from) ?? Symbol(from), to] as const);
  for (const from of moves.keys()) now.delete(from);
  for (const [id, to] of ids) if (to !== null) now.set(to, id);
};

/** The gradients the Gradients switch took out of a brand, for the rest of the session (#6058), by the load the brand came
 *  from: a brand loaded over this one never gets them, and Undo load brings this one back with them still kept. `of` is the
 *  color each stop is drawn in, or the name of one of Prism3's own palettes. */
const keptGradients = new WeakMap<Provenance, { list: GradientInput[]; of: (symbol | string)[][] }>();
export const keepGradients = (own: readonly GradientInput[]): void => {
  if (!own.length) { keptGradients.delete(provenance); return; }
  const { now } = colorsNow();
  keptGradients.set(provenance, { list: structuredClone([...own]), of: own.map((g) => g.stops.map((s) => now.get(s.palette) ?? s.palette)) });
};
/** Those gradients, each stop on the name its color has now, or on primary when the color is gone. */
export const keptNow = (): GradientInput[] | undefined => {
  const kept = keptGradients.get(provenance);
  if (!kept) return undefined;
  const names = new Map<symbol | string, string>([...colorsNow().now].map(([n, id]) => [id, n]));
  return kept.list.map((g, gi) => ({ ...structuredClone(g), stops: g.stops.map((s, si) => {
    const c = kept.of[gi]![si]!;
    return { ...s, palette: typeof c === 'string' ? c : names.get(c) ?? 'primary' };
  }) }));
};

/**
 * THE NAME THE FILE LAST HELD FOR EACH ADDED BRAND'S MODE (#5828, owner decision A, 2026-12-24), so Update file can find its Figma
 * mode and rename it in place (`resolveModes`, `apps/plugin/src/rename-modes.ts`). A mode with no entry has its own name
 * there. `held` is null for one added since; `tried` are the names a run posted and may have written before it stopped,
 * newest first. An entry moves with its mode through every rename, so a mode removed and another added under its name are
 * two. It is no part of the brand: nothing stores or exports it but work kept for the next opening (`kept-work.ts`), and it
 * is kept by the load the brand came from, as `keptGradients` is.
 *
 * Kept by the brand's slug, which is its mode's name in Figma's `brand` collection (#4472): a brand's Light and Dark share
 * that one mode, and an older custom mode is a brand named after it.
 */
type ModeEntry = { held: string | null; tried: string[] };
const modeEntries = new WeakMap<Provenance, Map<string, ModeEntry>>();
const entriesNow = (): Map<string, ModeEntry> => { const m = modeEntries.get(provenance) ?? new Map<string, ModeEntry>(); modeEntries.set(provenance, m); return m; };
const entryOf = (name: string): ModeEntry => { const m = entriesNow(), e = m.get(name) ?? { held: name, tried: [] }; m.set(name, e); return e; };
export const modeRenamed = (from: string, to: string): void => { const e = entryOf(from), m = entriesNow(); m.delete(from); m.set(to, e); };
export const modeAdded = (name: string): void => { entriesNow().set(name, { held: null, tried: [] }); };
/** The slug of each added brand in the working brand, in its order. */
const brandSlugs = (): string[] => [...new Set(modesAsBrands(brandState.customModes ?? [], fileBrandSlug(brandState.id, brandState.root ?? 'prism')).map((c) => c.brand))];
/** What a removal's Undo puts back beside the brand, by the copy it keeps (`editWithUndo`): the entries themselves, so a run
 *  in between still marks them, and which color each name was. */
const entriesBefore = new WeakMap<BrandInput, { modes: Map<string, ModeEntry>; colors: Map<string, symbol> }>();
export const modeForgotten = (name: string): void => { entriesNow().delete(name); };
/** For each added brand whose Figma mode may not have its name, the names it can have, newest first (`modesWere`,
 *  `apps/plugin/src/messages.ts`); absent when every one has its own. */
export type ModesWere = Readonly<Record<string, readonly string[]>>;
export const earlierModeNames = (): ModesWere | undefined => {
  const m = entriesNow(), out = brandSlugs().flatMap((name) => {
    const e = m.get(name), names = e ? [...new Set([...e.tried, ...(e.held === null ? [] : [e.held])])] : [name];
    return names[0] === name && names.length === 1 ? [] : [[name, names] as const];
  });
  return out.length ? Object.fromEntries(out) : undefined;
};
/** The loads whose brand Update file has written to the file: the brand they hold is the file's (#6605). */
const inFile = new WeakSet<Provenance>();
/** Theme is posted: each mode's name rides with it. What came of it is said with `modes` on its result: the file holds those
 *  names, or the write stopped part-way and may have, or (absent) nothing was written. Written, it is also the save Reset
 *  goes back to, so each color is kept with it as it was posted. */
export const modesPosted = (): ((modes: 'written' | 'part' | null) => void) => {
  const at = provenance, sent = brandSlugs().map((name) => [entryOf(name), name] as const);
  const { now, file } = colorsNow(), holds = new Map((structuredClone(lastGoodInput).brandColors ?? []).flatMap((c) => (now.has(c.name) ? [[now.get(c.name)!, c] as const] : [])));
  // The brand is stored last, so a run that stopped part-way left the last save's colors as what Reset puts back.
  return (modes) => { if (modes === 'written') { file.holds = holds; inFile.add(at); } for (const [e, name] of sent) { if (modes === 'written') { e.held = name; e.tried = []; } else if (modes === 'part') e.tried = [name, ...e.tried.filter((n) => n !== name)]; } };
};
/** Work kept from an earlier session, on screen again: its modes' names in the file with it. */
export const bringModeNames = (were: ModesWere | undefined): void => { for (const [name, names] of Object.entries(were ?? {})) entriesNow().set(name, { held: null, tried: [...names] }); };

/** RESET TO LAST SAVE (#4808, `state/reset-brand.ts`): the levers back to `saved`, the brand the file holds (the plugin's
 *  last Apply), or, with `saved` null, to the baseline of the last load or import. Through `restoreInput`, so it resolves,
 *  saves as Undo load does, and the brand put back IS the baseline: `isDirty` reads false after it. Unlike a load or Undo
 *  load, it keeps the page and mode in view (`keepView`, owner decision 2026-12-03).
 *
 *  Returns what Undo takes back: the brand as it was, with its provenance (`stashBefore`, under `name`), even when it
 *  matches the brand that was loaded (#5936), or null when the reset changed no value and no gradient kept aside. A reset can change none in the plugin: after an Apply, the brand differs from the one it
 *  loaded and equals the one the file holds, so the reset only makes the file's brand the baseline. */
export const resetToSaved = (saved: BrandInput | null, name: string): UndoLoad | null => {
  // With no saved brand the baseline stays, but the load is a new one all the same (#6183), so what is kept beside it can move
  // and an Undo goes back to its own. The modes' names in the file (#5828) stay with both.
  const was = provenance, reset = resetProvenance(was, saved), to = reset === was ? { ...was } : reset;
  const kept = keptGradients.get(was), modes = modeEntries.get(was), had = colorsNow();
  if (reset === was && modes) modeEntries.set(to, modes);
  const changed = isDirty(brandState, to);
  const keep = stashBefore(brandState, provenance, name, lastGoodInput, true)!;
  // #5509: the baseline can itself be one the engine refuses (a file that opened on it), so what the screen falls back to
  // is the brand it shows now, never the baseline, which would throw here. The refusal reads as it did on load.
  restoreInput(to.baseline, to, lastGoodInput, true);
  // Each color of the brand put back is the one the last save had under that name with that value, or a new one. A color Studio
  // knows no save of counts as it is now.
  const r = colorsNow(), list = to.baseline.brandColors ?? [], held = [...had.file.holds];
  for (const [n, id] of had.now) { const c = colorNamed(keep.input.brandColors, n); if (c && !had.file.holds.has(id)) held.push([id, c]); }
  for (const c of list) { const same = held.find(([, h]) => canonical(h) === canonical(c)); if (same) r.now.set(c.name, same[0]); }
  had.file.holds = new Map(list.map((c) => [r.now.get(c.name)!, c]));
  r.file = had.file;
  // The file's brand is this same brand, saved with its gradients off, so the ones kept beside it go with it (#6058). A
  // load the file never took is another brand, so its gradients stay with it, for Undo reset (#6605).
  let fell: string[] = [];
  const same = !saved || was.origin.kind === 'file' || inFile.has(was);
  if (kept && same && !to.baseline.gradients) {
    keptGradients.set(to, kept);
    const back = new Set(r.now.values()), known = new Set([...had.now.values(), ...held.map(([id]) => id)]);
    // A color removed before the last save was on primary already, and its removal said so.
    fell = kept.list.filter((_, gi) => kept.of[gi]!.some((c) => typeof c === 'symbol' && known.has(c) && !back.has(c))).map((g) => g.name);
  }
  return fell.length ? { ...keep, fell } : changed ? keep : null;
};

/** Return to the start moment without touching the working brand: the origin becomes `none`, so
 *  `firstRun()` reads true and the start screen follows (#722). */
export const clearOrigin = (): void => {
  provenance = noOrigin(brandState);
  colorsNow();
  invalidate('origin');
};

/** The palette `palette` is in `mode`: an added brand's modes swap the file's for its own (`modePalettes`, #4472). */
export const inMode = (palette: string, mode: string = currentMode): string => theme.modePalettes?.[mode]?.swaps[palette] ?? palette;
export const setCurrentMode = (m: Mode): void => { currentMode = m; invalidate('mode'); };
export const setPage = (k: PageKey): void => { page = k; invalidate('page'); };

// ---- settings search (UI redesign S1.2, the owner's QA note Q3) -------------------------------------
// View state, like the page and the mode: never part of the brand. The search field writes the query;
// whatever shows settings filters itself to it and reports how many it matched. The field itself only
// reads `searchHits`, so typing never rebuilds it.

/** The settings search query, as typed. Empty means no search. */
export let searchQuery = '';
/** How many settings the query matched on the page in view, or null when nothing has been searched. */
export let searchHits: number | null = null;
/** #6350: how many component sets it matched, on Components, whose list is sets; null on every other page. */
export let searchSets: number | null = null;
export const setSearch = (q: string): void => { searchQuery = q; invalidate('search'); };
export const setSearchHits = (n: number | null, sets: number | null = null): void => { searchHits = n; searchSets = sets; invalidate('search:hits'); };

// ---- paths into the input --------------------------------------------------------------------------

export const getPath = (o: any, p: string): any => p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
/** Write `v` at the dot path `p`, creating missing parents. `undefined` is a clear (#3878): it deletes the key,
 *  creates nothing, and prunes each parent object it leaves empty, so a value set and then put back to Auto
 *  leaves the brand byte-identical to one never edited (the rule `clearSurface` and `pruneModeLevers` hold).
 *  An array is never pruned, and neither is `o` itself. `null` is a value, not a clear. */
export const setPath = (o: any, p: string, v: unknown): void => {
  const ks = p.split('.');
  const last = ks.pop()!;
  if (v === undefined) {
    const chain: any[] = [o];
    for (const k of ks) {
      const next = chain[chain.length - 1][k];
      if (next == null || typeof next !== 'object') return;
      chain.push(next);
    }
    delete chain[ks.length][last];
    for (let i = ks.length; i > 0; i--) {
      const node = chain[i];
      if (Array.isArray(node) || Object.keys(node).length) break;
      delete chain[i - 1][ks[i - 1]!];
    }
    return;
  }
  let cur = o;
  for (const k of ks) { if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {}; cur = cur[k]; }
  cur[last] = v;
};

// ---- per-mode modeLevers read/write (single source for every per-mode editor) ---------------------
// The per-mode lever axes (radius/tempo/density selects, the typography family/weight/leading/tracking
// editors, the shadow softness/tint sliders) all read + write `brandState.modeLevers[mode].<path>` with
// the SAME prune-to-byte-identical invariant: a mode whose overrides are all cleared must revert to
// exactly the no-override state. These three helpers own that so no editor re-implements it (and can't
// drift from it). `path` is a dot path into the mode entry (e.g. 'radius', 'families.display',
// 'shadow.tint.hue').
export const getModeLever = (mode: string, path: string): unknown => {
  let node: any = brandState.modeLevers?.[mode];
  for (const p of path.split('.')) { if (node == null) return undefined; node = node[p]; }
  return node;
};
/** Drop empty nested maps and the mode entry (and modeLevers itself) so an all-cleared mode is byte-
 *  identical to never having had an override. */
export const pruneModeLevers = (mode: string): void => {
  const ml = brandState.modeLevers; if (!ml) return;
  const e = ml[mode];
  const dropEmpties = (o: any): void => {
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) { dropEmpties(v); if (!Object.keys(v).length) delete o[k]; }
    }
  };
  if (e) { dropEmpties(e); if (!Object.keys(e).length) delete ml[mode]; }
  if (!Object.keys(ml).length) brandState.modeLevers = undefined;
};
/** Set `modeLevers[mode].<path>` to `value` (creating the nested maps), or delete it when `value` is
 *  undefined / '' — then prune empties. Does NOT re-render (callers pick apply/applyFull).
 *  In an added brand's mode it writes every mode of that brand (#5734, owner option B): these settings are the brand's,
 *  not an appearance's (docs/47 §2.16), and the engine refuses a brand whose modes differ. Any other mode is its own. */
export const setModeLever = (mode: string, path: string, value: unknown): void => {
  const customs = brandState.customModes ?? [];
  const brand = customs.find((m) => m.name === mode)?.brand;
  if (brand === undefined) { writeModeLever(mode, path, value); return; }
  for (const m of customs) if (m.brand === brand) writeModeLever(m.name, path, value);
};
const writeModeLever = (mode: string, path: string, value: unknown): void => {
  const ml = brandState.modeLevers ?? (brandState.modeLevers = {});
  const e: any = ml[mode] ?? (ml[mode] = {});
  const parts = path.split('.');
  const last = parts.pop()!;
  let node: any = e;
  for (const p of parts) node = node[p] ?? (node[p] = {});
  if (value !== undefined && value !== '') node[last] = value; else delete node[last];
  pruneModeLevers(mode);
};
