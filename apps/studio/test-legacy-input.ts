/**
 * #4206: a brand stored in a file before a validation tightened loads, migrated, with a note (`src/state/legacy-input.ts`).
 *
 *   npx tsx apps/studio/test-legacy-input.ts
 *
 * INDEPENDENCE (docs/34). Each legacy shape is a literal planted on the aurora example, and the premise of each arm is the
 * ENGINE's own refusal of it, asked directly. "It loads" is the engine's `brandTheme` taking the migrated brand, and the
 * restore's own check, `reduce` in `host-session.ts`, accepting it. Every expected value (the step an anchor moves to, the
 * keys left) is a literal typed here, read off the aurora ramps (25, 50, 100, …, 950 by 50), never off the module.
 *
 * Mutations that fail here by name: drop the `links` fix → `#4206 links: …`; drop the unknown-column fix → `#4206
 * modeAnchors column: …`; drop the off-ramp loop → `#4206 off-ramp …`; let the loop move a step the refusal does not name
 * (a different regex group) → `#4206 off-ramp …: … moves to`.
 *
 * #5068 (section 6): a stored `typography.links` without bare body or caption. The expected lists are typed here, never
 * read off `TYPE_LINK_REQUIRED`. Mutations that fail here by name: drop the caption restore → `#5068 [title] …` and
 * `#5068 [body.lg, caption] …`; always add the note → `#5068 compliant …: … no note`; return a copy of a compliant brand
 * (`input: b`) → `#5068 compliant …: returned as given` and `#4206 current: …`.
 *
 * #4538 (section 9): a stored minimum viewport of 0 or below. Mutations that fail here by name: drop the
 * `raiseMinViewport` call → `#4538 0: …`; raise to the 375 default → `#4538 0: becomes 1` and `… a 48px heading`; compare
 * with `=== 0` → `#4538 -100: …`; always raise to 1 → `#4538 0 under a maximum of 1: …`.
 *
 * #5729 (section 8): an `icons` block with a name #5131 removed. The 23 pairs are typed here, never read off the engine's table.
 * Mutations that fail here by name: drop the icon step → `#5729 …` for each name; drop the note for a setting left out →
 * `#5729 conflict: …`; move the icon step below the anchor loop → `#5729 beside an off-ramp anchor …`.
 */
