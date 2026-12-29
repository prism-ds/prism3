/**
 * THE LIBRARY'S VERSIONS, VISIBLE IN THE FILE (#2858, owner decisions Q443 A and Q479) — the words, the Cover page's
 * "About this library" frame, and both through a real Update in the component shim.
 *
 *   npx tsx apps/plugin/test-library-about.ts
 *
 *   words/…      `aboutContent` over the bundled release notes at 0.237.0: the approved wireframe's engine, contract
 *                and date rows, the latest release's counts, and its changes grouped (new sets, the icon's new
 *                value, the new tokens, the one fix). The latest release only (Q479.2 A).
 *   cap/…        more changes than `ABOUT_LINES` end on a count of the rest.
 *   last/…       "Last changed in" from the release notes only (Q479.3 A): the newest release naming the set, no newer
 *                than the engine; "Unchanged since" the oldest notes for a set none name.
 *   summary/…    a set whose change note wrote a reader summary (#2875) shows that sentence in the frame, the usage panel
 *                and the publish description; one without still says "builds differently".
 *   publish/…    the wireframe's publish description, word for word, for an Update from 0.236.0 changing icon and
 *                badge; a longer range lists each release it crossed; consumer breaks are counted.
 *   draw/…       the frame goes beside the thumbnail frame (Q479.1 A), records the engine, the contract, the date and
 *                its fingerprint, and the dry run then reads it current.
 *   redraw/…     an engine moved: the dry run reads it stale; a frame left alone is replaced in place; an edited one
 *                is kept, renamed, moved below and untagged.
 *   cover/…      no Cover page: nothing drawn, and the outcome says why.
 *   update/…     a real Update in the component shim: the dry run lists the frame, the apply saves one version naming
 *                it, draws it on Cover beside the thumbnail, reads it back off the shim's nodes, and returns the publish
 *                description; the next check reads it current, and an Update with nothing else to do writes nothing.
 *
 * INDEPENDENCE (docs/34): every expected sentence is a literal copied from the approved wireframe or written here from
 * `docs/public/releases/*.json` by hand, never built from `library-about.ts`. The frame is read back off the shim's
 * nodes (their `characters`, `x`, `y`, plugin data), never off the outcome the drawer reports.
 *
 * BY-NAME MUTATIONS (each proven red, then restored; the PR body lists them):
 *   - `lastChangedIn` not capped at the engine → `last/capped at the engine`;
 *   - `publishDescription`'s range taking every release → `publish/range`;
 *   - the record made whatever changed in `drawAbout` → `type/an edit made while the styles go on`; no record by faces
 *     → `type/closed while the styles go on`;
 *   - the old frame read for an edit before the fonts load (`drawAbout`) → `type/an edit made while a redraw loads its fonts`;
 *   - a styled text's print reading the size its font measures (`measured` off in `aboutPrint`) → `type/a new theme is not an edit`;
 *   - `drawAbout` ignoring the thumbnail → `draw/beside the thumbnail`;
 *   - the fingerprint check dropped (every old frame removed) → `redraw/edited kept`;
 *   - `aboutDue` ignoring the engine → `redraw/stale`;
 *   - the apply not drawing the frame → `update/drawn`;
 *   - the frame left out of the preview hash → `update/hash`;
 *   - #2882: a set's range starting at its newest stamp → `publish/own stamp`; the apply not passing the stamps, or the
 *     check reading them off unstamped members → `update/own stamp`.
 *   - #4381 (owner decision 2026-11-20): the head naming the file's `from`, not the oldest set start →
 *     `publish/head names the oldest start`, `update/head names the oldest start`.
 */
import { figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, componentDefs } from '@prism3/engine/components';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { NS } from './src/persist-figma';
import { SWAP_TARGET } from './src/build-deps';
import { makeShim, type Node } from './component-shim';
import { previewUpdate, previewVerdict } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { aboutContent, countsLine, lastChangedIn, lastChangedLines, publishDescription, whatChanged, RELEASES, type ReleaseIndex } from './src/library-about';
import { aboutDue, aboutLine, aboutPrint, aboutDueLine, aboutIsWork, drawAbout, ABOUT_NS, ABOUT_KEY, type AboutApi } from './src/about-frame';
import { mainsOf } from './src/shown-words';
import { brandFile } from './docs-shim';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENGINE_VERSION } from '@prism3/engine';
import { versionOf, MARKER } from './src/version-title';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string) => console.log(`\n${s}`);
const HERE = dirname(fileURLToPath(import.meta.url));
const eq = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/* ── words ───────────────────────────────────────────────────────────────────────────────────────────── */
section('words — the About frame at engine 0.237.0, from the bundled release notes');
{
  const c = aboutContent({ updated: '2026-10-20', engine: '0.237.0', contract: '14.7.0' });
  ok(c.title === 'About this library', `words/title (${c.title})`);
  ok(eq(c.rows, [
    { label: 'Engine', value: '0.237.0', note: 'Released 2026-10-15' },
    { label: 'Token contract', value: '14.7.0', note: 'Changes only when a token name is added, renamed or removed.' },
    { label: 'Updated', value: '2026-10-20', note: 'By Update file.' },
  ]), `words/rows: engine with its release date, the contract, the Update's date (${JSON.stringify(c.rows)})`);
  ok(c.heading === 'What changed in 0.237.0' && c.counts === '0.237.0: 29 new, 1 fix. No breaking changes.', `words/latest only: the heading and counts of 0.237.0 (${c.heading}; ${c.counts})`);
  ok(eq(c.changes, [
    '8 new sets: accordion, divider, list, list-item, segmented-control, segmented-control-segment, tab, tabs.',
    'icon: name has a new value, menu.',
    '9 new tokens under type.label.',
    'Fixed: badge builds differently.',
  ]), `words/changes: new sets in one line, building blocks left out, the icon value, the tokens, the fix (${JSON.stringify(c.changes)})`);
  ok(c.footer === 'Generated by Prism3. Edits are kept aside on the next Update file.', `words/footer (${c.footer})`);
  ok(!JSON.stringify(c).includes('33') && !/revision|executor/i.test(JSON.stringify(c)), 'words/no executor revision (Q479.5 A)');
  // A build between folds runs under the previous number; an engine older than every note has none to show.
  ok(aboutContent({ updated: 'x', engine: '0.237.5' }).heading === 'What changed in 0.237.0', 'words/between folds: the newest notes at or below the engine');
  const none = aboutContent({ updated: 'x', engine: '0.100.0' });
  ok(none.heading === null && none.changes.length === 0 && none.rows[0].note === '', 'words/no notes: no heading, no changes, no release date');
  ok(countsLine({ version: '9.9.9', from: '', date: '', counts: { breaking: 2, new: 0, fix: 1 } }) === '9.9.9: 1 fix. 2 breaking changes.', 'words/counts with breaking');
}

