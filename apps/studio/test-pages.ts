/**
 * The shell's page data, checked (UI redesign S1.3, `docs/superpowers/ui-redesign/implementation-plan.md`
 * §3.7). Concept v6's `build-v6.mjs` checks 1–3, ported to Node against the product's `src/shell/pages.ts`.
 *
 *   npx tsx apps/studio/test-pages.ts
 *
 *   1. COVERAGE. Every manifest lever has exactly one home row; no row names a key the manifest lacks; a
 *      lever's tier (a section marked `advanced`, or not) follows the manifest's `advanced` flag, except
 *      on the pages that show every lever, `FIRST_CLASS` below (Layout from Q4; Surfaces & fills and
 *      Interactive from V10 and the v6 review's #2). A RETIRED lever (the manifest's `deprecated`, from #2053)
 *      is the exception the other way: it changes nothing, so it has NO home, and a row that places one fails
 *      (S7: the engine retired `radiusHairline`, and Shape dropped its switch). Which levers are retired is
 *      read from the manifest, never listed here, so the next retirement needs no edit to this file.
 *      A lever the owner has not yet given a Studio control is listed in `NOT_SURFACED` below, with its reason:
 *      it has no home either, and a row that places it fails, so the entry goes when the control lands.
 *   2. HOME VIEWS (V1, V12, IA-1). Every tab without sub-pages and every sub-page declares exactly one
 *      home view, from `VIEWS`; a tab with sub-pages declares none and has no sections of its own; no
 *      section declares one; and every view is some page's home (#5095 S2: Inspect, whose views were never a home, is gone).
 *   3. ROLES (V2, the v6 review's #3). Every color role the default theme emits belongs to exactly one
 *      Color sub-page's Roles families, by the longest prefix that matches it; no prefix is declared
 *      twice, and none matches nothing. Surfaces & fills and Interactive carry families; Palettes does not.
 *
 * The duplicate-key check `build-v6.mjs` ran with a second JSON parser is `typecheck`'s here: a key
 * written twice in one object literal is TS1117.
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is `DOMAINS`, `VIEWS` and `RAIL_AREAS` in
 * `src/shell/pages.ts`. The oracles are read from the ENGINE, never from the page data: the lever list
 * from the committed `packages/engine/schema/lever-manifest.json`, the color roles from the committed
 * `packages/engine/out/prism3.tokens.json`. The decisions are literals typed here: `FIRST_CLASS`,
 * `ROLES_PAGES`, `NO_ROLES`, and the tab and sub-page lists IA-1 names. A page's own data cannot widen
 * any of them.
 *
 * Mutations this fails by name (each run after a commit):
 *   · `radiusHairline` removed from the data → `manifest keys with no home: radiusHairline` (until S7, which
 *     retired it with the engine's #2053: since S7, `baseMd` removed from Shape → `manifest keys with no home:
 *     baseMd`, and the hairline switch's row put back → `a retired lever has no home — retired levers placed:
 *     radiusHairline → Shape › Base radius`);
 *   · a `home` given to the Motion section → `section declares a home view: Depth & motion › Motion`;
 *   · `veil` dropped from Surfaces & fills' roles → `color roles in no Color sub-page's Roles matrix: veil…`;
 *   · `field` put back on Interactive (S4c, owner decision Q29) → `every emitted field.* role (4) belongs to
 *     Surfaces & fills — on another page: field.border.hover → Interactive, …`;
 *   · `fieldStyle`'s row put back on Shape › Radius (#2905 Q578) → `manifest keys with more than one home: fieldStyle →
 *     Shape › Radius + Components › Field` and `#2905 Q578: fieldStyle's one home is Components › Field, not Shape …`;
 *   · `searchFieldStyle`'s row put back on Shape › Radius (#2952) → `manifest keys with more than one home: searchFieldStyle →
 *     Shape › Radius + Components › Search` and `#2952: searchFieldStyle's one home is Components › Search, not Shape …`;
 *   · `strictInteractiveContrast` put behind Show advanced →
 *     `strictInteractiveContrast: … placed advanced in Color › Contrast › … (every lever on this page is shown)`;
 *   · #4804: the Disabled section put back on Interactive (and dropped from Contrast) → `#4804: disabledStrategy's one
 *     home is Color › Contrast (homes: color/interactive)`; the floor's row put back on Surfaces & fills → `#4804: the
 *     contrast floor's row is drawn on Color › Contrast only (rows on: color/fills, color/contrast)`;
 *   · #4812: Shadow tint put back behind Show advanced → `shadow.tint: manifest advanced=true, placed advanced in
 *     Shape & depth › Shadow tint (every lever on this page is shown)`; the Depth tab put back → `the tabs are IA-1's`;
 *     the tab relabelled → `#4812: the merged tab is labelled "Shape & depth"`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOMAINS, MENU_PAGES, VIEWS, railAreas, type Domain, type PageData } from './src/shell/pages';
import { DOCS_ROW_COPY } from './src/state/docs-page';
import * as PAGES_MODULE from './src/shell/pages';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const manifest = JSON.parse(readFileSync(join(REPO, 'packages/engine/schema/lever-manifest.json'), 'utf8')) as { levers: { key: string; advanced?: boolean; deprecated?: string }[] };
const tokens = JSON.parse(readFileSync(join(REPO, 'packages/engine/out/prism3.tokens.json'), 'utf8'));

// ── the decisions, as literals ─────────────────────────────────────────────────────────────────────
/** IA-1's tabs and Color's sub-pages, in order. */
// #4571 Q-ME3 A: Motion split from Depth; #4812 (owner, 2026-12-02): Depth merged into Shape, one tab.
const IA_TABS = ['brand', 'color', 'type', 'shape', 'motion', 'layout', 'components'];
const IA_COLOR = ['palettes', 'fills', 'interactive', 'contrast'];   // #4804: Contrast, after Interactive (owner, 2026-12-02)
/** Levers the owner put on the first view of a page that otherwise follows the manifest, where the manifest still says
 *  advanced. Q-CT16 A (2026-12-24, #5484): the five weight numbers are on Type's first view. */