import { brandTheme, buildTree, renameClashingModes, type BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { migrateStoredInput } from './src/state/legacy-input';
import { lineOf, message, type Message } from './src/state/messages';

/** The strip's line, as the list words it (#5484). */
/** A card's title and sentence, then its Details (#5484 step 7). */
const whole = (m: Message): string => `${lineOf(m)} | ${m.detail}`;
const migratedLine = (notes: readonly string[]): string => whole(message('file-brand-updated', [notes]));
const migratedWebLine = (notes: readonly string[], saved = true): string => whole(message('saved-brand-updated', [notes, false, saved]));
import { initialHostSession, reduce } from './src/state/host-session';
import { validateDesignMd } from './src/state/start-input';
import { savedFrom } from './src/state/reset-brand';
import { engineRefusal } from './src/state/engine-takes';
import { MODE_REFS, renameMode } from './src/state/name-refs';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const aurora = (exampleBrands as Record<string, BrandInput>).aurora;
const plant = (patch: Record<string, unknown>): Record<string, unknown> => ({ ...structuredClone(aurora), ...patch });
const refusal = (b: unknown): string | null => { try { brandTheme(structuredClone(b) as BrandInput); return null; } catch (e) { return (e as Error).message; } };
/** The restore's own check: `reduce` returns a new session for a blob it accepts, the same one for a refusal. */
const restores = (input: unknown): boolean => { const s0 = initialHostSession(); return reduce(s0, { kind: 'restore-input', input }) !== s0; };

console.log('\n1. #4206: a current brand comes through untouched');
{
  const b = plant({});
  const m = migrateStoredInput(b);
  ok(m.input === b && m.notes.length === 0, `#4206 current: the aurora example is returned as given, with no note (${m.notes.length} notes)`);
  const junk = { name: 'b' };
  const j = migrateStoredInput(junk);
  ok(j.input === junk && j.notes.length === 0, '#4206 current: a blob the engine refuses for another reason is returned as given');
  const other = plant({ surfaces: { light: { base: 'grey' } } });
  const o = migrateStoredInput(other);
  ok(o.input === other && o.notes.length === 0 && refusal(o.input) !== null, '#4206 current: a brand refused for a reason no migration covers stays refused, unchanged');
  // Review S1 (#4285): a current brand with something for each fix to touch. An unnamed interactive column is named after its
  // palette, and a named one by its name; both key a valid modeAnchors entry, so a migration that misreads either column
  // drops a valid anchor from a brand the engine accepts.
  const cols = plant({
    brandColors: [...(aurora.brandColors ?? []), { name: 'teal', oklch: { l: 0.6, c: 0.11, h: 190 } }, { name: 'coral', oklch: { l: 0.65, c: 0.15, h: 30 } }],
    interactivePalettes: [{ palette: 'teal' }, { name: 'promo', palette: 'coral' }],
    modeAnchors: { dark: { teal: 400, promo: 300 } },
  });
  ok(refusal(cols) === null, `#4206 current columns premise: the engine accepts the brand with an unnamed and a named interactive column (${refusal(cols)})`);
  const c = migrateStoredInput(cols);
  ok(c.input === cols && c.notes.length === 0, `#4206 current columns: a brand whose anchors key an unnamed and a named interactive column is returned as given, with no note (${JSON.stringify(c.notes)})`);
}

console.log('\n2. #4206: typography.links: [] (written by the Studio before #3707)');
{
  const b = plant({ typography: { ...(aurora as { typography?: object }).typography, links: [] } });
  ok(/typography\.links is empty/.test(refusal(b) ?? ''), `#4206 links premise: the engine refuses the stored brand, as #3707 made it (${refusal(b)})`);
  ok(!restores(b), '#4206 links premise: the restore refuses it as stored');
  const m = migrateStoredInput(b);
  const t = (m.input as { typography?: Record<string, unknown> }).typography ?? {};
  ok(!('links' in t) && refusal(m.input) === null && restores(m.input), `#4206 links: the migrated brand drops the empty list and loads (${refusal(m.input)})`);
  ok(m.notes.length === 1 && /Link styles/.test(m.notes[0]), `#4206 links: one note names the link styles (${JSON.stringify(m.notes)})`);
  ok(JSON.stringify((b as { typography: { links: unknown } }).typography.links) === '[]', '#4206 links: the stored blob itself is not changed');
}

console.log('\n3. #4206: a modeAnchors column that is no interactive column (ignored before #3873)');
{
  const b = plant({ modeAnchors: { dark: { secondary: 500, primary: 400 }, light: { ghost: 300 } } });
  ok(/'secondary' is not an interactive column/.test(refusal(b) ?? ''), `#4206 modeAnchors column premise: the engine refuses it, as #3873 made it (${refusal(b)})`);
  const m = migrateStoredInput(b);
  ok(JSON.stringify((m.input as { modeAnchors?: unknown }).modeAnchors) === JSON.stringify({ dark: { primary: 400 } }) && refusal(m.input) === null && restores(m.input),
    `#4206 modeAnchors column: secondary and ghost go, primary stays, an emptied mode goes, and it loads (${JSON.stringify((m.input as { modeAnchors?: unknown }).modeAnchors)})`);
  ok(m.notes.length === 2 && m.notes.every((n) => /no button set has that name/.test(n)), `#4206 modeAnchors column: one note per column dropped (${JSON.stringify(m.notes)})`);
  const legacy = plant({ brandColors: [...(aurora.brandColors ?? []), { name: 'teal', oklch: { l: 0.6, c: 0.11, h: 190 } }], accentPalette: 'teal', modeAnchors: { dark: { accent: 400 } } });
  const lm = migrateStoredInput(legacy);
  ok(refusal(legacy) === null && lm.input === legacy && lm.notes.length === 0, `#4206 modeAnchors column: the legacy accentPalette's own 'accent' column is a column, and stays (${refusal(legacy)})`);
}

console.log('\n4. #4206: an anchor step off its ramp (fell back to 500 before #3873)');
{
  const b = plant({ actionAnchorStep: 333, destructiveAnchorStep: 777, modeAnchors: { dark: { primary: 520 } } });
  ok(/the nearest step is/.test(refusal(b) ?? ''), `#4206 off-ramp premise: the engine refuses it (${refusal(b)})`);
  const m = migrateStoredInput(b);
  const mi = m.input as { actionAnchorStep?: number; destructiveAnchorStep?: number; modeAnchors?: { dark?: { primary?: number } } };
  ok(mi.actionAnchorStep === 350, `#4206 off-ramp actionAnchorStep: 333 moves to 350 (${mi.actionAnchorStep})`);
  ok(mi.destructiveAnchorStep === 800, `#4206 off-ramp destructiveAnchorStep: 777 moves to 800 (${mi.destructiveAnchorStep})`);
  ok(mi.modeAnchors?.dark?.primary === 500, `#4206 off-ramp modeAnchors.dark.primary: 520 moves to 500 (${mi.modeAnchors?.dark?.primary})`);
  ok(refusal(m.input) === null && restores(m.input), `#4206 off-ramp: the migrated brand loads (${refusal(m.input)})`);
  ok(m.notes.length === 3 && m.notes.some((n) => /from 333 to 350/.test(n)) && m.notes.some((n) => /dark anchor for 'primary' moved from 520 to 500/.test(n)),
    `#4206 off-ramp: one note per anchor moved, naming both steps (${JSON.stringify(m.notes)})`);
  const ip = plant({ brandColors: [...(aurora.brandColors ?? []), { name: 'teal', oklch: { l: 0.6, c: 0.11, h: 190 } }], interactivePalettes: [{ palette: 'teal', anchorStep: 610 }] });
  const im = migrateStoredInput(ip);
  ok(/interactivePalettes\[0\]\.anchorStep/.test(refusal(ip) ?? '') && (im.input as { interactivePalettes: { anchorStep: number }[] }).interactivePalettes[0].anchorStep === 600 && refusal(im.input) === null,
    `#4206 off-ramp interactivePalettes[0].anchorStep: 610 moves to 600 and loads (${JSON.stringify((im.input as { interactivePalettes: unknown }).interactivePalettes)})`);
}

console.log('\n4b. #5484: a setting that is gone, or a name that is another one now, is to be looked at');
{
  // Typed: which of the shapes above loses or renames something. Mutation: `looksDifferent` false for one of them → its row.
  const CASES: readonly (readonly [string, object, boolean])[] = [
    ['an empty link list', { typography: { links: [] } }, false], ['an icon renamed', { icons: { map: { home: 'eye' } } }, false], ['a viewport of 0', { typography: { responsive: { minViewport: 0 } } }, false],
    ['an anchor for no button set', { modeAnchors: { dark: { secondary: 500 } } }, true],
    ['a custom mode renamed', { modes: ['light', 'hc-light'], customModes: [{ name: 'brand-b-light', base: 'light', brand: 'brand-b' }, { name: 'brand-b-hc-light', base: 'light' }] }, true],
  ];
  for (const [what, change, look] of CASES) { const m = migrateStoredInput(plant(change as never)); ok(m.notes.length > 0 && !!m.look === look, `#5484 ${what}: ${look ? 'a Warning' : 'Info'} (${JSON.stringify([m.look, m.notes])})`); }
}

console.log('\n5. #4206: every legacy shape at once, and the card');
{
  const b = plant({ typography: { ...(aurora as { typography?: object }).typography, links: [] }, modeAnchors: { dark: { secondary: 500, primary: 520 } } });
  const m = migrateStoredInput(b);
  ok(refusal(m.input) === null && restores(m.input) && m.notes.length === 3, `#4206 all: the three fixes together load, with three notes (${JSON.stringify(m.notes)})`);
  const line = migratedLine(m.notes);
  ok(line.startsWith('This file’s brand was updated for this version') && m.notes.every((n) => line.includes(n)) && /Update file/.test(line),
    `#4206 all: the card carries every note and names Update file ("${line}")`);
}

console.log('\n6. #5068: typography.links without bare body or caption (written by the Studio before #5069)');
{
  const typo = (aurora as { typography?: Record<string, unknown> }).typography ?? {};
  const withLinks = (links: unknown): Record<string, unknown> => plant({ typography: { ...structuredClone(typo), links } });
  const linksOf = (b: unknown): unknown => (b as { typography?: { links?: unknown } }).typography?.links;
  const LINKS = 'Body and caption link styles now cover every size, because inline links use them.';
  const cases: [string, unknown[], unknown[]][] = [
    ['[title]', ['title'], ['body', 'caption', 'title']],
    ['[body.lg, caption]', ['body.lg', 'caption'], ['body', 'caption']],
    ['[caption]', ['caption'], ['body', 'caption']],
    ['[title.xs, caption.md, code]', ['title.xs', 'caption.md', 'code'], ['body', 'caption', 'title.xs', 'code']],
  ];
  for (const [name, stored, want] of cases) {
    const b = withLinks(stored);
    const before = JSON.stringify(b);
    ok(/Body and caption link styles always cover every size/.test(refusal(b) ?? '') && !restores(b),
      `#5068 ${name} premise: the engine refuses it as #4040 made it, and so does the restore (${refusal(b)})`);
    const m = migrateStoredInput(b);
    ok(JSON.stringify(linksOf(m.input)) === JSON.stringify(want), `#5068 ${name}: links become ${JSON.stringify(want)} (${JSON.stringify(linksOf(m.input))})`);
    ok(refusal(m.input) === null && restores(m.input), `#5068 ${name}: the migrated brand loads (${refusal(m.input)})`);
    ok(JSON.stringify(m.notes) === JSON.stringify([LINKS]), `#5068 ${name}: one note, the links note (${JSON.stringify(m.notes)})`);
    const { typography: tb, ...restB } = b as { typography: Record<string, unknown> };
    const { typography: tm, ...restM } = m.input as { typography: Record<string, unknown> };
    const { links: _lb, ...otherB } = tb; const { links: _lm, ...otherM } = tm;
    ok(JSON.stringify(restB) === JSON.stringify(restM) && JSON.stringify(otherB) === JSON.stringify(otherM),
      `#5068 ${name}: everything but typography.links is kept as stored`);
    ok(JSON.stringify(b) === before, `#5068 ${name}: the stored blob itself is not changed`);
    // The notice shows once: the migrated brand, stored back and read again, is current, so it comes through untouched.
    const again = migrateStoredInput(m.input);
    ok(again.input === m.input && again.notes.length === 0, `#5068 ${name}: migrating again changes nothing and adds no note (${JSON.stringify(again.notes)})`);
  }
  // #6158 A4: both bare names and a sized one, which the engine refuses as listed twice. A list that only looks migrated is
  // migrated too, so the saved brand opens. BY-NAME MUTATION: `&& !t.links.some(sizedReq)` dropped.
  const twice = migrateStoredInput(withLinks(['body', 'caption', 'body.md']));
  ok(JSON.stringify(linksOf(twice.input)) === '["body","caption"]' && restores(twice.input),
    `#6158 links with body, caption and body.md lose the sized one, and the brand opens (${JSON.stringify(linksOf(twice.input))})`);
  // An unset brand: no typography.links at all.
  const unset = plant({});
  ok(linksOf(unset) === undefined, '#5068 unset premise: the aurora example sets no typography.links');
  const u = migrateStoredInput(unset);
  ok(u.input === unset && u.notes.length === 0 && linksOf(u.input) === undefined, `#5068 unset: a brand with no links list is returned as given, with no note (${JSON.stringify(u.notes)})`);
  // Compliant brands, the default pair and a sized title among them, stored as bytes and read back: the same object, no
  // note, and the same bytes.
  for (const links of [['body', 'caption'], ['caption', 'body'], ['body', 'caption', 'title.xs'], ['title', 'body', 'caption', 'label']]) {
    const b = withLinks(links);
    const bytes = JSON.stringify(b);
    ok(refusal(b) === null, `#5068 compliant ${JSON.stringify(links)} premise: the engine accepts it (${refusal(b)})`);
    const m = migrateStoredInput(b);
    ok(m.input === b, `#5068 compliant ${JSON.stringify(links)}: returned as given`);
    ok(m.notes.length === 0, `#5068 compliant ${JSON.stringify(links)}: no note (${JSON.stringify(m.notes)})`);
    ok(JSON.stringify(m.input) === bytes, `#5068 compliant ${JSON.stringify(links)}: byte-identical, so storage has nothing to rewrite`);
  }
  // #4206's empty list still takes #4206's path, with #4206's note alone.
  const e = migrateStoredInput(withLinks([]));
  ok(linksOf(e.input) === undefined && e.notes.length === 1 && /default text types/.test(e.notes[0]), `#5068 []: the empty list is #4206's, dropped with its own note only (${JSON.stringify(e.notes)})`);
  // The cards carry the note: the file's names Update file, the web's names no save step.
  const m = migrateStoredInput(withLinks(['title']));
  ok(migratedLine(m.notes) === `This file’s brand was updated for this version Details lists what changed. Update file saves the change to the file. | ${LINKS}`,
    `#5068 the file's card carries the links note ("${migratedLine(m.notes)}")`);
  ok(migratedWebLine(m.notes) === `Your saved brand was updated for this version Details lists what changed. | ${LINKS}`,
    `#5068 the web's card carries the links note and no save step ("${migratedWebLine(m.notes)}")`);
}

console.log('\n7. #5642: a stored brand that spells one font two ways, by case or spacing');
{
  // The engine takes these as one font, so nothing is migrated: returned as given, no note, and the restore accepts it.
  // The families are planted whole, so the clash is the one named here. Mutation: `oneSpellingPerFont` (`theme-type.ts`)
  // returning its input → every `… loads as stored`.
  const typo = (aurora as { typography?: Record<string, unknown> }).typography ?? {};
  const { families: _f, faces: _p, ...rest } = typo;
  const stored: [string, Record<string, unknown>][] = [
    ['display DM Sans, body dm sans', plant({ typography: { ...rest, families: { display: 'DM Sans', body: 'dm sans' } } })],
    ['display DM  Sans (two spaces), body DM Sans', plant({ typography: { ...rest, families: { display: 'DM  Sans', body: 'DM Sans' } } })],
    ['dark in dm sans', plant({ typography: { ...rest, families: { display: 'DM Sans' } }, modeLevers: { dark: { families: { display: 'dm sans' } } } })],
    ['body inter, the other families left out', plant({ typography: { ...rest, families: { body: 'inter' } } })],
  ];
  for (const [name, b] of stored) {
    const m = migrateStoredInput(b);
    ok(refusal(b) === null && restores(b) && m.input === b && m.notes.length === 0, `#5642 ${name}: loads as stored, with no note (${refusal(b)}; ${JSON.stringify(m.notes)})`);
  }
  // Not migrated: the engine can't tell whether `DM-Sans` is another font, so it stays refused, both named.
  const two = plant({ typography: { ...rest, families: { display: 'DM Sans', body: 'DM-Sans' } } });
  const said = refusal(migrateStoredInput(two).input) ?? '';
  ok(said.includes("'DM Sans'") && said.includes("'DM-Sans'") && !restores(two), `#5642 DM Sans and DM-Sans: a stored brand stays refused, both named (${said})`);
}

console.log('\n7b. #1756: a saved brand that still holds its own stored motion numbers');
{
  const stored = plant({ motionPersonality: { tempo: 'relaxed', brandOnly: { coast: { kind: 'gesture', coastTauMs: 325 }, swipe: { kind: 'spring', damping: 0.7, stiffness: 300 } } } });
  const was = JSON.stringify(stored), m = migrateStoredInput(stored), mp = (m.input as { motionPersonality?: unknown }).motionPersonality;
  ok(JSON.stringify(mp) === '{"tempo":"relaxed"}' && m.held === true && m.look === true && JSON.stringify(stored) === was
    && JSON.stringify(m.notes) === JSON.stringify(["Stored motion values are gone: 'coast', 'swipe'. A brand holds no spring, distance or gesture numbers of its own, and no motion changes."]),
    `#1756 a stored group is dropped with one line naming what went, held from saving until an edit, the stored blob unchanged (${JSON.stringify(mp)}, ${String(m.held)}, ${JSON.stringify(m.notes)})`);
  // #7066: a distance that moves is a number the person typed, so nothing is saved over it on open; an exact one is not.
  const toast = (distance: unknown) => migrateStoredInput(plant({ motionPersonality: { patterns: { 'toast/enter': { 'toast.transform': { distance } } } } }));
  const moved = toast(25), exact = toast(24);
  ok(moved.held === true && moved.look === true && exact.held === undefined && exact.look === undefined,
    `#7066 a moved distance is held and asks for a look, an exact one is neither (${JSON.stringify([moved.held, moved.look, exact.held, exact.look])})`);
  // #6777: a size that moved is held too, so the typed one isn't saved over on open.
  const sized = migrateStoredInput(plant({ motionPersonality: { patterns: { 'dialog/enter': { 'panel.transform': { scale: 0.92 } } } } }));
  ok(sized.held === true && sized.look === true && sized.notes.length === 1, `#6777 a moved start size is held and asks for a look (${JSON.stringify([sized.held, sized.look, sized.notes.length])})`);
  const empty = migrateStoredInput(plant({ motionPersonality: { brandOnly: {} } }));
  ok(!('motionPersonality' in (empty.input as object)) && empty.held === undefined && empty.notes.length === 0,
    `#1756 an empty group goes with nothing said, and nothing is held (${String(empty.held)}, ${empty.notes.length} notes)`);
}

console.log('\n8. #5729: an icon name #5131 removed');
{
  const PAIRS: Record<string, string> = {
    'close-filled': 'clear', 'info-circle': 'status-info', 'info-circle-filled': 'status-info-solid', 'check-circle': 'status-success',
    'check-circle-filled': 'status-success-solid', 'warning-triangle': 'status-warning', 'warning-triangle-filled': 'status-warning-solid',
    'error-circle': 'status-danger', 'error-circle-filled': 'status-danger-solid', eye: 'show', 'eye-off': 'hide',
    'more-horizontal-filled': 'more-horizontal', 'more-vertical-filled': 'more-vertical', 'external-link-filled': 'external-link',
    'play-circle': 'play', 'pause-circle': 'pause', 'FPO-default-icon': 'placeholder', 'minus-filled': 'minus', 'plus-filled': 'plus',
    'plus-circle': 'plus', 'plus-circle-filled': 'plus', 'eye-filled': 'show', 'eye-off-filled': 'hide',
  };
  const A = { path: 'M4 4h16v16H4z' }, B = { path: 'M6 6h12v12H6z' };
  const iconsOf = (b: unknown): string => JSON.stringify((b as { icons?: unknown } | null)?.icons);
  ok(Object.keys(PAIRS).length === 23, '#5729 premise: 23 names typed');
  for (const [from, to] of Object.entries(PAIRS)) {
    const cases: [string, unknown, unknown][] = [
      ['map key', { map: { [from]: 'mine' }, glyphs: { mine: A } }, { map: { [to]: 'mine' }, glyphs: { mine: A } }],
      ['map value', { map: { home: from } }, { map: { home: to } }],
      ['glyphs key', { glyphs: { [from]: A } }, { glyphs: { [to]: A } }],
    ];
    for (const [where, stored, want] of cases) {
      const b = plant({ icons: stored });
      const before = JSON.stringify(b);
      const m = migrateStoredInput(b);
      const again = migrateStoredInput(m.input);
      ok(refusal(b) !== null && !restores(b) && iconsOf(m.input) === JSON.stringify(want) && refusal(m.input) === null && restores(m.input)
        && JSON.stringify(m.notes) === JSON.stringify([`Icons use their new names: '${from}' is now '${to}'.`]) && m.held === true
        && JSON.stringify(b) === before && again.input === m.input && again.notes.length === 0,
        `#5729 ${from} as a ${where}: refused as stored, loads as ${to} with one note, the stored blob unchanged, and once only (${iconsOf(m.input)}, ${JSON.stringify(m.notes)}, ${refusal(m.input)})`);
    }
  }
  const c = migrateStoredInput(plant({ icons: { map: { eye: 'a', show: 'b' }, glyphs: { a: A, b: B } } }));
  ok(iconsOf(c.input) === JSON.stringify({ map: { show: 'b' }, glyphs: { a: A, b: B } }) && refusal(c.input) === null
    && JSON.stringify(c.notes) === JSON.stringify(["Icons use their new names: 'eye' is now 'show'.", "'show' keeps its own setting, so the one saved for 'eye' is gone."]),
    `#5729 conflict: the setting for the new name stands, and the note names the one left out (${iconsOf(c.input)}, ${JSON.stringify(c.notes)})`);
  const two = migrateStoredInput(plant({ icons: { map: { 'eye-filled': 'b', eye: 'a' }, glyphs: { a: A, b: B } } }));
  ok(two.notes[1] === "'show' takes the setting saved for 'eye', so the one saved for 'eye-filled' is gone.", `#5729 conflict between two old names: the note names both (${JSON.stringify(two.notes)})`);
  const mixed = migrateStoredInput(plant({ icons: { map: { home: 'eye' } }, actionAnchorStep: 333 }));
  ok(refusal(mixed.input) === null && mixed.notes.length === 2 && /from 333 to 350/.test(mixed.notes[1] ?? ''), `#5729 beside an off-ramp anchor both are fixed (${JSON.stringify(mixed.notes)}, ${refusal(mixed.input)})`);
  // Reset reads the file's brand again, and it is migrated the same way.
  // Mutation: `savedFrom` (`reset-brand.ts`) not migrating → null, and `#5729 Reset` fails by name.
  const reset = savedFrom(plant({ icons: { map: { home: 'eye' } } }));
  ok(iconsOf(reset) === JSON.stringify({ map: { home: 'show' } }), `#5729 Reset: the saved brand it returns to is migrated (${iconsOf(reset)})`);
  ok(migrateStoredInput(plant({ typography: { links: ['title'] } })).held === undefined, '#5729 a brand migrated for another reason is not marked as an icon move');
  ok(migratedWebLine(['N.'], false) === 'Your saved brand was updated for this version Details lists what changed. Your next edit saves the change in this browser. | N.',
    `#5729 the web's line says what saves a brand that was not written back ("${migratedWebLine(['N.'], false)}")`);
}

console.log('\n9. #4538: a minimum viewport of 0 or below (Studio saved a 0 until the engine refused it)');
{
  const typo = (aurora as { typography?: Record<string, unknown> }).typography ?? {};
  const withVp = (responsive: unknown): Record<string, unknown> => plant({ typography: { ...structuredClone(typo), responsive } });
  const vpOf = (b: unknown): Record<string, unknown> => (b as { typography: { responsive: Record<string, unknown> } }).typography.responsive;
  /** Every shipped `clamp()` as px at `vw`, read off the emitted tree. */
  const sizesAt = (b: unknown, vw: number): number[] =>
    [...JSON.stringify(buildTree(brandTheme(structuredClone(b) as BrandInput))).matchAll(/clamp\(([\d.]+)rem, (-?[\d.]+)rem \+ (-?[\d.]+)vw, ([\d.]+)rem\)/g)]
      .map(([, lo, rem, slope, hi]) => Math.min(Number(hi) * 16, Math.max(Number(lo) * 16, Number(rem) * 16 + (Number(slope) * vw) / 100)));
  const cases: [string, Record<string, unknown>, number, string][] = [
    ['0', { fluid: true, minViewport: 0 }, 1, 'The minimum viewport moved from 0px to 1px, because it must be above 0px.'],
    ['0 with fluid type off', { fluid: false, minViewport: 0 }, 1, 'The minimum viewport moved from 0px to 1px, because it must be above 0px.'],
    ['-100', { minViewport: -100, maxViewport: 800 }, 1, 'The minimum viewport moved from -100px to 1px, because it must be above 0px.'],
    ['0 under a maximum of 1', { minViewport: 0, maxViewport: 1 }, 0.5, 'The minimum viewport moved from 0px to 0.5px, because it must be above 0px.'],
  ];
  for (const [name, stored, want, note] of cases) {
    const b = withVp(stored), before = JSON.stringify(b);
    ok(/must be above 0px/.test(refusal(b) ?? '') && !restores(b), `#4538 ${name} premise: the engine refuses it, and so does the restore (${refusal(b)})`);
    const m = migrateStoredInput(b);
    ok(JSON.stringify(vpOf(m.input)) === JSON.stringify({ ...stored, minViewport: want }), `#4538 ${name}: becomes ${want}, and the rest is kept (${JSON.stringify(vpOf(m.input))})`);
    ok(refusal(m.input) === null && restores(m.input), `#4538 ${name}: the migrated brand loads (${refusal(m.input)})`);
    ok(JSON.stringify(m.notes) === JSON.stringify([note]), `#4538 ${name}: one note (${JSON.stringify(m.notes)})`);
    ok(JSON.stringify(b) === before, `#4538 ${name}: the stored blob itself is not changed`);
    const again = migrateStoredInput(m.input);
    ok(again.input === m.input && again.notes.length === 0, `#4538 ${name}: migrating again changes nothing and adds no note`);
  }
  // Type looks the same, on the Prism3 example, which has a 36px to 48px heading. 39.5px is the review's reading on
  // `main` (#5757), of that heading on a 375px phone with the 0 still in place: 36 + 12 × 375 / 1280 = 39.52. Raised to 1
  // it must be within a tenth of that; the 375 default would draw it at 36.
  const p3 = structuredClone((exampleBrands as Record<string, BrandInput>).prism3) as unknown as { typography?: Record<string, unknown> };
  p3.typography = { ...(p3.typography ?? {}), responsive: { minViewport: 0 } };
  const heads = sizesAt(migrateStoredInput(p3).input, 375);
  ok(heads.some((px) => Math.abs(px - 39.5) < 0.1), `#4538 0: a 48px heading still draws at 39.5px on a 375px phone (${[...new Set(heads.map((p) => p.toFixed(1)))].join(', ')})`);
  // Left alone: a brand already in range, and a maximum no minimum fits under.
  for (const [name, r] of [['0.5', { minViewport: 0.5 }], ['unset', { fluid: true }]] as const) {
    const b = withVp(r), m = migrateStoredInput(b);
    ok(refusal(b) === null && m.input === b && m.notes.length === 0, `#4538 ${name}: returned as given, with no note (${JSON.stringify(m.notes)})`);
  }
  const none = withVp({ minViewport: -5, maxViewport: 0 }), n = migrateStoredInput(none);
  ok(n.input === none && n.notes.length === 0 && refusal(none) !== null, `#4538 a maximum of 0: left as stored, and still refused (${refusal(none)})`);
}

console.log('\n#4472, Q-HC2 A: a custom mode saved on a name generated high contrast takes since #5779');
// Mutations: the rename dropped from `migrateStoredInput` → `#4472 clash: …`; a field dropped from `BY_MODE`
// (`packages/engine/mode-clash.ts`) → `#4472 clash fields: …`.
{
  const N = 'brand-b-hc-light', shipped = (exampleBrands as Record<string, BrandInput>).prism3;
  const b = { ...structuredClone(shipped), customModes: [...shipped.customModes!, { name: N, base: 'light' }], modeAnchors: { [N]: { primary: 333 } } } as BrandInput;
  const m = migrateStoredInput(b), again = migrateStoredInput(m.input);
  ok(/already has a custom mode named/.test(refusal(b) ?? '') && !restores(b) && refusal(m.input) === null && restores(m.input) && again.input === m.input,
    `#4472 clash: refused as stored, the brand loads once migrated, and is migrated once only (${refusal(m.input)})`);
  ok(JSON.stringify(m.notes) === JSON.stringify(["The custom mode 'brand-b-hc-light' is now named 'brand-b-hc-light-2', because 'brand-b-hc-light' is the name of brand-b's generated high contrast mode.",
    "The brand-b-hc-light-2 anchor for 'primary' moved from 333 to 350, the nearest step on its ramp."]),
    `#4472 clash: the note says what was renamed, from what to what, and a later note uses the new name (${JSON.stringify(m.notes)})`);
  ok(savedFrom(b)?.customModes?.at(-1)?.name === `${N}-2`, '#4472 clash: Reset returns to the renamed brand');
  // Every field Studio's own rename moves (`MODE_REFS`, the table a rename by hand runs) moves here too.
  const planted = structuredClone(shipped) as BrandInput & Record<string, any>;
  planted.customModes = [...planted.customModes!, { name: N, base: 'light' }];
  const fields = MODE_REFS.map((r) => r.field.split('.')[0]!);
  for (const f of fields) planted[f] = { ...planted[f], [N]: { planted: f } };
  const want = structuredClone(planted);
  renameMode(want, N, `${N}-2`);
  want.customModes!.at(-1)!.name = `${N}-2`;
  const sorted = (x: unknown): string => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([p], [q]) => (p < q ? -1 : 1))) : v));
  ok(fields.length >= 6 && sorted(renameClashingModes(planted).input) === sorted(want), `#4472 clash fields: each setting a rename by hand moves follows (${fields.join(', ')})`);
}