/* ── cap ─────────────────────────────────────────────────────────────────────────────────────────────── */
section('cap — more changes than the frame lists');
{
  const items = Array.from({ length: 9 }, (_, i) => ({ class: 'new', area: 'figma', kind: 'value-added', component: `s${i}`, text: `\`s${i}\`: \`p\` has a new value, \`v\`.` }));
  const lines = whatChanged({ version: '1.0.0', from: '', date: '', counts: { breaking: 0, new: 9, fix: 0 }, items });
  ok(lines.length === 6 && lines[5] === 'And 4 more in the release notes.' && lines[0] === 's0: p has a new value, v.', `cap/six lines, the last a count (${JSON.stringify(lines)})`);
  const br = whatChanged({ version: '1.0.0', from: '', date: '', counts: { breaking: 1, new: 1, fix: 0 }, items: [items[0], { class: 'breaking', area: 'figma', kind: 'value-removed', component: 'x', text: '`x`: `p` lost a value, `v`.' }] });
  ok(br[0] === 'Breaking: x: p lost a value, v.', `cap/breaking first (${JSON.stringify(br)})`);
}

/* ── last ────────────────────────────────────────────────────────────────────────────────────────────── */
section('last — "Last changed in", from the release notes only');
{
  const b = lastChangedIn('button', '0.237.0');
  ok(eq(lastChangedLines(b), ['Last changed in 0.236.0 · 2026-10-10', 'Builds differently.']), `last/button: the wireframe's block (${JSON.stringify(lastChangedLines(b))})`);
  const tf = lastChangedIn('text-field', '0.237.0');
  ok(eq(lastChangedLines(tf), ['Last changed in 0.236.0 · 2026-10-10', 'state has a new value, focus-visible-filled.']), `last/text field: the wireframe's block (${JSON.stringify(lastChangedLines(tf))})`);
  const capped = lastChangedIn('button', '0.235.0');
  ok(eq(lastChangedLines(capped), ['Last changed in 0.235.0 · 2026-10-09', 'Has a new property, inset, with the values default and flush.']), `last/capped at the engine (${JSON.stringify(lastChangedLines(capped))})`);
  ok(eq(lastChangedLines(lastChangedIn('avatar', '0.237.0')), ['Unchanged since 0.234.0']), `last/unnamed set: unchanged since the oldest notes (${JSON.stringify(lastChangedLines(lastChangedIn('avatar', '0.237.0')))})`);
  ok(lastChangedIn('button', '0.1.0').kind === 'none' && lastChangedLines(lastChangedIn('button', '0.1.0')).length === 0, 'last/no notes that old: nothing');
  // Code items are not the set's Figma change: Select's 0.235.0 code prop sits beside its Figma axis, and only the axis counts.
  const sel = lastChangedIn('select', '0.235.0');
  ok(sel.kind === 'changed' && eq(sel.items, ['Has a new property, size, with the values large, medium and small.']), `last/Figma items only (${JSON.stringify(sel)})`);
}

{
  // #2875: a reader summary takes the place of "builds differently" everywhere the plugin says what changed.
  const said = 'Icons are 16, 18 and 20px at small, medium and large.';
  const item = (kind: string, component: string, text: string) => ({ class: 'fix', area: 'figma', kind, component, text });
  const ix: ReleaseIndex = { releases: [{ version: '1.0.0', from: '0.9.0', date: '2026-12-23', counts: { breaking: 0, new: 0, fix: 4 }, items: [
    item('set-summary', 'button', `\`button\`: ${said}`), item('set-summary', 'button-neutral', `\`button-neutral\`: ${said}`),
    item('set-rebuilt', 'counter', '`counter` builds differently.'), item('set-summary', 'textarea', '`textarea`: Side padding at large is 16px, down from 24px.'),
  ] }] };
  ok(eq(whatChanged(ix.releases[0]), [
    'Fixed: textarea: Side padding at large is 16px, down from 24px.',
    'Fixed: button, button-neutral: Icons are 16, 18 and 20px at small, medium and large.',
    'Fixed: counter builds differently.',
  ]), `summary/about: sets that share a sentence share a line, fewest sets first (${JSON.stringify(whatChanged(ix.releases[0]))})`);
  ok(eq(lastChangedLines(lastChangedIn('button', '1.0.0', ix)), ['Last changed in 1.0.0 · 2026-12-23', 'Icons are 16, 18 and 20px at small, medium and large.']), 'summary/last: the usage panel shows the sentence alone');
  ok(publishDescription({ title: 't', sets: ['textarea', 'counter'], from: '0.9.0', engine: '1.0.0', contract: '1.0.0', ix }).split('\n').slice(1, 3).join('|')
    === 'textarea: Side padding at large is 16px, down from 24px.|counter: builds differently.', 'summary/publish: the sentence, and the generic text where there is none');
}

