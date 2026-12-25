/**
 * THE BUNDLED RELEASE INDEX IS BOUNDED BY WHAT THE PLUGIN READS (#5565, Q5565.4 A) — `slim-release-index.mjs`.
 *
 *   npx tsx apps/plugin/test-release-index-slim.ts
 *
 *   same/…    every reader (`aboutContent`, `whatChangedLines`, `lastChangedIn` at every engine, `publishDescription`
 *             for every set from every start) returns the same words on the slim index as on the full one.
 *   bound/…   what the readers never use cannot reach the bundle: token, highlight, kind, md and json bytes of an older
 *             release add nothing, and fifty such releases stay under a byte budget that does not grow with them.
 *   packed/…  the module the bundle carries (#2875) evaluates to the slim index, key for key, on the committed index and
 *             on one with reader summaries; a sentence several sets share is in it once.
 *   real/…    the committed index slims to well under its full size.
 *
 * INDEPENDENCE (docs/34): `same/` compares the readers' output on two inputs, the full committed index being the
 * reference; it is not derived from the slim function. `bound/` builds its own synthetic releases here.
 *
 * BY-NAME MUTATIONS (each proven red, then restored; the PR body lists them):
 *   - `slimReleaseIndex` returning the index unchanged → `bound/older tokens add nothing`, `bound/fifty releases`;
 *   - older releases losing their Figma fixes → `same/lastChangedIn …`;
 *   - the newest release losing its figma items → `same/whatChangedLines`;
 *   - the packed module's shared sentences read off the wrong table → `packed/the committed index`, `packed/summaries`;
 *   - `newTokens` dropped → `same/aboutContent`, `bound/the newest entry carries new tokens as names`.
 */
import { aboutContent, lastChangedIn, publishDescription, RELEASES, type ReleaseIndex } from './src/library-about';
import { whatChangedLines } from './src/release-summary';
import { packReleaseIndex, slimReleaseIndex } from './slim-release-index.mjs';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string) => console.log(`\n${s}`);
const eq = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const bytes = (o: unknown): number => JSON.stringify(o).length;

const full = RELEASES as unknown as ReleaseIndex;
const slim = slimReleaseIndex(full) as ReleaseIndex;
const versions = full.releases.map((r) => r.version);
const newest = versions[0];
const sets = [...new Set(full.releases.flatMap((r) => (r.items ?? []).map((i) => i.component).filter((c): c is string => !!c)))];

section('same: the readers return the same words');
ok(eq(aboutContent({ updated: '2026-01-01', engine: newest, ix: slim }), aboutContent({ updated: '2026-01-01', engine: newest, ix: full })), 'same/aboutContent at the newest engine');
ok(eq(whatChangedLines(sets, newest, slim as never), whatChangedLines(sets, newest, full as never)), 'same/whatChangedLines at the newest engine');
ok(whatChangedLines(sets, newest, full as never).length > 0, 'same/whatChangedLines is not vacuous');
let lastDiff = 0;
for (const v of versions) for (const s of sets) if (!eq(lastChangedIn(s, v, slim), lastChangedIn(s, v, full))) lastDiff++;
ok(lastDiff === 0, `same/lastChangedIn at every engine for every set (${sets.length} sets x ${versions.length} engines)`);
let pubDiff = 0;
for (const from of [null, ...versions]) for (const s of sets) {
  const o = { title: 't', sets: [s], from, engine: newest };
  if (publishDescription({ ...o, ix: slim }) !== publishDescription({ ...o, ix: full })) pubDiff++;
}
ok(pubDiff === 0, `same/publishDescription from every start for every set`);
ok(publishDescription({ title: 't', sets, from: versions[versions.length - 1], engine: newest, ix: slim }) === publishDescription({ title: 't', sets, from: versions[versions.length - 1], engine: newest, ix: full }), 'same/publishDescription for every set at once');