console.log('\n#4538 with #4472: a saved brand that needs its custom mode renamed and its minimum viewport raised');
// Mutations: `raiseMinViewport` or `renameClashingModes` dropped from `migrateStoredInput` → `#4538+#4472 both: …`.
{
  const N = 'brand-b-hc-light', shipped = (exampleBrands as Record<string, BrandInput>).prism3;
  const b = { ...structuredClone(shipped), customModes: [...shipped.customModes!, { name: N, base: 'light' }],
    typography: { ...structuredClone(shipped.typography ?? {}), responsive: { minViewport: 0 } } } as BrandInput;
  const before = JSON.stringify(b);
  const is = (x: BrandInput | null | undefined): boolean => x?.customModes?.at(-1)?.name === `${N}-2` && x.typography?.responsive?.minViewport === 1;
  const m = migrateStoredInput(b), again = migrateStoredInput(m.input);
  ok(is(m.input as BrandInput) && refusal(m.input) === null && restores(m.input) && !restores(b), `#4538+#4472 both: one load renames the mode and raises the viewport, and the brand opens (${refusal(m.input)})`);
  ok(JSON.stringify(m.notes) === JSON.stringify([`The custom mode '${N}' is now named '${N}-2', because '${N}' is the name of brand-b's generated high contrast mode.`,
    'The minimum viewport moved from 0px to 1px, because it must be above 0px.']), `#4538+#4472 both notes: one for each change (${JSON.stringify(m.notes)})`);
  ok(again.input === m.input && again.notes.length === 0 && JSON.stringify(b) === before, '#4538+#4472 again: a second open changes nothing and says nothing, and the stored blob itself is not changed');
  ok(is(savedFrom(b)), '#4538+#4472 Reset: returns to the brand with both changes');
}