/* ── publish ─────────────────────────────────────────────────────────────────────────────────────────── */
section('publish — the description offered after an Update');
{
  const d = publishDescription({ title: 'Saved before Prism3 updated 2 sets', sets: ['icon', 'badge'], from: '0.236.0', engine: '0.237.0', contract: '14.7.0' });
  ok(d === 'Prism3 updated icon, badge. Engine 0.237.0, from 0.236.0. Token contract 14.7.0.\nicon: name has a new value, menu.\nbadge: builds differently.\nNo breaking changes.',
    `publish/wireframe: word for word (${JSON.stringify(d)})`);
  const r = publishDescription({ title: 'Before Prism3 updated button', sets: ['button'], from: '0.234.0', engine: '0.237.0', contract: '14.7.0', consumerBreaks: 2 });
  ok(r === 'Prism3 updated button. Engine 0.237.0, from 0.234.0. Token contract 14.7.0.\nbutton: builds differently.\nbutton: has a new property, inset, with the values default and flush.\n2 breaking changes for library consumers.',
    `publish/range: each release after the file's engine, newest first, and the consumer breaks (${JSON.stringify(r)})`);
  // One change seen from two sides: a breaking release item and the Update's own consumer break are counted once (#2876 review).
  const bix: ReleaseIndex = { releases: [{ version: '9.0.0', from: '8.0.0', date: '2026-11-01', counts: { breaking: 1, new: 0, fix: 0 },
    items: [{ class: 'breaking', area: 'figma', kind: 'axis-removed', component: 'button', text: '`button`: the `tone` property is gone.' }] }] };
  const once = publishDescription({ title: 'T', sets: ['button'], from: '8.0.0', engine: '9.0.0', contract: '1.0.0', consumerBreaks: 1, ix: bix });
  ok(once.endsWith('\n1 breaking change for library consumers.'), `publish/breaking counted once (${JSON.stringify(once)})`);
  const noted = publishDescription({ title: 'T', sets: ['button'], from: '8.0.0', engine: '9.0.0', contract: '1.0.0', ix: bix });
  ok(noted.endsWith('\nIncludes breaking changes for library consumers.'), `publish/a breaking release item with no consumer count is still named (${JSON.stringify(noted)})`);
  const first = publishDescription({ title: 'Before Prism3 updated tag', sets: ['tag'], from: null, engine: '0.237.0', contract: '14.7.0' });
  ok(first === 'Prism3 updated tag. Engine 0.237.0. Token contract 14.7.0.\nNo breaking changes.', `publish/no from: the engine's own release only, which names no tag item (${JSON.stringify(first)})`);
  // #2914 (owner decision A): the head says what this publish brings, never the version title's "before". The title passed
  // here is the real one `versionOf` builds, so a head that fell back to it fails by name.
  const titled = versionOf({ run: 'update', sets: [{ set: 'icon' }, { set: 'badge' }] }).title;
  const heads = [publishDescription({ title: titled, sets: ['icon', 'badge'], from: '0.236.0', engine: '0.237.0', contract: '14.7.0' }),
    publishDescription({ title: versionOf({ run: 'update', sets: [{ set: 'tag', name: 'Tag' }] }).title, sets: ['tag'], from: null, engine: '0.237.0', contract: '14.7.0' })];
  ok(heads.every((h) => !h.startsWith(MARKER) && !/^[^.]*\bbefore\b/i.test(h)) && heads[0].startsWith('Prism3 updated icon, badge. ') && heads[1].startsWith('Prism3 updated tag. '),
    `publish/head: "Prism3 updated <sets>.", never the version title's "${MARKER}" (#2914) (${JSON.stringify(heads.map((h) => h.split('\n')[0]))})`);
  // The no-set arm: an Update that only reordered pages changed no set, so the head is still that version's own title,
  // word for word, as main shipped it before #2914 (the wording is an open owner decision on #2914).
  const pageOrder = versionOf({ run: 'update', sets: [], pageOrder: true }).title;
  const noSet = publishDescription({ title: pageOrder, sets: [], from: null, engine: '0.237.0', contract: '14.7.0' });
  ok(pageOrder === `${MARKER} updated the page order` && noSet.split('\n')[0] === `${pageOrder}. Engine 0.237.0. Token contract 14.7.0.`,
    `publish/no set changed: the head is the version title word for word (#2914) (${JSON.stringify(noSet.split('\n')[0])})`);
  // #2882 (owner decision A): the issue's own case. The file's About frame records 0.237.0 (an Update that touched only
  // tag); `button` was last built at 0.235.0. Its range starts at its own stamp, so 0.236.0 and 0.237.0's items are listed
  // with 0.238.0's. A set with no readable stamp falls back to the file's `from`. Index and expected lines typed here.
  const rix: ReleaseIndex = { releases: ['0.236.0', '0.237.0', '0.238.0'].map((v, i) => ({ version: v, from: i ? `0.23${5 + i}.0` : '0.235.0', date: '2026-10-1' + i, counts: { breaking: 0, new: 0, fix: 1 },
    items: [{ class: 'fix', area: 'figma', kind: 'builds-differently', component: 'button', text: `\`button\` fix ${v}.` }, { class: 'fix', area: 'figma', kind: 'builds-differently', component: 'tag', text: `\`tag\` fix ${v}.` }] })) };
  const per = publishDescription({ title: 'T', sets: ['button', 'tag'], from: '0.237.0', engine: '0.238.0', contract: '1.0.0', ix: rix, stampedBy: { button: ['0.237.0', '0.235.0'], tag: ['unknown'] } });
  ok(per.split('\n').slice(1).join('\n') === 'button: fix 0.238.0.\nbutton: fix 0.237.0.\nbutton: fix 0.236.0.\ntag: fix 0.238.0.\nNo breaking changes.',
    `publish/own stamp: each set's range starts at its oldest stamped engine, else the file's (${JSON.stringify(per)})`);
  // #4381 owner decision (2026-11-20, the first line → A): when the sets' starting versions differ, the head names the
  // OLDEST one, so it never understates what the list covers. Each expected head is typed here from the case.
  //   - the issue's case: `button` starts at 0.235.0, `tag` at the file's 0.237.0 → "from 0.235.0";
  //   - a set stamped newer than the file's `from` leaves the head at `from`, the older start;
  //   - no file `from` (a first About record) and one stamped set → that set's start;
  //   - every set stamped newer than `from` → the oldest of the sets' stamps, since no range starts at `from`;
  //   - control: no stamps, every set starts at `from` → the head is unchanged.
  const headOf = (o: Partial<Parameters<typeof publishDescription>[0]>): string =>
    publishDescription({ title: 'T', sets: ['button', 'tag'], from: '0.237.0', engine: '0.238.0', contract: '1.0.0', ix: rix, ...o }).split('\n')[0];
  const heads2 = [headOf({ stampedBy: { button: ['0.237.0', '0.235.0'], tag: ['unknown'] } }), headOf({ from: '0.236.0', stampedBy: { button: ['0.237.0'] } }),
    headOf({ from: null, stampedBy: { button: ['0.236.0'] } }), headOf({ from: '0.235.0', stampedBy: { button: ['0.237.0'], tag: ['0.236.0'] } }), headOf({})];
  ok(eq(heads2, ['Prism3 updated button, tag. Engine 0.238.0, from 0.235.0. Token contract 1.0.0.', 'Prism3 updated button, tag. Engine 0.238.0, from 0.236.0. Token contract 1.0.0.',
    'Prism3 updated button, tag. Engine 0.238.0, from 0.236.0. Token contract 1.0.0.', 'Prism3 updated button, tag. Engine 0.238.0, from 0.236.0. Token contract 1.0.0.',
    'Prism3 updated button, tag. Engine 0.238.0, from 0.237.0. Token contract 1.0.0.']),
    `publish/head names the oldest start: the first line's "from" is the oldest version any set's range starts at (${JSON.stringify(heads2)})`);
}

/* ── the shim as a file with a Cover page ────────────────────────────────────────────────────────────── */
type CoverPage = { name: string; children: Node[]; appendChild(c: Node): void };
const pageOf = (name: string): CoverPage => {
  const p: CoverPage = { name, children: [], appendChild(c: Node) { const was = c.parent as { children?: Node[] } | undefined; if (was?.children) was.children.splice(was.children.indexOf(c), 1); c.parent = p; p.children.push(c); } };
  return p;
};
/** Every text's characters under a node, in order: what the canvas shows. */
const textsOf = (n: Node): string[] => n.type === 'TEXT' ? [String(n.characters ?? '')] : ((n.children as Node[] | undefined) ?? []).flatMap(textsOf);
const recordOf = (n: Node): Record<string, string> => { const raw = (n.getSharedPluginData as (a: string, b: string) => string)(ABOUT_NS, ABOUT_KEY); return raw ? JSON.parse(raw) : {}; };
const tagged = (p: CoverPage): Node[] => p.children.filter((n) => (n.getSharedPluginData as (a: string, b: string) => string)?.(ABOUT_NS, ABOUT_KEY));
const fileWithCover = (thumb = true, opts: Parameters<typeof makeShim>[0] = {}) => {
  const api = makeShim(opts) as Record<string, any>;
  const cover = pageOf('Cover');
  let t: Node | null = null;
  if (thumb) { t = api.createFrame(); t!.name = 'Thumbnail'; (t!.resize as (w: number, h: number) => void)(1920, 1080); cover.appendChild(t!); t!.x = 100; t!.y = 50; }
  // A designer's note further right and lower, so "beside the thumbnail" and "past the page's content" differ.
  const note = api.createFrame(); note.name = 'Note'; (note.resize as (w: number, h: number) => void)(400, 300); cover.appendChild(note); note.x = 4000; note.y = 900;
  api.getFileThumbnailNodeAsync = async () => t;
  return { api, cover, thumb: t, root: { children: [cover, pageOf('Components')] } };
};

