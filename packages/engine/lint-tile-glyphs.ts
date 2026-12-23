/**
 * Prism3 engine — THE QUEUE-TILE GATE (#5198 slice 3, part of #4992): every component def carries the glyph the plugin's
 * Updates drawer draws beside its name, and every glyph is the drawing the owner approved.
 *
 *   npx tsx packages/engine/lint-tile-glyphs.ts
 *
 * The owner's decision (2026-12-09): "Row tiles are hand-drawn monochrome glyphs, one per component, not live
 * thumbnails. Each def carries its glyph, and a gate fails when one is missing. The glyph drawings come to the owner
 * for approval." The drawings were approved on 2026-12-14 (`tile-glyphs.ts`' header has the file and the picks).
 *
 * ── WHAT IT ASSERTS, each failure prefixed by the name a mutation must produce ──────────────────────────────────
 *
 *   MISSING GLYPH   a registered def has no `tileGlyph`, or an empty one.
 *   WRONG GLYPH     a def's glyph is not the drawing `DRAWS` names for it (a def handed its neighbor's tile).
 *   UNREGISTERED    a registered def `DRAWS` does not name: a new def fails here until its drawing is chosen.
 *   STALE           `DRAWS` names a def the registry no longer has; or names a drawing `TILE_GLYPHS` lacks.
 *   UNUSED DRAWING  a drawing in `TILE_GLYPHS` that no def draws.
 *   UNAPPROVED      a drawing (or a row tile) whose digest is not the one recorded at approval: a path, an ink or the
 *                   layer order moved. A drawing changes only with the owner's approval, and the new digest is
 *                   recorded in the PR that carries it.
 *   ROW TILES       the drawer's rows that are no component (`ROW_TILES`) are not exactly Theme, Usage panels and
 *                   Style guides, and #5381's ten: Set up file, the color, number, string and boolean collections,
 *                   the Color, Effect, Grid and Animation style kinds, and a Clean up mode.
 *   INK             a layer's ink is not one of the seven the renderer draws, or the subject's `TILE_INKS` is not that
 *                   set.
 *   PATH            a path uses a command other than absolute M, L, H, V, A and Z, or a point off the 24-unit grid.
 *   CUT ALONE       a glyph that is all cuts: a mask over nothing draws nothing.
 *   SAME DRAWING    two drawings with one digest: two components the drawer cannot tell apart by their tile.
 *   SELF-CHECK      the digest or the path reader, run on fixtures typed below, does not give the answer typed with
 *                   them, so a reader that stopped reading cannot pass clean.
 *
 * ── INDEPENDENCE (docs/34) ──────────────────────────────────────────────────────────────────────────────────────
 *
 * THE DEFS ARE ENUMERATED THREE WAYS, none derived from the glyph table: the registry (`componentDefs`), the def files
 * git tracks under `components/` (each must give the registry at least one def), and `DRAWS`, a literal typed here
 * from the registry as it stood at approval. A def removed from the registry and from the table together still fails,
 * as STALE in `DRAWS`; a def added to the registry fails as UNREGISTERED. Counting would pass either.
 *
 * THE DRAWINGS ARE HELD TO DIGESTS OF THE APPROVED FILE, not of the table: `APPROVED` was computed from
 * `docs/superpowers/5198-glyphs/build.mjs` on branch `claude/5198-glyph-drawings` at 7ef32086a, with the owner's
 * picks, by a script that read that file and never `tile-glyphs.ts`. The digest is sha256 over the JSON of the layers
 * in that file's own ink codes (`CODES`, typed here: the table's words are its own), first 16 hex digits. So a port
 * error, or a later edit to one drawing, fails here by name.
 *
 * ── WHERE A DEF'S ID IS NOT ITS DRAWING'S NAME (decided, owner, 2026-12-14: Q5198.11 A, as built) ────────────────────
 *
 * The drawings were made one per def FILE (61); the registry holds 74 defs. Each of the 16 others draws its file's
 * drawing, recorded in `DRAWS` with the reason in `READINGS`, and decided by the owner (Q5198.11 A, 2026-12-14), so a later change is a one-line edit:
 *   · the same component under the registry's id: `tab-item` (drawn as Tab), `_accordion-indicator`,
 *     `_breadcrumb-separator`;
 *   · a tone sibling, which a monochrome tile cannot show: Button, Icon button and Flush icon button, Destructive and
 *     Neutral;
 *   · a part or variant in its host's file: `toggle-icon-button`, `segmented-control-segment`, `pagination-item`,
 *     `code-input-cell`, `_slider-thumb`, `menu-item`, `menu-group`.
 *
 * WHAT IT DOES NOT ASSERT. That the drawer draws these glyphs, or draws them right: the renderer is the studio's, and
 * `test:chrome` §5198-S3 measures it as rendered. That the tiles are distinct to the eye: two digests differ for any
 * edit, however small; the review page's pixel comparison is what measured closeness.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentDefs } from './components/index';
import { ROW_TILES, TILE_GLYPHS, TILE_INKS, type TileGlyph } from './tile-glyphs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..', '..');
const failures: string[] = [];
const fail = (tag: string, msg: string): void => { failures.push(`${tag}: ${msg}`); };

/** The seven inks and the drawing file's code for each, typed from `build.mjs`'s legend ("s stroke · f fill · g ghost
 *  stroke (context, 40%) · gd ghost dashed · gf ghost fill · k knock-out stroke · kf knock-out fill"). */
