/**
 * The start window's decisions, with no DOM (UI redesign S12). The Start area (`shell/start-area.ts`, since #5345 1b) draws it; what it starts a
 * brand from, how it reads a hex, how it counts what the guard would discard, and the design.md import check live
 * here, so a Node test can hold each of them (`test-start-input.ts`).
 *
 * ONE IMPORT CHECK FOR EVERY PASTE AND EVERY FILE (the S12 scoping report's trap). The brand menu's paste box and the
 * start window's paste box both call `validatePaste`; the two file pickers call `validateDesignMd`. Two copies would
 * drift, and the failure is one of them accepting a brief the other refuses.
 *
 * WHERE AN IMPORT ERROR POINTS (owner decision S7). An error reads "Line ‹n›: ‹what is wrong›. ‹How to fix it›.", and
 * an error with no line drops the "Line ‹n›: " prefix. The engine's parser hands its line over as data (#5321,
 * `DesignMdError.frontmatterLine`), counted from the file's first line since #5358 (the opening `---` is line 1, and the parser refuses a brief that
 * does not open with it), so it is the file line as it stands; its words are never parsed for it. An engine refusal that names a key (`surfaces.light.base: …`) or quotes one is
 * found in the front matter by name. A JavaScript error out of the engine (a `TypeError` on a missing key) names no
 * line, so it is never guessed at: a wrong line is worse than none.
 */
import { type BrandInput, hexToRgb, rgbToOklch, storedOklch, parseDesignMd, parseStandardDesignMd, standardToBrandInput, isStandardDesignMd, resolveHexAnchors, withoutBlanks, assertBrandSettings, assertOverrideNames } from '@prism3/engine';
import { studioMessage } from './floor-refusal';
import { plainReason } from './messages';
import { assertEngineTakes } from './engine-takes';

// ---- the brands a start path makes ------------------------------------------------------------------

/** The starting point a color seeds: one mid-indigo primary and a derived neutral, action defaults to primary, the
 *  namespace at the `prism` placeholder. Only its id, root and modes reach a seeded brand: `seedFromColor` replaces the
 *  primary and the neutral. Unchanged from `main.ts`'s `NEW_BRAND`, so the color path writes the same bytes. */
const NEW_BRAND = (): BrandInput => ({
  id: 'untitled', root: 'prism',
  modes: ['light'],
  primary: { l: 0.55, c: 0.15, h: 262 },
  neutral: { hue: 262, chroma: 0.006, auto: true },
});

/** Seed a fresh brand from one hex color: the color's OKLCH becomes the primary, and the neutral leans to its hue. */
export const seedFromColor = (hexVal: string): BrandInput => {
  const o = rgbToOklch(hexToRgb(hexVal));
  // A pure gray has no hue for the neutral to lean to (#2241), so the neutral is gray too: the owner's no-hue rule
  // (Q58 B, Q73 A) as the fallback, which also leaves its shadows untinted. Stored with hue 0, never the noise.
  return { ...NEW_BRAND(), primary: storedOklch(o), neutral: o.h === null ? { hue: 0, chroma: 0 } : { hue: o.h, chroma: 0.006 } };
};

/** "Start with a neutral default" (owner decision G13 A): a neutral gray primary and every default, concept v6's Blank
 *  (`l 0.5, c 0.03, h 250`, its neutral at hue 250 and chroma 0.004). The neutral follows the primary's hue, as every
 *  new brand's does. It replaced `NEW_BRAND()`, a saturated indigo, which the card's own words called neutral. */
export const BLANK_BRAND = (): BrandInput => ({
  id: 'untitled', root: 'prism',
  modes: ['light'],
  primary: { l: 0.5, c: 0.03, h: 250 },
  neutral: { hue: 250, chroma: 0.004, auto: true },
});

// ---- the color card's hex ---------------------------------------------------------------------------

/** What a bad hex shows (owner decision S3). */
export const HEX_ERROR = 'Enter a hex color as #rrggbb.';
/** The hex the color card starts from, or null when the field does not hold one. Six digits after a `#`; spaces
 *  around it are ignored. The color picker only writes this form, so a refusal is always about the typed text. */
export const readHex = (text: string): string | null => {
  const t = text.trim();
  return /^#[0-9a-f]{6}$/i.test(t) ? t : null;
};

// ---- the guard (owner decisions G15 A, S10) ---------------------------------------------------------

/** The guard's three strings, for `n` edits to `brand`, replaced by `choice`. The approved wording is plural; one
 *  edit takes its singular form. With no edits (#5979, approved by the owner, 2027-01-01) it says what the choice does to the brand that is open, and,
 *  where `saved` (the file holds that brand), what the next Update file would do. `back` is the brand Undo load returns to. */