/* ── draw ────────────────────────────────────────────────────────────────────────────────────────────── */
section('draw — beside the thumbnail frame on the Cover page');
{
  const f = fileWithCover();
  ok(eq(await aboutDue(f.root, '0.237.0', '14.7.0'), { state: 'missing' }), 'draw/due: a Cover page with no frame reads missing');
  const o = await drawAbout(f.api as AboutApi, f.root, { updated: '2026-10-20', engine: '0.237.0', contract: '14.7.0' });
  const fr = tagged(f.cover);
  ok(o.drawn && !o.replaced && fr.length === 1 && fr[0].name === 'About this library', `draw/one frame, named (${fr.map((n) => n.name)})`);
  ok(fr[0].x === 100 + 1920 + 40 && fr[0].y === 50, `draw/beside the thumbnail: 40px right of it, top-aligned (${fr[0].x}, ${fr[0].y})`);
  ok(fr[0].width === 1720 && fr[0].layoutSizingVertical === 'HUG', `draw/as wide as the other sheets, hugging its height (${fr[0].width}, ${fr[0].layoutSizingVertical})`);
  const shown = textsOf(fr[0]);
  ok(eq(shown.slice(0, 11), ['About this library', 'Generated by Prism3. Edits are kept aside on the next Update file.', 'Engine', '0.237.0', 'Released 2026-10-15', 'Token contract', '14.7.0', 'Changes only when a token name is added, renamed or removed.', 'Updated', '2026-10-20', 'By Update file.']),
    `draw/rows on the canvas (${JSON.stringify(shown.slice(0, 11))})`);
  ok(shown.includes('What changed in 0.237.0') && shown.includes('0.237.0: 29 new, 1 fix. No breaking changes.')
    && shown.includes(['• 8 new sets: accordion, divider, list, list-item, segmented-control, segmented-control-segment, tab, tabs.', '• icon: name has a new value, menu.', '• 9 new tokens under type.label.', '• Fixed: badge builds differently.'].join('\n')),
    `draw/what changed on the canvas (${JSON.stringify(shown.slice(11))})`);
  const rec = recordOf(fr[0]);
  ok(rec.engine === '0.237.0' && rec.contract === '14.7.0' && rec.updated === '2026-10-20' && !!rec.print, `draw/record (${JSON.stringify({ ...rec, print: rec.print ? '…' : '' })})`);
  ok(eq(await aboutDue(f.root, '0.237.0', '14.7.0'), { state: 'current' }), 'draw/current after drawing');
  ok(f.cover.children.includes(f.thumb!) && f.thumb!.name === 'Thumbnail', 'draw/the thumbnail untouched');
  // No thumbnail frame: past whatever the page holds.
  const g = fileWithCover(false);
  const art = g.api.createFrame(); (art.resize as (w: number, h: number) => void)(300, 200); g.cover.appendChild(art); art.x = 10; art.y = 20;
  await drawAbout(g.api as AboutApi, g.root, { updated: 'd', engine: '0.237.0', contract: '14.7.0' });
  ok(tagged(g.cover)[0].x === 4440 && tagged(g.cover)[0].y === 20, `draw/no thumbnail: past the page's content (${tagged(g.cover)[0].x}, ${tagged(g.cover)[0].y})`);
}

/* ── redraw ──────────────────────────────────────────────────────────────────────────────────────────── */
section('redraw — a new engine; a frame left alone is replaced, an edited one kept aside');
{
  const f = fileWithCover();
  await drawAbout(f.api as AboutApi, f.root, { updated: '2026-10-20', engine: '0.236.0', contract: '14.7.0' });
  const first = tagged(f.cover)[0];
  first.x = 3000; first.y = 400;   // a designer moved it: not an edit, and the redraw keeps the place
  ok(eq(await aboutDue(f.root, '0.237.0', '14.7.0'), { state: 'stale', from: { engine: '0.236.0', contract: '14.7.0' } }), 'redraw/stale: drawn for another engine');
  ok(eq(await aboutDue(f.root, '0.236.0', '14.8.0'), { state: 'stale', from: { engine: '0.236.0', contract: '14.7.0' } }), 'redraw/stale contract');
  const o = await drawAbout(f.api as AboutApi, f.root, { updated: '2026-10-21', engine: '0.237.0', contract: '14.7.0' });
  const now = tagged(f.cover);
  ok(o.replaced && o.from === '0.236.0' && !o.kept && now.length === 1 && now[0] !== first && !!first.removed, `redraw/replaced: the old frame removed, one frame left (${now.length}, from ${o.from})`);
  ok(now[0].x === 3000 && now[0].y === 400, `redraw/in place (${now[0].x}, ${now[0].y})`);
  ok(textsOf(now[0]).includes('2026-10-21') && textsOf(now[0]).includes('0.237.0'), 'redraw/new words');
  // A designer's edit: one text changed.
  const t = (now[0].findAll as (p: (n: Node) => boolean) => Node[])((n) => n.type === 'TEXT' && n.characters === 'By Update file.')[0];
  t.characters = 'By Update. Ask Sam before publishing.';
  // The dry run says so before anything is written (#2876 review).
  const dueEdited = await aboutDue(f.root, '0.237.0', '14.7.0');
  ok(eq(dueEdited, { state: 'current', edited: true }) && aboutDueLine(dueEdited) === 'About this library: edited by hand. An Update that writes keeps your copy aside, named "About this library (edited)", and draws a new one.',
    `redraw/dry run names the edit (${JSON.stringify(dueEdited)}; ${aboutDueLine(dueEdited)})`);
  const e = await drawAbout(f.api as AboutApi, f.root, { updated: '2026-10-22', engine: '0.237.0', contract: '14.7.0' });
  const after = tagged(f.cover);
  const kept = f.cover.children.find((n) => n.name === 'About this library (edited)');
  ok(e.kept === 'About this library (edited)' && !!kept && kept === now[0] && !kept.removed, `redraw/edited kept: renamed, not removed (${e.kept})`);
  ok(after.length === 1 && after[0] !== kept && !(kept!.getSharedPluginData as (a: string, b: string) => string)(ABOUT_NS, ABOUT_KEY), 'redraw/edited untagged: the next Update never touches it');
  ok(kept!.y === 400 + (after[0].height as number) + 40 && after[0].y === 400, `redraw/edited moved below the new frame (${kept!.y})`);
  ok(textsOf(kept!).includes('By Update. Ask Sam before publishing.'), 'redraw/the edit survives');
  // A second edit, kept aside too: below the first copy, never on top of it (#2876 review).
  const t2 = (after[0].findAll as (p: (n: Node) => boolean) => Node[])((n) => n.type === 'TEXT' && n.characters === 'By Update file.')[0];
  t2.characters = 'By Update, again.';
  const stale = await aboutDue(f.root, '0.238.0', '14.7.0');
  ok(aboutDueLine(stale).endsWith('Your edited copy will be kept aside, named "About this library (edited)".'), `redraw/a stale edited frame is named in the dry run (${aboutDueLine(stale)})`);
  await drawAbout(f.api as AboutApi, f.root, { updated: '2026-10-23', engine: '0.238.0', contract: '14.7.0' });
  const copies = f.cover.children.filter((n) => n.name === 'About this library (edited)').sort((a, b) => (a.y as number) - (b.y as number));
  ok(copies.length === 2 && (copies[1].y as number) >= (copies[0].y as number) + (copies[0].height as number) + 40, `redraw/edited copies stack, never overlap (${copies.map((c) => c.y)})`);
}