const CODES: Readonly<Record<string, string>> = { stroke: 's', fill: 'f', faint: 'g', 'faint-dashed': 'gd', 'faint-fill': 'gf', cut: 'k', 'cut-fill': 'kf' };

/** THE APPROVED DRAWINGS' DIGESTS (owner approval 2026-12-14 on #5198), by the name each was reviewed under. Computed
 *  from the approved file, never from `tile-glyphs.ts` (this file's header). */
const APPROVED: Readonly<Record<string, string>> = {
    'theme': '2329a412cf5be3cd',
    'button': '1b81cc72ee75282f',
    'icon-button': '123d5f3c5e3b9107',
    'flush-icon-button': '0fdc3061967826fd',
    'toggle-button': 'b86c51641aadd3d5',
    'button-group': '836705a28d5b55ae',
    'segmented-control': '281c55c9e16bfebd',
    'sign-in-button': '0f84217b9702b8b8',
    'wallet-button': '312037eaac6f0631',
    'checkbox-control': '503b2269e630ef55',
    'checkbox-row': '6f512f3d2b6dad9c',
    'checkbox-group': 'b5c5723172fe71ac',
    'radio-control': 'd31a7e75f179875e',
    'radio-row': 'a4f160030e022744',
    'radio-group': '999fa61e5a84bbff',
    'switch-control': 'c3caf8c30e621216',
    'switch-row': 'cabd509bc28d4ae2',
    'tag': 'a0dedc30d65aa78e',
    'tag-group': 'cbda45aac7d2d402',
    'text-field': '5764757d1088833d',
    'textarea': 'b58924bb63faed20',
    'password-field': '37b6c318f4bf3eb7',
    'search-field': 'b4acbc7b71b3ce23',
    'card-number-field': 'acbafb88f9c09185',
    'code-input': '7124874c47df1122',
    'select': '9a3525d0cb92d716',
    'slider': '33c2665667fd842a',
    'counter': 'd2e7be74e8fedf7d',
    'field-label': '08f9d3f74de31765',
    'field-message': '0bc92c774b7dbdda',
    'link': '48e51a98a92eb059',
    'breadcrumbs': '7068dd10d9931f4b',
    'breadcrumb-item': '7c7ae47348281291',
    'breadcrumb-separator': 'bdadfb49b08e0a7b',
    'nav-item': '4230adb5363d471f',
    'page-nav': '9e6c38f916148018',
    'tab': 'aa8f80b1cd845970',
    'tabs': 'beb9ea0728790e55',
    'pagination': 'fdf9d479cf97d551',
    'steps': '1ffbcc4f1e6de795',
    'step-item': 'bcc4f16734559be7',
    'menu': '4718c0bed2d19c09',
    'accordion': '115d5c49b95ee67d',
    'accordion-indicator': '382fe20af7f9b9e7',
    'badge': 'b0dd4c0921e3bf05',
    'banner': '8b5493b8ecdcbad4',
    'toast': '7f7c6552727e7297',
    'progress': 'a03c46bd593db56c',
    'spinner': '7ab866ffb68c97ab',
    'skeleton': '517e6b5a3f3723a2',
    'dialog': '55ef1bf60bcd9c1a',
    'popover': '97e02451171a902c',
    'tooltip': 'f240b4668ddf9677',
    'avatar': '94a0c3d29fa25eec',
    'image': '908c8d4743f7ce09',
    'icon': '9bdb206b5aff8705',
    'provider-logo': '3b866b31210bc32c',
    'veil': 'b77cd1b67700e995',
    'divider': '28d9eecb65e31f37',
    'list': '5b3fe8c4d414161a',
    'list-item': '9db0a95e5c2ced24',
    'focus-ring': '6a7f56a28a400e78',
    'usage-panels': '9bdd834de51b7ee7',
    'style-guides': 'a897266983132e5a',
    // #5381: the rows slice 3 left on stand-ins (Q5198.13), computed from `docs/superpowers/5381-glyphs/build-5381.mjs`
    // on `claude/5381-glyph-drawings` by that file's own digest, never from `tile-draw.ts`. Approved by the owner on
    // 2026-12-15 (comment 7758644134 on #5381); a drawing the owner changes comes back with its new digest.
    'setup': '00f4debe40f2ad63',
    'paint-style': 'cb78a2d202d8f8ab',
    'effect-style': '1cc96df1a8197b32',
    'grid-style': '57268890044a9536',
    'animation-style': '9a7d3eb570067bfa',
    // #5381 follow-up (owner answers 2026-12-15): the collections redrawn by value type (Q5381.1), string and boolean
    // drawn (Q5381.3 B), and a mode (Q5381.5), computed from `docs/superpowers/5381-glyphs-2/build-5381b.mjs` on
    // `claude/5381-collection-glyph-drawings` by that file's own digest; the four collections are its second pass (each
    // type's mark alone, owner 2026-12-16). Approved by the owner on 2026-12-16 (comment 7776149450 on #5452).
    'color-collection': 'b1d338ef94448240',
    'number-collection': '869c960bc0a16306',
    'string-collection': 'eb6848e5f427fcea',
    'boolean-collection': '909c2057bb1bc98d',
    'mode': '15f1b5652c469ca1',
};