section('bound: what the readers never use is not bundled');
const junk = (n: number) => Array.from({ length: n }, (_, k) => ({ class: 'new', area: 'tokens', kind: 'token-added', text: `\`color.junk.${k}\` is a new token with a long sentence after its name.` }));
const rel = (v: string, extra: object[]) => ({
  version: v, from: '0.0.0', date: '2026-01-01', counts: { breaking: 0, new: 1, fix: 0 }, md: `${v}.md`, json: `${v}.json`,
  highlights: Array.from({ length: 200 }, (_, k) => ({ component: `c${k}`, class: 'new', text: `\`c${k}\` is a new component set.` })),
  items: [{ class: 'new', area: 'figma', kind: 'set-added', component: 'badge', text: '`badge` is a new component set, 4 variants.' }, ...extra],
});
const base = { note: 'n', releases: [rel('1.0.1', []), rel('1.0.0', [])] } as unknown as ReleaseIndex;
const heavy = { note: 'n', releases: [rel('1.0.1', []), rel('1.0.0', junk(500))] } as unknown as ReleaseIndex;
ok(eq(slimReleaseIndex(base).releases[1], slimReleaseIndex(heavy).releases[1]), 'bound/older tokens add nothing');
const many = { note: 'n', releases: Array.from({ length: 50 }, (_, k) => rel(`1.0.${50 - k}`, junk(500))) } as unknown as ReleaseIndex;
const older = (slimReleaseIndex(many) as ReleaseIndex).releases.slice(1);
ok(bytes(older) < 49 * 260, `bound/fifty releases: ${bytes(older)} B older entries, under ${49 * 260} B`);
ok(!JSON.stringify(older).includes('highlights') && !JSON.stringify(older).includes('"md"'), 'bound/no highlights, md or json on older entries');
const newestSlim = slimReleaseIndex(heavy).releases[0] as unknown as { highlights?: unknown; md: string };
ok(newestSlim.md === '1.0.1.md' && newestSlim.highlights === undefined, 'bound/the newest entry keeps md and not its highlights, which are its items');
const withTokens = { note: 'n', releases: [rel('1.0.1', junk(3))] } as unknown as ReleaseIndex;
ok(eq((slimReleaseIndex(withTokens).releases[0] as unknown as { newTokens: string[] }).newTokens, ['color.junk.0', 'color.junk.1', 'color.junk.2']), 'bound/the newest entry carries new tokens as names');
ok(!JSON.stringify(slimReleaseIndex(withTokens).releases[0].items).includes('color.junk'), 'bound/and not as items');

section('packed: the bundled module is the slim index');
// Evaluated as the bundle would run it, never read through the packer.
const run = async (src: string): Promise<unknown> => ((await import(`data:text/javascript,${encodeURIComponent(src)}`)) as { default: unknown }).default;
const packed = packReleaseIndex(slim) as string;
ok(eq(await run(packed), slim), 'packed/the committed index unpacks to the slim form, key for key');
{
  const said = 'Icons are 16, 18 and 20px at small, medium and large.';
  const summed = { note: 'n', releases: [{ version: '1.0.0', from: '0.9.0', date: '2026-01-01', counts: { breaking: 1, new: 0, fix: 3 }, md: '1.0.0.md', newTokens: [], items: [
    { class: 'breaking', area: 'tokens', kind: 'token-removed', text: '`color.x` is gone.' },
    { class: 'fix', area: 'figma', kind: 'set-summary', component: 'button', text: `\`button\`: ${said}` },
    { class: 'fix', area: 'figma', kind: 'set-summary', component: 'button-neutral', text: `\`button-neutral\`: ${said}` },
    { class: 'fix', area: 'figma', kind: 'set-rebuilt', component: 'tag', text: '`tag` builds differently.' },
  ] }] };
  const src = packReleaseIndex(summed) as string;
  ok(eq(await run(src), summed), 'packed/summaries: shared, single and token items all unpack as they were');
  ok(src.split(said).length === 2, 'packed/a sentence two sets share is written once');
}
ok(packed.length < bytes(slim) * 0.75, `packed/the committed index is ${packed.length} B packed, under 75% of its ${bytes(slim)} B slim form`);

section('real: the committed index');
console.log(`    full ${bytes(full)} B, slim ${bytes(slim)} B`);
ok(bytes(slim) < bytes(full) * 0.8, 'real/the slim form is under 80% of the full index');

if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);