/* ── type ────────────────────────────────────────────────────────────────────────────────────────────── */
section('type — the brand\'s text styles, then its font by its variables, then Inter (#6684)');
{
  const px = (fontSize: number) => ({ fontSize, lineHeight: { unit: 'PERCENT' as const, value: 120 } });
  const SIZES = { 'title/xl/max': px(32), 'title/sm/max': px(20), 'body/lg/default': px(18), 'body/md/default': px(16), 'body/md/strong': px(16), 'body/sm/default': px(14), 'body/xs/default': px(12) };
  const styled = { styles: Object.keys(SIZES), styleMetrics: SIZES, styleFont: { family: 'DM Sans', style: 'Bold' } };
  const nodes = (n: Node): Node[] => n.type === 'TEXT' ? [n] : ((n.children as Node[] | undefined) ?? []).flatMap(nodes);
  const draw = (f: ReturnType<typeof fileWithCover>, engine = '0.237.0') => drawAbout(f.api as AboutApi, f.root, { updated: '2026-10-20', engine, contract: '14.7.0' });
  const f = fileWithCover(true, styled);
  const o = await draw(f);
  const styles = nodes(tagged(f.cover)[0]).map((t) => `${String(t.characters).slice(0, 12)}=${t.textStyleId}`);
  ok(eq(styles.slice(0, 5), ['About this l=S:title/xl/max', 'Generated by=S:body/md/default', 'Engine=S:body/sm/default', '0.237.0=S:title/sm/max', 'Released 202=S:body/sm/default']) && styles.at(-1)!.endsWith('=S:body/md/default') && !styles.some((x) => x.endsWith('=') || x.endsWith('=undefined')) && !o.fontMisses.length,
    `type/every text is in the nearest title or body style (${styles.join(', ')})`);
  ok(eq(await aboutDue(f.root, '0.237.0', '14.7.0'), { state: 'current' }), 'type/current after drawing');
  // A new theme moves what the styles resolve to: the font, the size, the line height and so each text's height.
  for (const t of nodes(tagged(f.cover)[0])) Object.assign(t, { fontName: { family: 'Proof Serif', style: 'Bold' }, fontSize: (t.fontSize as number) + 4, lineHeight: { unit: 'PERCENT', value: 140 }, letterSpacing: { unit: 'PERCENT', value: 3 } });
  for (const t of nodes(tagged(f.cover)[0])) Object.defineProperty(t, 'height', { configurable: true, get: () => 77 });
  ok(eq(await aboutDue(f.root, '0.237.0', '14.7.0'), { state: 'current' }), `type/a new theme is not an edit (${JSON.stringify(await aboutDue(f.root, '0.237.0', '14.7.0'))})`);
  const title = nodes(tagged(f.cover)[0])[0];
  // An underline keeps the style on in Figma (#1567), so it is read beside it.
  title.textDecoration = 'UNDERLINE';
  ok(eq(await aboutDue(f.root, '0.237.0', '14.7.0'), { state: 'current', edited: true }), 'type/an underline on a styled text is an edit');
  title.textDecoration = undefined;
  title.textStyleId = 'S:title/sm/max';
  ok(eq(await aboutDue(f.root, '0.237.0', '14.7.0'), { state: 'current', edited: true }), 'type/another style given by hand is an edit');
  // SOMEONE EDITS THE PANEL WHILE ITS STYLES GO ON (#6690 review), or closes the plugin: at each wait. `each` runs once a
  // style is on. A style gives its line height, and a new text reads `NONE` for its
  // trim, as in Figma; the stand-in leaves both out.
  const during = (each: (n: number, fr: Node) => unknown) => {
    const g = fileWithCover(true, styled), base = g.api;
    let n = 0;
    g.api = { ...base, getLocalTextStylesAsync: async () => (await base.getLocalTextStylesAsync()).map((x: { name: keyof typeof SIZES }) => ({ ...x, lineHeight: SIZES[x.name].lineHeight })), createText: () => { const t = base.createText(), give = t.setTextStyleIdAsync; t.leadingTrim = 'NONE'; t.setTextStyleIdAsync = async (id: string) => { await give(id); await each(++n, tagged(g.cover)[0]); }; return t; } };
    return g;
  };
  const kept = (g: ReturnType<typeof fileWithCover>) => g.cover.children.filter((n) => n.name === 'About this library (edited)');
  const waits = nodes(tagged(f.cover)[0]).length, lost: string[] = [], stray: string[] = [];
  for (let at = 1; at <= waits; at++) {
    const g = during((n, fr) => { if (n === at) nodes(fr)[0].characters = 'About our library'; });
    await draw(g);
    const due = await aboutDue(g.root, '0.237.0', '14.7.0');
    await draw(g);
    if (!(due as { edited?: true }).edited || !kept(g).some((k) => textsOf(k).includes('About our library'))) lost.push(`${at} (${JSON.stringify(due)})`);
    // Closed: the draw never comes back from that wait.
    let closed: () => void = () => undefined;
    const end = new Promise<void>((done) => { closed = done; });
    const c = during((n) => { if (n === at) { closed(); return new Promise(() => undefined); } });
    void draw(c);
    await end;
    const left = await aboutDue(c.root, '0.237.0', '14.7.0');
    const again = fileWithCover(true, styled).api;
    await drawAbout(again as AboutApi, c.root, { updated: '2026-10-21', engine: '0.237.0', contract: '14.7.0' });
    if (!eq(left, { state: 'current' }) || kept(c).length || tagged(c.cover).length !== 1) stray.push(`${at} (${JSON.stringify(left)})`);
  }
  ok(waits > 10 && !lost.length, `type/an edit made while the styles go on, at any of ${waits} waits: reads as edited and is kept (lost: ${lost.join(', ') || 'none'})`);
  ok(waits > 10 && !stray.length, `type/closed while the styles go on, at any of ${waits} waits: not an edit, and the next run leaves one frame (${stray.join(', ') || 'none left over'})`);
  // Edited while a redraw reads the file's type and loads its fonts, before the new frame is there: the edited one is kept aside.
  const gone: string[] = [];
  let loads = 0;
  for (let at = 1; at === 1 || at <= loads; at++) {
    const g = fileWithCover(true, styled);
    await draw(g);
    const old = tagged(g.cover)[0];
    let n = 0;
    const after = (call: (...a: any[]) => Promise<unknown>) => async (...a: any[]) => { const r = await call(...a); if (++n === at) nodes(old)[0].characters = 'Theirs'; return r; };
    const api = { ...g.api, loadFontAsync: after(g.api.loadFontAsync), getLocalTextStylesAsync: after(g.api.getLocalTextStylesAsync), variables: { ...g.api.variables, getLocalVariablesAsync: after(g.api.variables.getLocalVariablesAsync) } };
    const r = await drawAbout(api as unknown as AboutApi, g.root, { updated: '2026-10-21', engine: '0.237.0', contract: '14.7.0' });
    loads = n;
    if (old.removed || !g.cover.children.includes(old) || nodes(old)[0].characters !== 'Theirs' || r.kept !== 'About this library (edited)' || tagged(g.cover).length !== 1) gone.push(String(at));
  }
  ok(loads > 4 && !gone.length, `type/an edit made while a redraw loads its fonts, at any of ${loads} waits: kept aside (lost: ${gone.join(', ') || 'none'})`);
  // No text style yet: the title font by its variables, at the weight the brand has.
  const VARS = [['family/title', 'DM Sans'], ['style/title/max', 'Bold']].map(([k, value]) => ({ id: `V:${k}`, name: `pds3/core/font/${k}`, resolveForConsumer: (n: unknown) => { if (!n) throw new Error('Expected a SceneNode'); return { value }; } }));
  const bare = fileWithCover();
  bare.api.variables = { ...bare.api.variables, getLocalVariablesAsync: async () => VARS };
  await draw(bare);
  const [head, label] = nodes(tagged(bare.cover)[0]);
  ok(eq(head.fontName, { family: 'DM Sans', style: 'Bold' }) && head.fontSize === 32 && eq(label.fontName, { family: 'Inter', style: 'Regular' }), `type/no text style: the title font by its variables, Inter where there is none (${JSON.stringify([head.fontName, label.fontName])})`);
  // Its font isn't installed: Inter, and the font is named.
  const away = fileWithCover(true, styled);
  const load = away.api.loadFontAsync;
  away.api = { ...away.api, loadFontAsync: async (x: { family: string }) => { if (x.family === 'DM Sans') throw new Error('no font'); return load(x); } };
  const m = await draw(away);
  ok(nodes(tagged(away.cover)[0]).every((t) => (t.fontName as { family: string }).family === 'Inter' && !t.textStyleId) && eq(m.fontMisses, ['DM Sans Bold unavailable']), `type/the brand's font isn't installed: Inter, and it is named once (${m.fontMisses.join('; ')})`);
  // A Cover page with nothing on it has no layer to read a variable on.
  const empty = fileWithCover(false);
  empty.cover.children.length = 0;
  empty.api.variables = { ...empty.api.variables, getLocalVariablesAsync: async () => VARS };
  ok((await draw(empty)).drawn, 'type/an empty Cover page: drawn');
}