/** The drawer's rows that are no component, typed from #5198's Queue: the Theme row and the two Docs rows; then #5381's,
 *  Set up file, the four collection kinds (color, number, string, boolean), the four style kinds a drawing covers (text
 *  styles keep the board's T), and a Clean up mode. */
const ROWS = ['theme', 'usage-panels', 'style-guides',
  'setup', 'color-collection', 'number-collection', 'string-collection', 'boolean-collection', 'paint-style', 'effect-style', 'grid-style', 'animation-style', 'mode'];

/** EVERY REGISTERED DEF AND THE DRAWING IT DRAWS, typed from the registry at approval (74 defs). A def whose id is its
 *  drawing's name draws its own; the rest are in `READINGS`. */
const SAME = [
  'icon', 'provider-logo', 'focus-ring', 'button', 'wallet-button', 'sign-in-button', 'icon-button', 'flush-icon-button',
  'toggle-button', 'field-label', 'field-message', 'text-field', 'textarea', 'checkbox-control', 'checkbox-row',
  'checkbox-group', 'radio-control', 'radio-row', 'radio-group', 'switch-control', 'switch-row', 'select', 'veil', 'image',
  'spinner', 'badge', 'avatar', 'tag', 'tag-group', 'tabs', 'divider', 'accordion', 'list-item', 'list', 'segmented-control',
  'link', 'button-group', 'dialog', 'password-field', 'toast', 'breadcrumb-item', 'breadcrumbs', 'counter', 'pagination',
  'progress', 'search-field', 'card-number-field', 'banner', 'slider', 'code-input', 'nav-item', 'page-nav', 'skeleton',
  'popover', 'step-item', 'steps', 'menu', 'tooltip',
] as const;
/** The 17 defs drawn with a drawing made under another name (this file's header), each with why. Decided (owner, 2026-12-14). */
const READINGS: Readonly<Record<string, readonly [drawing: string, why: string]>> = {
  'tab-item': ['tab', 'the same component: the drawing is named for the file, the def for the tab it is'],
  '_accordion-indicator': ['accordion-indicator', 'the same component, private by its underscore'],
  '_breadcrumb-separator': ['breadcrumb-separator', 'the same component, private by its underscore'],
  'button-destructive': ['button', 'a tone sibling: a monochrome tile cannot show the tone'],
  'button-neutral': ['button', 'a tone sibling: a monochrome tile cannot show the tone'],
  'icon-button-destructive': ['icon-button', 'a tone sibling: a monochrome tile cannot show the tone'],
  'icon-button-neutral': ['icon-button', 'a tone sibling: a monochrome tile cannot show the tone'],
  'flush-icon-button-destructive': ['flush-icon-button', 'a tone sibling: a monochrome tile cannot show the tone'],
  'flush-icon-button-neutral': ['flush-icon-button', 'a tone sibling: a monochrome tile cannot show the tone'],
  'toggle-icon-button': ['toggle-button', 'a variant in its file, with no drawing of its own'],
  'segmented-control-segment': ['segmented-control', 'a part in its host\'s file, with no drawing of its own'],
  'pagination-item': ['pagination', 'a part in its host\'s file, with no drawing of its own'],
  'code-input-cell': ['code-input', 'a part in its host\'s file; the drawing is one cell in full ink among faint ones'],
  '_slider-thumb': ['slider', 'a part in its host\'s file; the drawing is the thumb in full ink on a faint track'],
  'menu-item': ['menu', 'a part in its host\'s file; the drawing is one action in full ink in a faint menu'],
  'menu-group': ['menu', 'a part in its host\'s file, with no drawing of its own'],
  'scrim': ['veil', 'the owner\'s decision on the Scrim wireframe (#5436, comment 7777647450): a full-bleed fill like Veil\'s, so its drawing is reused'],
  'choice-tile': ['radio-row', 'one option beside its radio; the owner kept the borrowed drawing (#3102, question 7 A on #5905)'],
  'choice-tile-group': ['radio-group', 'a set of options under one choice; the owner kept the borrowed drawing (#3102, question 7 A on #5905)'],
  'title': ['field-label', 'one line of text over a host; the owner reuses the Field label drawing (#2456, Q-TR11 A)'],
};
const DRAWS: Readonly<Record<string, string>> = { ...Object.fromEntries(SAME.map((id) => [id, id])), ...Object.fromEntries(Object.entries(READINGS).map(([id, [d]]) => [id, d])) };