const FIRST_VIEW = ['typography.weightRoles'];
/** Pages where the manifest flag does not decide the tier: every lever is shown (Q4, V10, v6 review #2). */
// #5484: Palettes draws the status colors as tiles (Q-CT1 A), so nothing on it waits behind Show advanced either.
const FIRST_CLASS = ['layout', 'color/palettes', 'color/fills', 'color/interactive', 'color/contrast', 'shape'];   // #4812: Shape & depth shows every setting
/** #4812 (owner decisions, 2026-12-02): the merged tab, by the owner's label, and its sections in order. */
const SHAPE_DEPTH = { label: 'Shape & depth', sections: ['Density', 'Radius', 'Base radius', 'Elevation', 'Shadow tint'] };
/** Which Color sub-pages carry role families, and which must not (v6 review #3: palettes are primitives). No
 *  Roles toggle is drawn from them (owner decision Q31); they hold the one-page-per-role coverage below. */
const ROLES_PAGES = ['fills', 'interactive', 'contrast'];
const NO_ROLES = ['palettes'];

type Page = PageData & { key: string; name: string };
const pagesOf = (d: Domain): Page[] => ('subpages' in d
  ? d.subpages.map((sp) => ({ ...sp, key: `${d.id}/${sp.id}`, name: `${d.label} › ${sp.label}` }))
  : [{ ...d, key: d.id, name: d.label }]);
const DATA = DOMAINS as readonly Domain[];
const PAGES = DATA.flatMap(pagesOf);