/* ── sheet ───────────────────────────────────────────────────────────────────────────────────────────── */
section('sheet — a Docs sheet, drawn from the shared parts on the brand\'s page color (#4882, Q-DX8 A)');
{
  const read = (brand: string) => (f: string) => JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma', brand, f), 'utf8'));
  const file = (brand = 'harbor') => {
    const host = brandFile(read(brand)), cover = host.page('Cover');
    host.page('↳ File Components');
    host.current = cover;
    return { host, cover, root: host.api.root, api: host.api as unknown as AboutApi };
  };
  const draw = (f: ReturnType<typeof file>, updated = '2026-10-20') => drawAbout(f.api, f.root, { updated, engine: '0.237.0', contract: '14.7.0' });
  const due = (f: ReturnType<typeof file>) => aboutDue(f.root, '0.237.0', '14.7.0');
  const one = (f: ReturnType<typeof file>): any => f.cover.children.find((n: any) => n.getSharedPluginData(ABOUT_NS, ABOUT_KEY));
  const walk = (n: any): any[] => [n, ...(n.children ?? []).flatMap(walk)];
  const instances = (n: any): any[] => walk(n).filter((x) => x.type === 'INSTANCE');
  const partName = (i: any): string => (i.mainComponent.parent?.type === 'COMPONENT_SET' ? i.mainComponent.parent.name : i.mainComponent.name);
  /** The words a reader sees: every shown text, in order. */
  const seen = (n: any): string[] => (n.visible === false ? [] : n.type === 'TEXT' ? [String(n.characters)] : (n.children ?? []).flatMap(seen));

  const f = file();
  const o = await draw(f);
  const sheet = one(f);
  ok(o.drawn && !o.fontMisses.length && eq(instances(sheet).map(partName), ['_Docs-header', '_Docs-row', '_Docs-row', '_Docs-row', '_Docs-section']),
    `#4882 parts: the header, three rows and a section are the shared parts (${instances(sheet).map(partName).join(', ')}; ${o.fontMisses.join('; ')})`);
  const want = aboutContent({ updated: '2026-10-20', engine: '0.237.0', contract: '14.7.0' });
  const words = [...want.rows.flatMap((r) => [r.label, r.note ? `${r.value}\n${r.note}` : r.value]), want.heading, want.counts, want.changes.map((l) => `• ${l}`).join('\n')];
  const shown = seen(sheet);
  ok(eq(shown.slice(-words.length), words) && shown.includes(want.title) && shown.includes(want.footer),
    `#4882 words: the title, the three versions, what changed and the footer, as before (${JSON.stringify(shown)})`);
  const pageVar = (x: ReturnType<typeof file>): any => x.host.vars.find((v) => v.name.endsWith('/color/background/primary'));
  const bound = (n: any): string | undefined => n.fills?.[0]?.boundVariables?.color?.id;
  const g = file('aurora');
  await draw(g);
  const ground = (x: ReturnType<typeof file>): string => JSON.stringify(x.host.valueAt(one(x), bound(one(x))!));
  ok(sheet.width === 1720 && bound(sheet) === pageVar(f).id && bound(one(g)) === pageVar(g).id && ground(f) !== ground(g),
    `#4882 page color: the sheet, 1720 wide, is bound to each brand's page color (${sheet.width}; ${ground(f)} and ${ground(g)})`);
  const literal = walk(sheet).filter((n) => !instances(sheet).some((i) => walk(i).includes(n))).flatMap((n) => [...(n.fills ?? []), ...(n.strokes ?? [])].filter((p: any) => !p.boundVariables?.color).map(() => n.name));
  ok(!literal.length, `#4882 bound: every paint the frame draws itself is a variable (plain: ${literal.join(', ') || 'none'})`);
  ok(eq(await due(f), { state: 'current' }), `#4882 current: just drawn (${JSON.stringify(await due(f))})`);
  // A new theme, and a part a designer restyled, are not edits of the frame.
  // Figma carries a part's new look to the layers in its instances, with no override; the stand-in copies once, so it is written here.
  for (const i of instances(sheet)) for (const n of walk(i).slice(1)) if (n.type === 'TEXT') { n._own.textDecoration = 'UNDERLINE'; n._own.fills = []; }
  for (const v of f.host.vars) if (v.resolvedType === 'COLOR') for (const m of Object.keys(v.valuesByMode)) v.valuesByMode[m] = { r: 0.2, g: 0.3, b: 0.4, a: 1 };
  ok(eq(await due(f), { state: 'current' }), `#4882 theme and parts: neither is an edit (${JSON.stringify(await due(f))})`);

  // An edit of the sheet, in a part's layer and in the frame, is somebody's: kept aside as before.
  const EDITS: [string, (s: any) => void][] = [
    ['a row\'s words', (s) => { const i = instances(s)[1], key = Object.keys(i.componentProperties).find((k) => k.startsWith('Value 1'))!; i.setProperties({ [key]: 'Mine' }); }],
    ['a link on the title', (s) => { walk(instances(s)[0]).find((n) => n.name === 'Title').hyperlink = { type: 'URL', value: 'https://example.com' }; }],
    ['the change list', (s) => { walk(s).filter((n) => n.type === 'TEXT').at(-1).characters = 'Mine'; }],
    ['its width', (s) => { s.resize(2000, 400); }],
    ['a note added', (s) => { const t = f.host.api.createText(); s.appendChild(t); }],
  ];
  const lost: string[] = [];
  for (const [name, edit] of EDITS) {
    const x = file();
    await draw(x);
    edit(one(x));
    const old = one(x), was = await due(x), r = await draw(x, '2026-10-21');
    if (!(was as { edited?: true }).edited || r.kept !== 'About this library (edited)' || old.removed || old.name !== r.kept || one(x) === old) lost.push(`${name} (${JSON.stringify(was)})`);
  }
  ok(!lost.length, `#4882 kept edits: each of ${EDITS.length} edits keeps the sheet aside, renamed (lost: ${lost.join(', ') || 'none'})`);

  // #6881: a sheet the build before drew, whose print never read its rows' words. Its record says what they were.
  for (const [what, edit, want] of [['untouched', () => undefined, undefined], ['a row\'s words', EDITS[0][1], 'About this library (kept)'], ['the change list', EDITS[2][1], 'About this library (edited)']] as [string, (s: any) => void, string | undefined][]) {
    const x = file();
    await draw(x);
    const s = one(x), rec = JSON.parse(s.getSharedPluginData(ABOUT_NS, ABOUT_KEY));
    s.setSharedPluginData(ABOUT_NS, ABOUT_KEY, JSON.stringify({ ...rec, print: await aboutPrint(s, await mainsOf(s), '4:') }));
    edit(s);
    const was = await due(x), line = aboutDueLine(was), r = await draw(x, '2026-10-21');
    ok(r.kept === want && s.removed === !want && (want?.endsWith('(kept)') ? line.includes('can’t tell') && aboutLine(r).includes('can’t tell') && !aboutLine(r).includes('Your edited copy') : !want ? line === '' : line.includes('edited by hand')),
      `#6881 earlier build, ${what}: ${want ? `kept as "${want}"` : 'known by its record, so replaced'} (${JSON.stringify([was, r.kept, line])})`);
  }

  // A frame an earlier build drew: the same engine, no design on its record.
  const u = file();
  await draw(u);
  const age = (x: ReturnType<typeof file>): any => { const n = one(x), { design: _d, ...r } = JSON.parse(n.getSharedPluginData(ABOUT_NS, ABOUT_KEY)); n.setSharedPluginData(ABOUT_NS, ABOUT_KEY, JSON.stringify(r)); return n; };
  const old = age(u), older = await due(u);
  ok(older?.state === 'stale' && older.redraw === true && aboutIsWork(older) && aboutDueLine(older) === `About this library: to redraw in the new design, at ${ENGINE_VERSION}.`,
    `#4882 older frame: due on its own, and the check says so (${JSON.stringify(older)}; ${aboutDueLine(older)})`);
  const r = await draw(u, '2026-10-21');
  ok(r.replaced && !r.kept && old.removed === true && eq(await due(u), { state: 'current' }), `#4882 older frame: redrawn, the untouched one removed (${JSON.stringify(r)})`);
  const mine = age(u);
  walk(mine).filter((n) => n.type === 'TEXT').at(-1).characters = 'Mine';
  const k = await draw(u, '2026-10-22');
  ok(k.kept === 'About this library (edited)' && !mine.removed && mine.y > one(u).y, `#4882 older frame, edited: kept below the new one (${k.kept}, ${mine.y})`);

  // No text styles; a brand font this computer lacks, before the parts are built and after.
  const bare = file();
  bare.host.styles.length = 0;
  const b = await draw(bare);
  ok(b.drawn && instances(one(bare)).length === 5 && eq(await due(bare), { state: 'current' }), `#4882 no text styles: drawn from the parts (${instances(one(bare)).length})`);
  const refuseAll = (x: ReturnType<typeof file>): void => { for (const s of x.host.styles) x.host.refuse.add(`Brand Sans|${s.fontName.style}`); x.host.loaded.clear(); };
  /** A brand set in a font of its own, in the styles and in any part already built from them. */
  const branded = (x: ReturnType<typeof file>): void => { for (const s of x.host.styles) s.fontName = { family: 'Brand Sans', style: s.fontName.style }; for (const p of x.host.pages) for (const n of p.findAll((k: any) => k.type === 'TEXT')) if (n.fontName.family !== 'Brand Sans') n._own.fontName = { ...n.fontName, family: 'Brand Sans' }; };
  const away = file();
  branded(away);
  refuseAll(away);
  const a = await draw(away);
  ok(a.drawn && seen(one(away)).includes(want.footer) && walk(one(away)).filter((n) => n.type === 'TEXT').every((n) => n.fontName.family === 'Inter'),
    `#4882 font lacked, parts not yet built: drawn in Inter (${JSON.stringify(a)})`);
  const later = file();
  await draw(later);
  one(later).remove();
  branded(later);
  refuseAll(later);
  const l = await draw(later).catch((e: Error) => ({ drawn: false, fontMisses: [e.message] }));
  ok(l.drawn && !instances(one(later)).length && words.every((w) => seen(one(later)).join('\n').includes(w!.split('\n')[0])) && l.fontMisses.length > 0 && eq(await due(later), { state: 'current' }),
    `#4882 font lacked, parts already there: drawn without them, the font named (${l.fontMisses.join('; ')})`);
}