// ── the instruments ────────────────────────────────────────────────────────────────────────────────────────────────
/** A glyph's digest, in the drawing file's ink codes. An ink with no code digests as `?<ink>`, which matches nothing. */
const digest = (g: TileGlyph): string =>
  createHash('sha256').update(JSON.stringify(g.map(([ink, d]) => [CODES[ink] ?? `?${ink}`, d]))).digest('hex').slice(0, 16);

/** The problems in one path: a command outside absolute M L H V A Z, a malformed number, or a point off the grid. An
 *  arc's radii, rotation and flags are not points; its end point is. */
const pathProblems = (d: string): string[] => {
  const out: string[] = [];
  const re = /([A-Za-z])|(-?(?:\d+(?:\.\d*)?|\.\d+))|([\s,]+)|([\s\S])/g;
  const tokens: (string | number)[] = [];
  for (let m = re.exec(d); m; m = re.exec(d)) {
    if (m[1] !== undefined) tokens.push(m[1]);
    else if (m[2] !== undefined) tokens.push(Number(m[2]));
    else if (m[4] !== undefined) out.push(`unexpected '${m[4]}'`);
  }
  const ARITY: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, A: 7, Z: 0 };
  let cmd = '';
  let i = 0;
  if (typeof tokens[0] !== 'string' || tokens[0] !== 'M') out.push('does not open with M');
  while (i < tokens.length) {
    const t = tokens[i];
    if (typeof t === 'string') {
      if (!(t in ARITY)) { out.push(`command '${t}' (absolute M L H V A Z only)`); return out; }
      cmd = t;
      i += 1;
      if (cmd === 'Z') continue;
    } else if (cmd === 'Z' || !cmd) { out.push('a number with no command'); return out; }
    const args = tokens.slice(i, i + ARITY[cmd]);
    if (args.length < ARITY[cmd] || args.some((a) => typeof a !== 'number')) { out.push(`'${cmd}' wants ${ARITY[cmd]} numbers`); return out; }
    i += ARITY[cmd];
    const nums = args as number[];
    const pts = cmd === 'H' || cmd === 'V' ? nums : cmd === 'A' ? nums.slice(5) : nums;
    for (const v of pts) if (!Number.isFinite(v) || v < 0 || v > 24) out.push(`point ${v} off the 24-unit grid`);
  }
  return out;
};