ok(JSON.stringify(DATA.map((d) => d.id)) === JSON.stringify(IA_TABS), `the tabs are IA-1's, in order: ${IA_TABS.join(', ')} — read ${DATA.map((d) => d.id).join(', ')}`);
const color = DATA.find((d) => d.id === 'color');
const colorSubs = color && 'subpages' in color ? color.subpages.map((s) => s.id) : [];
ok(JSON.stringify(colorSubs) === JSON.stringify(IA_COLOR), `Color's sub-pages are IA-1's, in order: ${IA_COLOR.join(', ')} — read ${colorSubs.join(', ')}`);

// ── 1. coverage ────────────────────────────────────────────────────────────────────────────────────
console.log('\n1. Coverage (oracle: packages/engine/schema/lever-manifest.json)');
const allKeys = manifest.levers.map((l) => l.key);
ok(allKeys.length >= 40, `the manifest lists ${allKeys.length} levers (floor 40, so an empty read fails)`);
/** The levers the engine retired (#2053's `Lever.deprecated`), read from the manifest. They change nothing, so a
 *  page that drew one would draw a control with no effect. */
const retired = manifest.levers.filter((l) => !!l.deprecated).map((l) => l.key);
ok(retired.includes('radiusHairline'), `the manifest marks radiusHairline retired (#2053), so the retired-lever arm reads something (${retired.join(', ') || 'none'})`);
/** Live levers with no Studio control yet, each with why. A literal, so a new lever with no home still fails. */
const NOT_SURFACED: Record<string, string> = {
  exactBrandColor: 'its switch, on the Primary set\'s card, is the next PR (owner Q-P4.3 A)',
  componentSizes: 'the Sizes control is parked (#5556, owner Q7 C): the engine and plugin changes ship first',
};
const unsurfaced = Object.keys(NOT_SURFACED);
const manifestKeys = allKeys.filter((k) => !retired.includes(k) && !unsurfaced.includes(k));
const seen = new Map<string, string[]>();
const tierWrong: string[] = [];
for (const p of PAGES) {
  for (const s of p.sections) for (const row of s.rows) for (const k of row.keys ?? []) {
    if (!seen.has(k)) seen.set(k, []);
    seen.get(k)!.push(`${p.name} › ${s.title}`);
    const lev = manifest.levers.find((l) => l.key === k);
    if (!lev) continue;
    const wantAdv = FIRST_CLASS.includes(p.key) || FIRST_VIEW.includes(k) ? false : !!lev.advanced;
    // #3079: a row may carry its own tier inside a section that does not (Type's one Show advanced settings switch).
    const adv = !!(row.advanced ?? s.advanced);
    if (adv !== wantAdv) tierWrong.push(`${k}: manifest advanced=${!!lev.advanced}, placed ${adv ? 'advanced' : 'everyday'} in ${p.name} › ${s.title}${FIRST_CLASS.includes(p.key) ? ' (every lever on this page is shown)' : ''}`);
  }
}
const missing = manifestKeys.filter((k) => !seen.has(k));
const dup = [...seen].filter(([, where]) => where.length > 1);
const unknown = [...seen.keys()].filter((k) => !allKeys.includes(k));
const placedRetired = [...seen].filter(([k]) => retired.includes(k));
ok(placedRetired.length === 0, `a retired lever has no home${placedRetired.length ? ` — retired levers placed: ${placedRetired.map(([k, w]) => `${k} → ${w.join(' + ')}`).join('; ')}` : ` (${retired.join(', ')} unplaced)`}`);
const gone = unsurfaced.filter((k) => !allKeys.includes(k) || retired.includes(k));
ok(gone.length === 0, `every not-yet-surfaced entry is a live manifest lever${gone.length ? ` — not one: ${gone.join(', ')}` : ` (${unsurfaced.join(', ')})`}`);
const placedUnsurfaced = [...seen].filter(([k]) => unsurfaced.includes(k));
ok(placedUnsurfaced.length === 0, `a not-yet-surfaced lever has no home${placedUnsurfaced.length ? ` — placed, so remove it from NOT_SURFACED: ${placedUnsurfaced.map(([k, w]) => `${k} → ${w.join(' + ')}`).join('; ')}` : ''}`);
ok(missing.length === 0, `every manifest lever has a home${missing.length ? ` — manifest keys with no home: ${missing.join(', ')}` : ` (${manifestKeys.length} placed)`}`);
ok(dup.length === 0, `no manifest lever has two homes${dup.length ? ` — manifest keys with more than one home: ${dup.map(([k, w]) => `${k} → ${w.join(' + ')}`).join('; ')}` : ''}`);
ok(unknown.length === 0, `no row names a key the manifest lacks${unknown.length ? ` — homes naming keys the manifest does not have: ${unknown.join(', ')}` : ''}`);
// #2905 Q578 B (owner, 2026-10-22): Field style is a component setting. Its one home is Components › Field, and Shape
// draws it no more. A literal, so moving it anywhere else (back to Shape included) fails here by name.
const fieldHome = seen.get('fieldStyle') ?? [];
ok(JSON.stringify(fieldHome) === JSON.stringify(['Components › Field']), `#2905 Q578: fieldStyle's one home is Components › Field, not Shape (${fieldHome.join(' + ') || 'none'})`);
// Q578 part 2 (A on #2931's wireframe): Tag style the same way, to Components › Tag.
const tagHome = seen.get('tagStyle') ?? [];
ok(JSON.stringify(tagHome) === JSON.stringify(['Components › Tag']), `#2931 Q579: tagStyle's one home is Components › Tag, not Shape (${tagHome.join(' + ') || 'none'})`);
// #2952 (#2905 Q5 A, Q578): Search field style the same way, to Components › Search, its Search options block.
const searchHome = seen.get('searchFieldStyle') ?? [];
ok(JSON.stringify(searchHome) === JSON.stringify(['Components › Search']), `#2952: searchFieldStyle's one home is Components › Search, not Shape (${searchHome.join(' + ') || 'none'})`);
// #2924 (Q693 A): Banner style the same way, to Components › Banner, its Banner options block.
const bannerHome = seen.get('bannerStyle') ?? [];
ok(JSON.stringify(bannerHome) === JSON.stringify(['Components › Banner']), `#2924: bannerStyle's one home is Components › Banner (${bannerHome.join(' + ') || 'none'})`);
// #3086 (Q816 A): Radio dot size the same way, to Components › Radio, its Radio options block.
const radioHome = seen.get('radioDot') ?? [];
ok(JSON.stringify(radioHome) === JSON.stringify(['Components › Radio']), `#3086: radioDot's one home is Components › Radio (${radioHome.join(' + ') || 'none'})`);
// #3345 (Q4 A): Current page indicator the same way, to Components › Page navigation, its options block.
const indicatorHome = seen.get('currentIndicator') ?? [];
ok(JSON.stringify(indicatorHome) === JSON.stringify(['Components › Page navigation']), `#3345: currentIndicator's one home is Components › Page navigation (${indicatorHome.join(' + ') || 'none'})`);
ok(tierWrong.length === 0, `each lever's tier follows the manifest flag, outside ${FIRST_CLASS.join(', ')}${tierWrong.length ? ` — advanced tier disagrees with the manifest flag: ${tierWrong.join('; ')}` : ''}`);
for (const k of FIRST_CLASS) ok(PAGES.some((p) => p.key === k), `FIRST_CLASS names a page the data has: ${k}`);
const shapeDepth = PAGES.find((p) => p.key === 'shape');
ok(shapeDepth?.label === SHAPE_DEPTH.label, `#4812: the merged tab is labelled "${SHAPE_DEPTH.label}" (reads "${shapeDepth?.label}")`);
const sdTitles = shapeDepth?.sections.map((s) => s.title) ?? [];
ok(JSON.stringify(sdTitles) === JSON.stringify(SHAPE_DEPTH.sections), `#4812: ${SHAPE_DEPTH.label} holds ${SHAPE_DEPTH.sections.join(', ')}, in order (reads ${sdTitles.join(', ') || 'none'})`);
const sdAdv = (shapeDepth?.sections ?? []).filter((s) => s.advanced || s.rows.some((r) => r.advanced)).map((s) => s.title);
ok(sdAdv.length === 0, `#4812: nothing on ${SHAPE_DEPTH.label} waits behind Show advanced${sdAdv.length ? ` — advanced: ${sdAdv.join(', ')}` : ''}`);