console.log('\n#6028: a brand saved with a wash text can not be read on opens at the step the engine names');
// Mutation: the wash block dropped from `repairStoredBrand` → every `#6028 wash` line fails. A step typed here, not read from
// the refusal, so a pattern that stops matching the engine's sentence fails too.
{
  const D = { id: 'wash', primary: { l: 0.52, c: 0.19, h: 262 }, neutral: { hue: 262, chroma: 0.008 } } as BrandInput;
  const faint = 'because text was too faint on it.';
  for (const [stored, want, notes] of [
    [{ pressed: 40 }, { pressed: 30 }, [`The pressed wash moved from 40% to 30%, ${faint}`]],
    [{ hover: 30, pressed: 40 }, { hover: 20, pressed: 30 }, [`The pressed wash moved from 40% to 30%, ${faint}`, `The hover wash moved from 30% to 20%, ${faint}`]],
    [{ hover: 30 }, { hover: 20 }, [`The hover wash moved from 30% to 20%, ${faint}`]],
  ] as const) {
    const b = { ...structuredClone(D), outlineWash: stored } as BrandInput, before = JSON.stringify(b);
    const m = migrateStoredInput(b), again = migrateStoredInput(m.input);
    ok(JSON.stringify((m.input as BrandInput).outlineWash) === JSON.stringify(want) && JSON.stringify(m.notes) === JSON.stringify(notes) && restores(m.input) && engineRefusal(m.input as BrandInput) === null,
      `#6028 wash ${JSON.stringify(stored)}: opens at ${JSON.stringify(want)}, and says so (${JSON.stringify((m.input as BrandInput).outlineWash)}, ${JSON.stringify(m.notes)})`);
    ok(again.input === m.input && again.notes.length === 0 && JSON.stringify(b) === before && JSON.stringify(savedFrom(b)?.outlineWash) === JSON.stringify(want), `#6028 wash ${JSON.stringify(stored)}: once only, the stored blob unchanged, and Reset returns to the moved step`);
  }
  for (const keep of [{ outlineWash: { pressed: 40 }, outlineInteraction: 'solid-tint' }, { outlineWash: { pressed: 40 }, modes: ['light'] }, { outlineWash: { pressed: 30 } }]) {
    const b = { ...structuredClone(D), ...keep } as BrandInput;
    ok(migrateStoredInput(b).input === b, `#6028 wash kept: ${JSON.stringify(keep)} is read as it was saved`);
  }
}