const glyphProblems = (g: TileGlyph): string[] => {
  const out: string[] = [];
  if (!g.length) return ['no layers'];
  for (const [ink, d] of g) {
    if (!(ink in CODES)) out.push(`INK: '${ink}'`);
    for (const p of pathProblems(d)) out.push(`PATH: ${p} in '${d.slice(0, 32)}…'`);
  }
  if (g.every(([ink]) => ink === 'cut' || ink === 'cut-fill')) out.push('CUT ALONE: every layer is a cut, so the glyph draws nothing');
  return out;
};

// ── SELF-CHECK: the instruments on fixtures whose answers are typed here ─────────────────────────────────────────────
{
  // The digest of a known drawing, computed by hand once from the approved file (`button`), and its sensitivity.
  const button: TileGlyph = [['stroke', 'M5 8H19A2 2 0 0 1 21 10V14A2 2 0 0 1 19 16H5A2 2 0 0 1 3 14V10A2 2 0 0 1 5 8Z'], ['stroke', 'M9 12L15 12']];
  if (digest(button) !== APPROVED.button) fail('SELF-CHECK', `the digest of the approved Button, typed here, is ${digest(button)}, not the recorded ${APPROVED.button}: the digest no longer reads a drawing the way approval did`);
  if (digest([button[0]!, ['fill', button[1]![1]]]) === digest(button)) fail('SELF-CHECK', 'the digest does not see an ink change');
  if (digest([button[1]!, button[0]!]) === digest(button)) fail('SELF-CHECK', 'the digest does not see the layer order');
  const planted: [string, number][] = [['M3 3L21 21', 0], ['M3 3l2 2', 1], ['M3 3L25 3', 1], ['M3 3Q4 4 5 5', 1], ['L3 3', 1], ['M3 3A2 2 0 0 1 5 5Z', 0], ['M3 3H30', 1]];
  for (const [d, want] of planted) {
    const got = pathProblems(d).length > 0 ? 1 : 0;
    if (got !== want) fail('SELF-CHECK', `the path reader ${want ? 'passes' : 'refuses'} '${d}' (${pathProblems(d).join('; ') || 'clean'})`);
  }
  if (glyphProblems([['cut', 'M3 3L5 5']]).every((p) => !p.startsWith('CUT ALONE'))) fail('SELF-CHECK', 'a glyph of cuts alone passes');
}

// ── INK: the subject's ink list is the seven this gate knows ─────────────────────────────────────────────────────────
{
  const theirs = [...TILE_INKS].sort().join(' ');
  const ours = Object.keys(CODES).sort().join(' ');
  if (theirs !== ours) fail('INK', `TILE_INKS is [${theirs}], but the renderer's seven inks are [${ours}]`);
}

// ── the defs, three ways ─────────────────────────────────────────────────────────────────────────────────────────────
const registry = new Map(componentDefs.map((d) => [d.id, d]));
const tracked = execFileSync('git', ['ls-files', 'packages/engine/components'], { cwd: REPO, encoding: 'utf8' })
  .split('\n').filter((f) => /\.ts$/.test(f) && !f.endsWith('/index.ts'));