// ── 2. home views ──────────────────────────────────────────────────────────────────────────────────
console.log('\n2. Home views (V1, IA-1)');
const viewIds = new Set<string>(VIEWS.map(([id]) => id));
ok(viewIds.size >= 1, `there are views (${viewIds.size})`);
const homeCount = new Map<string, string[]>([...viewIds].map((v) => [v, []]));
const isHome = (h: unknown): boolean => h !== undefined && h !== null && h !== '';
for (const d of DATA) {
  const anyD = d as Record<string, unknown>;
  if ('subpages' in d) {
    ok(!isHome(anyD.home), `a tab with sub-pages declares no home of its own: ${d.label}${isHome(anyD.home) ? ` — tab with sub-pages that also declares a home: ${d.label} → ${JSON.stringify(anyD.home)}` : ''}`);
    ok(!('sections' in d), `a tab with sub-pages has no sections of its own: ${d.label}`);
    ok(d.subpages.length > 0, `a tab with sub-pages has at least one: ${d.label}`);
  }
}
const sectionHomes: string[] = [];
for (const p of PAGES) {
  const kind = p.key.includes('/') ? 'sub-page' : 'tab';
  for (const s of p.sections) if ('home' in s) sectionHomes.push(`section declares a home view: ${p.name} › ${s.title} → ${JSON.stringify((s as { home?: unknown }).home)}`);
  const h = p.home as unknown;
  if (!isHome(h)) { ok(false, `${kind} with no home view: ${p.name}`); continue; }
  if (typeof h !== 'string') { ok(false, `${kind} with more than one home view: ${p.name} → ${JSON.stringify(h)}`); continue; }
  if (!viewIds.has(h)) { ok(false, `${kind} whose home is not in VIEWS: ${p.name} → ${h}`); continue; }
  homeCount.get(h)!.push(p.name);
  ok(true, `${p.name} has one home: ${h}`);
}
ok(sectionHomes.length === 0, `no section declares a home view (V1: the preview does not change on scroll or focus)${sectionHomes.length ? ` — ${sectionHomes.join('; ')}` : ''}`);
const orphanViews = [...homeCount].filter(([, where]) => !where.length).map(([v]) => v);
ok(orphanViews.length === 0, `every view is some page's home${orphanViews.length ? ` — view that is no page's home: ${orphanViews.join(', ')} (V1: nothing else can reach it)` : ''}`);
const sharedViews = [...homeCount].filter(([, where]) => where.length > 1);
ok(sharedViews.length === 0, `no two pages share a home view${sharedViews.length ? ` — ${sharedViews.map(([v, w]) => `${v}: ${w.join(' + ')}`).join('; ')}` : ''}`);

// ── 3. roles ───────────────────────────────────────────────────────────────────────────────────────
console.log('\n3. Roles (V2, oracle: packages/engine/out/prism3.tokens.json)');
const rootKey = Object.keys(tokens).find((k) => !k.startsWith('$'))!;
const emitted: string[] = [];
const walk = (n: unknown, path: string[]): void => {
  if (!n || typeof n !== 'object') return;
  if ('$value' in (n as object)) { emitted.push(path.join('.')); return; }
  for (const [k, v] of Object.entries(n as object)) if (!k.startsWith('$')) walk(v, [...path, k]);
};
walk(tokens[rootKey].color, []);
ok(emitted.length >= 200, `the default theme emits ${emitted.length} color roles (floor 200, so an empty read fails)`);
const subs = color && 'subpages' in color ? color.subpages : [];
for (const id of [...ROLES_PAGES, ...NO_ROLES]) ok(subs.some((sp) => sp.id === id), `Color has the sub-page the v6 review names: ${id}`);
const owner = new Map<string, string>();
for (const sp of subs) {
  const roles = (sp as PageData).roles;
  if (NO_ROLES.includes(sp.id)) {
    ok(!roles, `a Color sub-page that must have no Roles toggle declares no roles: ${sp.label}${roles ? ` — Color sub-page that must have no Roles toggle declares roles: ${sp.label} → ${JSON.stringify(roles)}` : ''}`);
    continue;
  }
  ok(!!roles?.length, `Color sub-page carries Roles families: ${sp.label}`);
  for (const pre of roles ?? []) {
    ok(!owner.has(pre), `Roles prefix declared once: ${pre}${owner.has(pre) ? ` (${owner.get(pre)} and ${sp.label})` : ''}`);
    if (!owner.has(pre)) owner.set(pre, sp.label);
  }
}
const roleOwner = (role: string): string | null => {
  let best = '';
  for (const pre of owner.keys()) if ((role === pre || role.startsWith(`${pre}.`)) && pre.length > best.length) best = pre;
  return best ? owner.get(best)! : null;
};
const orphans = emitted.filter((r) => !roleOwner(r));
ok(orphans.length === 0, `every emitted color role is in exactly one Color sub-page's Roles matrix${orphans.length ? ` — color roles in no Color sub-page's Roles matrix: ${orphans.slice(0, 8).join(', ')}${orphans.length > 8 ? ` …and ${orphans.length - 8} more` : ''}` : ''}`);
const dead = [...owner.keys()].filter((pre) => !emitted.some((r) => r === pre || r.startsWith(`${pre}.`)));
ok(dead.length === 0, `every Roles prefix matches an emitted role${dead.length ? ` — Roles prefix that matches no emitted role: ${dead.join(', ')}` : ''}`);
/** Where a family lives, by the owner's decisions, literally: every field role, page and inverse, on Surfaces &
 *  fills (Q29, #1962: its Fields section edits them); the links and the interactive columns on Interactive
 *  (Q28: links are edited there only). Each family is checked on every emitted role it has, through the
 *  longest-prefix rule above, so a role the engine adds to a family is held too. */
const EXPECT_HOME: ReadonlyArray<readonly [string, string]> = [
  ['field', 'Surfaces & fills'], ['inverse.field', 'Surfaces & fills'],
  ['text.link', 'Interactive'], ['inverse.text.link', 'Interactive'], ['interactive', 'Interactive'],
  // #4804: the disabled roles went to Contrast with the Disabled section that edits them.
  ['disabled', 'Contrast'], ['inverse.disabled', 'Contrast'],
];
for (const [fam, page] of EXPECT_HOME) {
  const members = emitted.filter((r) => r.startsWith(`${fam}.`));
  const wrong = members.filter((r) => roleOwner(r) !== page).map((r) => `${r} → ${roleOwner(r) ?? 'no page'}`);
  ok(members.length > 0 && wrong.length === 0, `every emitted ${fam}.* role (${members.length}) belongs to ${page}${!members.length ? ' — the emission has none, so this read nothing' : wrong.length ? ` — on another page: ${wrong.join(', ')}` : ''}`);
}
const perSub: Record<string, number> = {};
for (const r of emitted) { const o = roleOwner(r); if (o) perSub[o] = (perSub[o] ?? 0) + 1; }
console.log(`  ${Object.entries(perSub).map(([s, n]) => `${s} ${n}`).join(', ')}`);

// ── 4. moved pages (S2 on) ─────────────────────────────────────────────────────────────────────────
console.log('\n4. Moved pages (every tab since S8.2; the legacy lists went in H12, #2289)');
/** The pages the slices moved, literally: every page, so a page added without moving fails here. */
const MOVED = ['brand', 'color/palettes', 'color/fills', 'color/interactive', 'color/contrast', 'type', 'shape', 'motion', 'layout', 'components'];
for (const p of PAGES) {
  ok(MOVED.includes(p.key) && p.status === 'new', `${p.name} is a moved page (status "${p.status}")`);
  ok(!('legacy' in (p as object)), `${p.name} carries no legacy page list (H12): ${JSON.stringify((p as { legacy?: unknown }).legacy)}`);
}

// ── 5. IA v2 phase 2 (#2909) ────────────────────────────────────────────────────────────────────────
console.log('\n5. IA v2 phase 2 (#2909): one home per lever, the Decisions log cut, the web rail');
/** v2's lever-home table on #2909 (Q2909.4 A), literally: each lever's one page. Control shape writes no token, so it
 *  moved to Components; Density, the weights and Outline hover write tokens, so they stay in Theme. */
const LEVER_HOME: ReadonlyArray<readonly [string, string]> = [
  ['controlShape', 'components'], ['density', 'shape'], ['typography.weights', 'type'], ['outlineInteraction', 'color/interactive'], ['interactiveBorder', 'color/interactive'], ['searchFieldStyle', 'components'],
];
for (const [key, page] of LEVER_HOME) {
  const homes = PAGES.filter((p) => p.sections.some((sec) => sec.rows.some((r) => (r.keys ?? []).includes(key)))).map((p) => p.key);
  ok(homes.length === 1 && homes[0] === page, `Q2909.4 A: ${key}'s one home is ${page} (homes: ${homes.join(', ') || 'none'})`);
}
/** #4804 (the owner's decision of 2026-12-02): the contrast controls live on Color › Contrast and nowhere else. The three
 *  levers by their manifest keys, literally; the floor, a setting inside `surfaces` with no key of its own, by its row. */
for (const key of ['strictInteractiveContrast', 'statusSubtleInks', 'disabledStrategy', 'disabledMin']) {
  const homes = PAGES.filter((p) => p.sections.some((sec) => sec.rows.some((r) => (r.keys ?? []).includes(key)))).map((p) => p.key);
  ok(homes.length === 1 && homes[0] === 'color/contrast', `#4804: ${key}'s one home is Color › Contrast (homes: ${homes.join(', ') || 'none'})`);
}
const floorPages = PAGES.filter((p) => p.sections.some((sec) => sec.rows.some((r) => r.ctl === 'floor'))).map((p) => p.key);
ok(JSON.stringify(floorPages) === JSON.stringify(['color/contrast']), `#4804: the contrast floor's row is drawn on Color › Contrast only (rows on: ${floorPages.join(', ') || 'none'})`);
const contrastPage = PAGES.find((p) => p.key === 'color/contrast');
// #5185 slice B adds Subtle text and icons after Strict interactive contrast (its place is DRAFT for the owner).
ok(JSON.stringify(contrastPage?.sections.map((sec) => sec.title)) === JSON.stringify(['Contrast background', 'Strict interactive contrast', 'Subtle text and icons', 'Disabled']),
  `#4804: Color › Contrast holds the floor, Strict interactive contrast, Subtle text and icons and Disabled, in the owner's order (${contrastPage?.sections.map((sec) => sec.title).join(', ') ?? 'no page'})`);
ok(contrastPage?.label === 'Contrast', `#4804: the tab is named "Contrast" (${JSON.stringify(contrastPage?.label)})`);

/** Where each lever homed elsewhere shows its read-only line (Q2909.3 A), by the row that draws it, literally. */
const LINES: ReadonlyArray<readonly [string, string, string]> = [
  ['controlShapeLink', 'shape', 'Radius'], ['densityLink', 'components', 'Shared by every component'], ['densityLink', 'components', 'Button'],
  ['weightsLink', 'components', 'Button'], ['outlineLink', 'components', 'Button'],
];
for (const [ctl, page, section] of LINES) {
  const p = PAGES.find((x) => x.key === page);
  const sec = p?.sections.find((x) => x.title === section);
  ok(!!sec?.rows.some((r) => r.ctl === ctl && !(r.keys ?? []).length), `Q2909.3 A: ${page} › ${section} draws ${ctl}, a read-only line with no key of its own`);
}
// #5095 S2 (the owner's rail order, 2026-12-07): "Theme · Components · Tokens · Export, with Docs added in the plugin",
// typed here. Docs keeps its place before Export (an owner call on the S2 PR). Inspect is gone: no `INSPECT` export.
// MUTATION: Tokens dropped from `RAIL_AREAS` → both rail arms, by name.
// #2075 S2 (Q-SR1 A, 2026-12-11): Start comes first on both hosts, always shown.
ok(JSON.stringify(railAreas('web').map((a) => a.id)) === JSON.stringify(['start', 'theme', 'components', 'tokens', 'export']), `#5095 S2: the web's rail holds Start, Theme, Components, Tokens and Export (${railAreas('web').map((a) => a.id).join(', ')})`);
ok(JSON.stringify(railAreas('figma').map((a) => a.id)) === JSON.stringify(['start', 'theme', 'components', 'tokens', 'documentation', 'export']), `#5095 S2: the plugin's rail holds Start, Theme, Components, Tokens, Docs and Export (${railAreas('figma').map((a) => a.id).join(', ')})`);
ok(JSON.stringify(railAreas('figma').map((a) => a.label)) === JSON.stringify(['Start', 'Theme', 'Components', 'Tokens', 'Docs', 'Export']), `#5095 S2: the rail's labels read Start, Theme, Components, Tokens, Docs, Export (${railAreas('figma').map((a) => a.label).join(', ')})`);
ok((MENU_PAGES as readonly string[]).includes('tokens'), `#5095 S2: Tokens is a full-width page of its own, as Export is (menu pages: ${MENU_PAGES.join(', ')})`);
ok(!('INSPECT' in PAGES_MODULE), `#5095 S2: the page data names no Inspect views (INSPECT ${'INSPECT' in PAGES_MODULE ? 'still exported' : 'gone'})`);
ok(!('DOC_TABS' in PAGES_MODULE) && JSON.stringify(Object.values(DOCS_ROW_COPY.name)) === JSON.stringify(['Style guides', 'Usage', 'Specs', 'Cover']), `#4882 words: Docs has no tabs, and its rows read Style guides, Usage, Specs and Cover (${Object.values(DOCS_ROW_COPY.name).join(', ')})`);

// #5563: Remap is the plugin's seventh area, after Docs (R1), in a development build only: the arms above read the page data
// with no `PRISM3_DEV`, as a release and the web do. MUTATION: `REMAP_AREA`'s guard dropped → the two rail arms above and
// `lint-release-bundle.ts`, by name.
(globalThis as Record<string, unknown>).PRISM3_DEV = true;
const devPages = await import(`${'./src/shell/pages'}?dev`) as typeof PAGES_MODULE;
ok(JSON.stringify(devPages.railAreas('figma').map((a) => a.label)) === JSON.stringify(['Start', 'Theme', 'Components', 'Tokens', 'Docs', 'Remap', 'Export']), `#5563 R1: a development build's rail holds Remap after Docs (${devPages.railAreas('figma').map((a) => a.label).join(', ')})`);
ok(!devPages.railAreas('web').some((a) => a.id === 'remap'), '#5563: the web has no Remap, in a development build too');

console.log(`\n${executed - failed}/${executed} page-data assertions passed.`);
if (failed) process.exit(1);