console.log('\nQ6102.1: a brand saved with a name that gives two tokens one CSS name opens with it changed, and says so');
// Mutation: `renameClashingNames` not called from `repairStoredBrand` → each `Q6102.1 …: opens, and says so` line fails.
{
  const D = { id: 'names', primary: { l: 0.52, c: 0.19, h: 262 }, neutral: { hue: 262, chroma: 0.008 }, brandColors: [{ name: 'teal', oklch: { l: 0.6, c: 0.1, h: 190 } }] } as BrandInput;
  const why = 'because two tokens had the same name in the stylesheet. Update any code that uses the old name.';
  const teal = D.brandColors![0]!;
  for (const [id, extra, notes] of [
    ['a button set', { interactivePalettes: [{ palette: 'teal', name: 'primary-subtle' }] }, [`The button set 'primary-subtle' is now named 'primary-subtle-2', ${why}`]],
    ['a curve', { motionPersonality: { curves: { 'role-exit': [0.4, 0, 1, 1] } } }, [`The curve 'role-exit' is now named 'role-exit-2', ${why}`]],
    ['two at once', { brandColors: [teal, { ...teal, name: 'teal-' }], motionPersonality: { curves: { 'role-exit': [0.4, 0, 1, 1] } } }, [`The color 'teal-' is now named 'teal-2', ${why}`, `The curve 'role-exit' is now named 'role-exit-2', ${why}`]],
  ] as const) {
    const b = { ...structuredClone(D), ...extra } as unknown as BrandInput, before = JSON.stringify(b);
    const m = migrateStoredInput(b), again = migrateStoredInput(m.input);
    ok(engineRefusal(b) !== null && engineRefusal(m.input as BrandInput) === null && JSON.stringify(m.notes) === JSON.stringify(notes), `Q6102.1 ${id}: opens, and says so (${engineRefusal(m.input as BrandInput)}, ${JSON.stringify(m.notes)})`);
    ok(again.input === m.input && again.notes.length === 0 && JSON.stringify(b) === before, `Q6102.1 ${id}: once only, and the stored blob unchanged`);
  }
  const fine = { ...structuredClone(D), interactivePalettes: [{ palette: 'teal', name: 'primary-quiet' }], motionPersonality: { curves: { 'role-play': [0.4, 0, 0.2, 1] } } } as unknown as BrandInput;
  ok(migrateStoredInput(fine).input === fine, 'Q6102.1 kept: names that only look like a clash are read as they were saved');
}