export type GuardText = { readonly title: string; readonly body: string; readonly discard: string };
export const guardText = (brand: string, choice: string, n: number, saved = false, back = brand): GuardText => ({
  title: `Replace ${brand} with ${choice}?`,
  body: n === 0
    ? `It replaces ${brand} rather than opening beside it. Undo load brings ${back} back until your next edit.${saved ? ` The next Update file would write the new brand over ${brand} in this file.` : ''}`
    : n === 1
      ? `1 edit to ${brand} is not saved to a file. Export first to keep it.`
      : `${n} edits to ${brand} are not saved to a file. Export first to keep them.`,
  discard: n === 0 ? 'Replace brand' : n === 1 ? 'Discard 1 edit' : `Discard ${n} edits`,
});

/** #6160 (owner, 2026-12-24: A), DRAFT: the question when the file's saved brand can't be read. It was never on screen, so
 *  Undo load can't bring it back, and only the next Update file writes over it. */
export const unreadGuardText = (choice: string): GuardText => ({
  title: `Replace this file’s saved brand with ${choice}?`,
  body: "This file’s saved brand couldn’t be read. The next Update file would write the new brand over it.",
  discard: 'Replace brand',
});

// ---- design.md import --------------------------------------------------------------------------------

/** An import refused: what to say, the file line it is about, when one is known, and the parser's or the engine's own text, for Details. */
export type ImportError = { readonly text: string; readonly line: number | null; readonly why?: string };
export type ImportResult = { readonly input: BrandInput; /** What was changed to read the brief (#7066, #6777). */ readonly notes?: readonly string[]; /** One of those changes how something looks or moves. */ readonly look?: true } | { readonly error: ImportError };

/** The empty paste box (owner decision S2). */
export const PASTE_EMPTY = 'Paste a design.md brief or choose a file first.';

/** The words a designer reads. The line is in them where it is known, so this only closes a sentence that has no period. */
export const importErrorText = (e: ImportError): string => (/[.!?]$/.test(e.text.trim()) ? e.text.trim() : `${e.text.trim()}.`);