/* ── cover ───────────────────────────────────────────────────────────────────────────────────────────── */
section('cover — no Cover page');
{
  const api = makeShim({}) as Record<string, any>;
  const root = { children: [pageOf('Components')] };
  ok(eq(await aboutDue(root), { state: 'no-cover' }), 'cover/due: no-cover');
  const o = await drawAbout(api as AboutApi, root, { updated: 'd' });
  ok(!o.drawn && o.skipped === 'the file has no Cover page. Run Update file — its first run sets the file up', `cover/not drawn, and why (${o.skipped})`);
  ok((await aboutDue({})) === undefined, 'cover/no page list: nothing read');
}

/** The components a plan nests or swaps to, which the file holds before the set is built (as `test-update-apply.ts`). */
const planComps = (n: { swapTarget?: string; nestTarget?: string; nestOverrides?: readonly { type: string; value: string }[]; children?: unknown[] }): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []),
  ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...((n.children ?? []) as (typeof n)[]).flatMap(planComps),
];

/* ── update ──────────────────────────────────────────────────────────────────────────────────────────── */
section('update — through a real Update in the component shim');
{
  const id = 'tag';
  const d = componentDefs.find((x) => x.id === id)!;
  const plans = figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
  const page = pageOf('↳ Tag');
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', 'space/999'])],
    styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => planComps(p.root))])],
    page: page as never, liveRoot: true, identities: true, scaleConstrained: true,
  }) as Record<string, any>;
  const built = await applyComponentPlan(plans, api as never);
  if (built.misses.length) throw new Error(`premise: ${id} built with misses: ${built.misses[0]}`);
  const cover = pageOf('Cover');
  const thumb = api.createFrame(); thumb.name = 'Thumbnail'; thumb.resize(1920, 1080); cover.appendChild(thumb); thumb.x = 0; thumb.y = 0;
  api.getFileThumbnailNodeAsync = async () => thumb;
  const pages = [cover, page];
  const host = { ...api, root: { ...api.root, get children() { return pages; },
    findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const targets = [{ def: id, plans }];
  const pre = await previewUpdate(host, targets);
  const v = previewVerdict(pre);
  ok(pre.about?.state === 'missing' && v.lines.includes('About this library: to draw on the Cover page.'), `update/dry run lists the frame (${v.lines.join(' | ')})`);
  ok(v.headline === 'Would draw About this library', `update/dry run headline: the frame as the only work reads as work (${v.headline})`);
  // Q498 B: the literal, not the constant, so a reworded line fails here too.
  ok(v.lines.includes('No version is saved first — only About this library changes, no set.'), `update/about only: the dry run says no version is saved (${v.lines.join(' | ')})`);
  ok(!tagged(cover).length && api._versions.length === 0, 'update/the check wrote nothing');
  // Hash: a frame drawn between the check and the confirm is a different file.
  const sneak = await previewUpdate(host, targets);
  await drawAbout(api as AboutApi, host.root as never, { updated: 'x' });
  const refused = await applyUpdate(host, api as never, targets, previewHashOf(sneak), { today: '2026-10-21' });
  ok(!!refused.refusedAll && api._versions.length === 0, `update/hash: the frame drawn since the check refuses the confirm (${refused.refusedAll})`);
  for (const n of tagged(cover)) (n.remove as () => void)();
  const pre2 = await previewUpdate(host, targets);
  const res = await applyUpdate(host, api as never, targets, previewHashOf(pre2), { today: '2026-10-21' });
  const fr = tagged(cover);
  ok(res.about?.drawn === true && fr.length === 1 && fr[0].x === 1960 && fr[0].y === 0, `update/drawn beside the thumbnail, read off the shim (${fr.length}, ${fr[0]?.x}, ${fr[0]?.y})`);
  ok(eq(api._versions, []) && !res.version, `update/about only: no version saved (${JSON.stringify(api._versions)})`);
  const shown = textsOf(fr[0]);
  ok(shown.includes('2026-10-21'), `update/the run's date on the canvas (${shown.slice(7, 9)})`);
  const verdict = applyVerdict(res);
  ok(verdict.headline === '✓ About this library drawn' && verdict.lines.includes('About this library: drawn on the Cover page.'), `update/verdict (${verdict.headline}; ${verdict.lines.join(' | ')})`);
  ok(verdict.lines.includes('No version saved first — only About this library changed, no set.') && !verdict.lines.some((l) => l.startsWith('Saved a version')), `update/about only: the run log says no version was saved (${verdict.lines.join(' | ')})`);
  ok(res.publish === undefined, `update/about only: no publish description, no set changed (${JSON.stringify(res.publish)})`);
  const again = await previewUpdate(host, targets);
  ok(again.about?.state === 'current' && !previewVerdict(again).lines.some((l) => l.startsWith('About this library')) && previewVerdict(again).headline === '✓ All sets up to date', `update/converges: the next check reads the frame current (${previewVerdict(again).headline})`);
  const idle = await applyUpdate(host, api as never, targets, previewHashOf(again), { today: '2026-10-22' });
  ok(api._versions.length === 0 && !idle.about && !idle.publish && tagged(cover).length === 1, 'update/nothing to do: no version, no redraw, no description');
  // A plan change: the set is updated, and the frame, current, is redrawn for the run's date (every Update that writes).
  const moved = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)); (q.root.children.find((c: { name: string }) => c.name === 'content').bound as Record<string, string>).itemSpacing = 'space/999'; return q; });
  const t2 = [{ def: id, plans: moved }];
  const pre3 = await previewUpdate(host, t2);
  const res3 = await applyUpdate(host, api as never, t2, previewHashOf(pre3), { today: '2026-10-23' });
  const fr3 = tagged(cover);
  ok(eq(api._versions, ['Saved before Prism3 updated tag']) && res3.version === 'Saved before Prism3 updated tag', `update/a run that changes a set still saves a version (${JSON.stringify(api._versions)})`);
  ok(!res3.aboutOnly && !applyVerdict(res3).lines.some((l) => l.startsWith('No version saved')), 'update/a run that changes a set: no "no version" line');
  ok(res3.about?.drawn && res3.about.replaced && fr3.length === 1 && textsOf(fr3[0]).includes('2026-10-23'),
    `update/redrawn by a run that changed a set, with its date (${JSON.stringify(api._versions)}; ${fr3.length})`);
  ok(typeof res3.publish === 'string' && !res3.publish.startsWith(res3.version!) && !res3.publish.startsWith(MARKER), `update/publish does not open with the version title (#2914) (${JSON.stringify(res3.publish)})`);
  ok(typeof res3.publish === 'string' && res3.publish.startsWith('Prism3 updated tag. Engine ') && res3.publish.includes('Token contract '), `update/publish names the set's run (${JSON.stringify(res3.publish)})`);
  // Q498 B's other side: a set change while the frame is also due still saves one version (Q7): the set in the title,
  // the frame in the description (#2828).
  for (const n of tagged(cover)) (n.remove as () => void)();
  const t4 = [{ def: id, plans }];
  const pre4 = await previewUpdate(host, t4);
  ok(!previewVerdict(pre4).lines.some((l) => l.startsWith('No version is saved')), `update/set change and frame due: the dry run promises a version (${previewVerdict(pre4).lines.join(' | ')})`);
  const res4 = await applyUpdate(host, api as never, t4, previewHashOf(pre4), { today: '2026-10-24' });
  ok(eq(api._versions.slice(1), ['Saved before Prism3 updated tag']) && / About this library\.$/.test(api._versionNotes[1]) && res4.about?.drawn && !res4.aboutOnly,
    `update/set change and frame due: still saves a version, naming both (${JSON.stringify(api._versions)}; ${JSON.stringify(api._versionNotes)})`);
  // #2882 (owner decision A): A SET'S RANGE STARTS AT ITS OWN STAMP. The About frame now records today's engine, so the
  // file's `from` alone crosses no release. Every member stamped as last written by 0.235.0, the set's range runs from
  // there: each `tag` item the bundled notes hold after 0.235.0, counted here from the index itself.
  const setNode = page.children.find((n) => n.type === 'COMPONENT_SET')!;
  for (const m of (setNode.children as Node[])) {
    const was = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, ['0.235.0', ...was.split('|').slice(1)].join('|'));
  }
  const pre5 = await previewUpdate(host, t2);
  const res5 = await applyUpdate(host, api as never, t2, previewHashOf(pre5), { today: '2026-10-25' });
  const want = (RELEASES as ReleaseIndex).releases.filter((r) => { const [x, y, z] = r.version.split('.').map(Number); return x > 0 || y > 235 || (y === 235 && z > 0); })
    .flatMap((r) => (r.items ?? []).filter((i) => i.area === 'figma' && i.component === 'tag')).length;
  const listed = (res5.publish ?? '').split('\n').filter((l) => l.startsWith('tag: ')).length;
  ok(eq(pre5.sets[0]?.engines, ['0.235.0']) && want > 0 && listed === want,
    `update/own stamp: the set's range starts at its members' 0.235.0, not the file's engine (${JSON.stringify(pre5.sets[0]?.engines)}; ${listed} of ${want} tag items; ${JSON.stringify(res5.publish)})`);
  // #4381 owner decision (2026-11-20): the real run's head names that start too. The file's own `from` is today's
  // engine, so before the decision the head named no "from" while the list ran from 0.235.0.
  ok(/^Prism3 updated tag\. Engine [^,]+, from 0\.235\.0\. Token contract /.test(res5.publish ?? ''),
    `update/head names the oldest start: a real Update's first line says "from 0.235.0" (${JSON.stringify((res5.publish ?? '').split('\n')[0])})`);
}

/* ── the index the plugin bundles ────────────────────────────────────────────────────────────────────── */
section('bundle — the release index carries the items the plugin reads');
{
  const ix = RELEASES as ReleaseIndex;
  const r = ix.releases.find((x) => x.version === '0.236.0');
  ok(!!r?.items && r.items.filter((i) => i.class === 'fix' && i.component === 'button').length === 1 && !r.items.some((i) => i.area === 'code'), 'bundle/0.236.0: fixes carried, code items left out');
}

console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
if (failed) process.exit(1);