console.log('\na saved brand with a value of the wrong type is left as stored, for the engine to refuse by name');
// EXPECTED: the same object back, no note, and a refusal naming the field, typed here. Mutation: the `try` around
// `repair` in `stored-brand.ts` dropped → `wrong type/modes list`, the one a step of the migration stops on.
{
  const shipped = (exampleBrands as Record<string, BrandInput>).prism3;
  const CASES: Array<[string, object, string]> = [
    ['name', { name: 2026 }, 'name: 2026'], ['customModes', { customModes: 7 }, 'customModes: 7'], ['customModes list', { customModes: [7, null] }, 'customModes[0]: 7'],
    ['mode brand', { customModes: [{ name: 'night', base: 'dark', brand: 7 }] }, 'customModes[0].brand: 7'], ['typography', { typography: 7 }, 'typography: 7'],
    ['icons', { icons: 7 }, 'icons: 7'], ['modes list', { modes: [null] }, 'modes[0]: null'], ['modeAnchors', { modeAnchors: { dark: 7 } }, 'modeAnchors.dark: 7'], ['primaryPins', { primaryPins: 7 }, 'primaryPins: 7'],
  ];
  for (const [label, edit, says] of CASES) {
    const b = { ...structuredClone(shipped), ...edit } as unknown as BrandInput;
    let m: ReturnType<typeof migrateStoredInput> | null = null, threw = '';
    try { m = migrateStoredInput(b); } catch (e) { threw = (e as Error).message; }
    const said = m ? refusal(m.input) ?? 'taken' : '';
    ok(m !== null && m.notes.length === 0 && JSON.stringify(m.input) === JSON.stringify(b) && said.startsWith(says) && savedFrom(b) === null,
      `wrong type/${label}: comes through as stored, and the engine names it (${threw ? `threw ${threw}` : said})`);
  }
  // A blank setting is one not set: the brand loads, with no note, and nothing in Studio reads a null. Mutation:
  // `withoutBlanks` dropped from `repairStoredBrand` → `blank/loads`; from `storedInput` → `blank/import`.
  const blank = { ...structuredClone(shipped), linkPalette: null, primaryPins: null, roleColors: { info: null }, neutral: { ...shipped.neutral, anchor: null },
    customModes: [...shipped.customModes!, { name: 'night', base: 'dark', brand: null }] } as unknown as BrandInput;
  const m = migrateStoredInput(blank);
  ok(m.notes.length === 0 && !JSON.stringify(m.input).includes('null') && refusal(m.input) === null && restores(m.input), `blank/loads: a saved brand with settings left blank opens, with no note (${refusal(m.input)})`);
  const noCode = { ...structuredClone(shipped), typography: { families: { code: null } }, linkPalette: null } as unknown as BrandInput;
  ok(JSON.stringify((migrateStoredInput(noCode).input as BrandInput).typography) === '{"families":{"code":null}}', 'blank/no code font: `families.code` keeps its null, which is a choice, while the blank beside it goes');
  const read = validateDesignMd("---\nid: blank\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 200, chroma: 0.01 }\nlinkPalette:\nprimaryPins: null\n---\n");
  ok('input' in read && !JSON.stringify(read.input).includes('null'), `blank/import: a design.md with settings left blank is taken (${JSON.stringify(read).slice(0, 160)})`);
}