/** A comment-free front-matter line: the parser's own rule, a `#` at the start or after a space. */
const uncommented = (line: string): string => line.replace(/(^|\s)#.*$/, '$1');
const indentOf = (line: string): number => line.length - line.trimStart().length;
const isKey = (line: string, key: string): boolean => {
  const esc = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^\\s*(?:- )?["']?${esc}["']?\\s*:`).test(uncommented(line));
};

/** The file line an engine message is about, or null. `internal`: the engine threw a JavaScript error rather than a
 *  refusal of its own, which names no line. */
export const errorLine = (text: string, message: string, internal: boolean): number | null => {
  if (/must open with a '---'/.test(message)) return 1;
  if (internal) return null;
  const lines = text.split('\n');
  if (lines[0]?.trim() !== '---') return null;
  const close = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
  const end = close < 0 ? lines.length : close;

  // A path the message opens with ("surfaces.light.base: …", "gradients[0].stops[1].position: …"): each name a key nested
  // under the last, each number an entry of the list there, or the rest of the path inside a one-line `{ … }`.
  const path = /^([A-Za-z][\w-]*(?:\.[\w-]+|\[\d+\])*)\s*:/.exec(message)?.[1];
  if (path) {
    let found = -1;
    let indent = -1;
    const segs = path.match(/[\w-]+|\[\d+\]/g) ?? [];
    for (let at = 0; at < segs.length;) {
      const seg = segs[at], entry = seg.startsWith('[') ? Number(seg.slice(1, -1)) : null;
      // A color's name is one key with dots in it (`text.primary:`), so a line's key may spell several names.
      let used = 1;
      let hit = -1, nth = -1, dash = -1;
      // An entry's first key can sit on its own `- ` line, so a key's search starts there.
      for (let i = found < 0 ? 1 : entry === null && /^\s*- /.test(lines[found]) ? found : found + 1; i < end; i++) {
        const raw = lines[i];
        if (!uncommented(raw).trim()) continue;
        const item = /^\s*-(\s|$)/.test(raw);
        if (i > found && found >= 0 && (indentOf(raw) < indent || (indentOf(raw) === indent && !(entry !== null && item)))) break;   // left the block
        if (entry === null) {
          if (found < 0 && indentOf(raw) !== 0) continue;
          let n = segs.length - at;
          while (n > 0 && !isKey(raw, segs.slice(at, at + n).join('.'))) n--;
          if (n) { hit = i; used = n; break; }
          continue;
        }
        if (dash < 0) dash = indentOf(raw);
        if (item && indentOf(raw) === dash && ++nth === entry) { hit = i; break; }
      }
      if (hit < 0) break;
      at += used;
      indent = indentOf(lines[hit]);
      const flow = /[[{]/.test(uncommented(lines[hit]).replace(/^[^:{[]*:/, ''));   // the rest is on this line
      found = hit;
      if (flow) break;
    }
    if (found >= 0) return found + 1;
  }

  // A quoted name: first as a key, then as a whole word in a value.
  for (const m of message.matchAll(/'([^'\n]+)'|"([^"\n]+)"|`([^`\n]+)`/g)) {
    const q = (m[1] ?? m[2] ?? m[3]).trim();
    if (q.length < 2) continue;
    for (let i = 1; i < end; i++) if (isKey(lines[i], q)) return i + 1;
    const esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const word = new RegExp(`(^|[^\\w-])${esc}($|[^\\w-])`);
    for (let i = 1; i < end; i++) if (word.test(uncommented(lines[i]))) return i + 1;
  }
  return null;
};

/** #4193 D: the next step after a design.md that loaded but could not be used (DRAFT, for the owner). A refusal the
 *  studio rewords already ends on its own fix (the contrast floor's, Q76 A), so this follows the raw message only. */
export const IMPORT_NEXT_STEP = 'Fix it in the design.md, then import it again.';

/** #5321: the line a parser refusal names, read off the error as data (`DesignMdError`, `design-md.ts`): the file line,
 *  and the words with the parser's own line left out, so the line in the sentence is the only one the reader sees. */
const parserLine = (e: unknown): { line: number; unlocated: string } | null => {
  const x = e as { frontmatterLine?: unknown; unlocated?: unknown } | null;
  return typeof x?.frontmatterLine === 'number' && typeof x.unlocated === 'string' ? { line: x.frontmatterLine, unlocated: x.unlocated } : null;
};

/** #5484 step 6, DRAFT: why a design.md was refused, in plain words, by what the refusal says. The common ones only, as a refused
 *  change's are (`plainReason`): any other is in Details alone. */
const PLAIN_IMPORT: readonly (readonly [RegExp, string])[] = [
  [/has no setting by this name/, 'It has a setting that Prism3 doesn’t know.'],
  [/has no color by this name/, 'It names a color that this brand doesn’t have.'],
  [/the font name is blank/, 'A font name in it is blank.'],
  [/the type style is empty/, 'A type style in it is empty.'],
  [/ is invalid — must be /, 'One of its settings has a value that can’t be used there.'],
  [/unknown mode /, 'It names a mode that Prism3 doesn’t have.'],
  [/ is indented/, 'A line in it is indented by the wrong amount.'],
  [/not closed/, 'Its settings aren’t closed. Add a line of three dashes after them.'],
];
/** What to do next, naming the line where one is known. */
const fixIt = (line: number | null): string => (line === null ? IMPORT_NEXT_STEP : `Fix line ${line}, then import it again.`);
const refusal = (text: string, e: unknown, lead: string, input?: BrandInput): { error: ImportError } => {
  const message = (e as Error)?.message ?? String(e);
  const internal = e instanceof TypeError || e instanceof ReferenceError || e instanceof RangeError;
  const parsed = parserLine(e);
  const line = parsed ? parsed.line : errorLine(text, message, internal);
  // A contrast floor refusal reads in the studio's words (Q67 B), ending on the file's key (Q76 A); the line is
  // still found from the engine's key.
  const shown = input ? studioMessage(message, input, 'import') : message;
  const plain = shown !== message ? shown : PLAIN_IMPORT.find(([re]) => re.test(message))?.[1] ?? plainReason(message);
  return { error: { text: [lead, plain, fixIt(line)].filter(Boolean).join(' '), line, why: (parsed ? parsed.unlocated : message).trim() } };
};

/** Engine acceptance IS the validation: parse the design.md, then confirm the engine builds it. Returns the
 *  BrandInput or an error; the working brand is never touched here. The CLI's schema check reads its
 *  schema from disk, so Studio asks `assertBrandSettings` (#6059), which `test.ts` holds to the same schema.
 *
 *  Mirrors cli.ts's dialect detection (#556): a design.md may be ENGINE-NATIVE (front matter compiles 1:1 to
 *  BrandInput, `parseDesignMd`) or STANDARD (a flat `colors:` hex map, `parseStandardDesignMd` +
 *  `standardToBrandInput`). A top-level flat `colors:` map is the standard dialect; engine-native briefs never have
 *  one. */
/** Text that isn't a design.md at all: it opens with no fence, whichever parser says so. Any other parser refusal is about one line of it. DRAFT. */
const NOT_A_DESIGN_MD = 'This isn’t a design.md. It should start with a line of three dashes.';
const CANT_READ = 'This design.md couldn’t be read.';
const CANT_LOAD = 'This design.md couldn’t be loaded.';
const NO_FENCE_RE = /design\.md must open with a '---' YAML frontmatter fence on the first line/;
const parseRefusal = (text: string, e: unknown): { error: ImportError } => {
  const r = refusal(text, e, CANT_READ);
  return NO_FENCE_RE.test((e as Error)?.message ?? '') ? { error: { ...r.error, text: NOT_A_DESIGN_MD } } : r;
};

/** A brand as Studio stores it: every hex anchor (#4133) converted to the OKLCH `brandTheme` converts it to. Studio's
 *  color fields read an OKLCH object, and a hex kept as a string showed as #NaNNaNNaN (#4312 review). Applied to every
 *  brand that enters from outside: an imported design.md here, and the file's stored brand in `main.ts` (an agent's
 *  apply-theme can store a hex anchor). A blank setting is dropped here too, so no page reads a null. Anything that isn't a hex at an anchor is left for the engine to judge. */
export const storedInput = (raw: unknown): BrandInput => resolveHexAnchors(withoutBlanks(raw)).input as BrandInput;

export const validateDesignMd = (text: string): ImportResult => {
  if (!text.trim()) return { error: { text: 'Nothing to import — the file is empty.', line: null } };

  let std;
  try { std = parseStandardDesignMd(text); }
  catch (e) { return parseRefusal(text, e); }
  const isStandard = isStandardDesignMd(std);

  let input: BrandInput;
  let notes: string[] | undefined;
  let look: true | undefined;
  if (isStandard) {
    try { input = standardToBrandInput(std).input; }
    catch (e) { return refusal(text, e, CANT_LOAD); }
  } else {
    try { const md = parseDesignMd(text); input = md.input; notes = md.notes; look = md.look; }
    catch (e) { return parseRefusal(text, e); }
  }
  input = storedInput(input);

  // #6059: first, that every setting in the brief is one Prism3 has, holding what it takes. The engine skips a name it doesn't
  // know, so a brand from a later build still opens, which let a misspelled setting import and then do nothing.
  // Then asked as the store asks (`assertEngineTakes`: the theme, then `resolvePreview`): some refusals are made past
  // `brandTheme` (the contrast floor's, #2227; the shadow mode-entry shape's, #4549), and a brief that passed here
  // would otherwise look loaded while the store held the previous brand.
  try { assertBrandSettings(input); assertOverrideNames(input); assertEngineTakes(input); }
  catch (e) { return refusal(text, e, CANT_LOAD, input); }
  return { input, ...(notes ? { notes } : {}), ...(look ? { look } : {}) };
};

/** A paste box's check, shared by the brand menu and the start window: an empty box asks for a brief (S2), anything
 *  else is `validateDesignMd`. */
export const validatePaste = (text: string): ImportResult =>
  (text.trim() ? validateDesignMd(text) : { error: { text: PASTE_EMPTY, line: null } });

/** The file pickers' types (owner decision G12 A: all three, as today). */
const MD_FILE_RE = /\.(md|markdown|txt)$/i;
export const IMPORT_ACCEPT = '.md,.markdown,.txt,text/markdown,text/plain';

/** What a file of another type shows, from the start window and the brand menu alike (owner decision S6). It names
 *  the three types the pickers accept (G12 A). */
export const FILE_TYPE_ERROR = 'Choose a .md, .markdown or .txt file.';
/** Is `file` one the pickers accept: a .md, .markdown or .txt name, or a text type. */
export const isDesignMdFile = (file: { name: string; type?: string }): boolean =>
  MD_FILE_RE.test(file.name) || /^text\//.test(file.type || '');

/** Read a chosen file as design.md text, refusing other file types up front (#160). */
export const readDesignMdFile = (file: File): Promise<{ text: string } | { error: string }> => {
  if (!isDesignMdFile(file)) return Promise.resolve({ error: FILE_TYPE_ERROR });
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve({ text: String(r.result ?? '') });
    r.onerror = () => resolve({ error: `Couldn’t read "${file.name}". Choose the file again, or paste its text.` });
    r.readAsText(file);
  });
};