if (tracked.length < 50) fail('STALE', `git lists ${tracked.length} def files under packages/engine/components, too few to be the catalog: the scope was lost`);
for (const f of tracked) {
  const src = readFileSync(resolve(REPO, f), 'utf8');
  if (!/tileGlyph:/.test(src)) fail('MISSING GLYPH', `${f} names no tileGlyph: every def it gives the registry is undrawn`);
  // The file must give the registry a def: one registered id appears in it as a quoted string (a def made by a factory names its id as an argument, not as `id:`). A def file the registry
  // never reads is a def nothing draws or checks, so the comment's "at least one def" is held here, not assumed.
  if (![...registry.keys()].some((id) => src.includes(`'${id}'`))) fail('UNREGISTERED', `${f} is a tracked def file that gives the registry no def: register it, or remove it`);
}
for (const [id, def] of registry) {
  const want = DRAWS[id];
  if (want === undefined) { fail('UNREGISTERED', `${id} is a registered def that DRAWS does not name: choose its drawing (with the owner) and add it`); continue; }
  const g = def.tileGlyph;
  if (!g || !g.length) { fail('MISSING GLYPH', `${id} carries no tileGlyph`); continue; }
  const drawing = (TILE_GLYPHS as Record<string, TileGlyph>)[want];
  if (drawing && digest(g) !== digest(drawing)) fail('WRONG GLYPH', `${id} draws a glyph that is not "${want}" (${digest(g)}, want ${digest(drawing)})`);
}
for (const [id, want] of Object.entries(DRAWS)) {
  if (!registry.has(id)) fail('STALE', `DRAWS names ${id}, which no registered def has: a def removed with its glyph is removed here too, on purpose`);
  if (!(want in TILE_GLYPHS)) fail('STALE', `DRAWS gives ${id} the drawing "${want}", which TILE_GLYPHS lacks`);
}
const drawn = new Set(Object.values(DRAWS));
for (const name of Object.keys(TILE_GLYPHS)) if (!drawn.has(name)) fail('UNUSED DRAWING', `"${name}" is a drawing no def draws`);

// ── the drawings: well formed, approved, distinct ────────────────────────────────────────────────────────────────────
const rowNames = Object.keys(ROW_TILES).sort().join(' ');
if (rowNames !== [...ROWS].sort().join(' ')) fail('ROW TILES', `ROW_TILES holds [${rowNames}], want [${[...ROWS].sort().join(' ')}]`);
const all: [string, TileGlyph][] = [...Object.entries(TILE_GLYPHS as Record<string, TileGlyph>), ...Object.entries(ROW_TILES as Record<string, TileGlyph>)];
const seen = new Map<string, string>();
for (const [name, g] of all) {
  for (const p of glyphProblems(g)) fail(p.split(':')[0]!, `"${name}": ${p.slice(p.indexOf(':') + 2)}`);
  const dg = digest(g);
  if (APPROVED[name] === undefined) fail('UNAPPROVED', `"${name}" has no approved digest: a new drawing goes to the owner first`);
  else if (APPROVED[name] !== dg) fail('UNAPPROVED', `"${name}" is not the approved drawing (${dg}, approved ${APPROVED[name]}): a drawing changes only with the owner's approval`);
  const twin = seen.get(dg);
  if (twin) fail('SAME DRAWING', `"${name}" and "${twin}" are one drawing`);
  seen.set(dg, name);
}
for (const name of Object.keys(APPROVED)) if (!all.some(([n]) => n === name)) fail('STALE', `APPROVED records "${name}", which neither TILE_GLYPHS nor ROW_TILES holds`);

if (failures.length) {
  for (const f of failures) console.error(`  ✗ ${f}`);
  console.error(`\n✗ lint-tile-glyphs: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`✓ lint-tile-glyphs: clean — ${registry.size} defs in ${tracked.length} files, each drawing its tile; ${Object.keys(TILE_GLYPHS).length} component drawings and ${ROWS.length} row tiles, each the drawing its digest records (${Object.keys(READINGS).length} defs draw a drawing named for another, decided by the owner 2026-12-14)`);