// Mutation: the radio dot step dropped from `repairStoredBrand` → `#6677 saved …`; `currentRadioDot` from `parseDesignMd` → `#6677 import …`.
console.log('\n#6677: a radio dot of 80, no longer a choice, opens as 70');
{
  const m = migrateStoredInput(plant({ radioDot: 80 }));
  ok((m.input as BrandInput).radioDot === 70 && refusal(m.input) === null && restores(m.input)
    && JSON.stringify(m.notes) === JSON.stringify(['The radio dot size moved from 80% to 70%, because 80% is no longer a choice.']),
    `#6677 saved: a brand saved at 80% opens at 70%, and the strip says so (${JSON.stringify(m.notes)}, ${refusal(m.input)})`);
  const read = validateDesignMd('---\nid: dot\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 200, chroma: 0.01 }\nradioDot: 80\n---\n');
  ok('input' in read && read.input.radioDot === 70, `#6677 import: a design.md at 80% is taken, at 70% (${JSON.stringify(read).slice(0, 160)})`);
}

// #6777: an import's notes reach the caller, and say whether anything looks or moves differently. Mutations: `notes`
// dropped from `validateDesignMd`'s return → `#6777 import …: carries its note`; `look` always set → `#6777 import expand`.
console.log('\n#6777: what a design.md import changed travels with it');
{
  const md = (patterns: object): string => `---\nid: moved\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 200, chroma: 0.01 }\nmotionPersonality: ${JSON.stringify({ patterns })}\n---\n`;
  const CASES: readonly (readonly [string, object, RegExp, boolean])[] = [
    ['a start size', { 'dialog/enter': { 'panel.transform': { scale: 0.92 } } }, /0\.92 is now 0\.9/, true],
    ['expand', { 'dialog/exit': { 'scrim.opacity': { preset: 'preset.expand' } } }, /closing half of expand, which is timed the same/, false],
  ];
  for (const [what, patterns, said, look] of CASES) {
    const read = validateDesignMd(md(patterns));
    ok('input' in read && read.notes?.length === 1 && said.test(read.notes[0]), `#6777 import ${what}: carries its note (${JSON.stringify(read).slice(0, 200)})`);
    ok('input' in read && !!read.look === look, `#6777 import ${what}: ${look ? 'to look at' : 'nothing looks different'} (${'input' in read && read.look})`);
  }
}

// Mutation: the link step dropped from `repairStoredBrand` → `#4165 saved …`.
console.log('\n#4165: a color saved for a resting link under its old name');
{
  const m = migrateStoredInput(plant({ overrides: { light: { 'text.link.default': { palette: 'neutral', step: '900' } } } }));
  ok(JSON.stringify((m.input as BrandInput).overrides) === '{"light":{"text.link.rest":{"palette":"neutral","step":"900"}}}' && m.notes.length === 0 && refusal(m.input) === null && restores(m.input),
    `#4165 saved: opens under the new name, with nothing to say, since no color changed (${JSON.stringify((m.input as BrandInput).overrides)}, ${JSON.stringify(m.notes)})`);
}

console.log(`\n${executed - failed}/${executed} legacy-input assertions passed.`);
if (failed) process.exit(1);
