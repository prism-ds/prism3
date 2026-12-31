/**
 * The docs site's component pages hold what the engine says, and only what a reader may see (#5983).
 *
 *   npx tsx apps/studio/test-docs-components.ts
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is `docs-data/components.mjs`. The oracles are the
 * engine's committed `components.ai.json`, read here; `SHOWN`, `WITHHELD` and `BUILDING_BLOCKS`, typed here and never read
 * from the subject's allow-list, so widening that list alone fails; and the brands on disk, any of which outside the three
 * typed in `HOSTED` may not be named.
 *
 * Mutations this fails by name: `triggerKeywords` added to `FIELDS.ai` → `button shows no withheld field`; a field dropped
 * from `FIELDS` → `button shows every field a reader may see, as the engine wrote it`; the `_` filter removed → `every
 * registered component but the building blocks has a page`; a field the engine adds → `every field the engine writes is
 * sorted into shown or withheld`; a fixture brand's id in a component's text → `no component page names a brand the site
 * doesn't host`.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentPages, componentPath } from './docs-data/components.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = join(REPO, 'packages/engine/out');

const HOSTED = ['aurora', 'harbor', 'prism3'];
const BUILDING_BLOCKS = ['_accordion-indicator', '_breadcrumb-separator', '_slider-thumb'];
/** Field paths, to the depth where a choice was made. A path covers everything under it. */
const SHOWN = ['id', 'name', 'aliases', 'category', 'status', 'inherits', 'summary', 'description', 'props', 'states', 'variants', 'contentModel',
  ...['role', 'wcag', 'focus', 'aria', 'keyboard'].map((k) => `accessibility.${k}`),
  ...['enter', 'exit', 'reduceMotion', 'patterns'].map((k) => `motion.${k}`),
  ...['labelPattern', 'metaphorRules', 'errorPattern', 'dialogPattern', 'emptyPattern'].map((k) => `content.${k}`),
  ...['usage', 'do', 'dont', 'implementation', 'contentGuidelines'].map((k) => `docs.${k}`),
  ...['primaryPurpose', 'whenToUse', 'avoidWhen', 'commonPartners'].map((k) => `ai.${k}`),
  ...['composesWith', 'alternativeTo', 'supersedes', 'supersededBy', 'replacesPatterns'].map((k) => `composition.${k}`)];
const WITHHELD = ['ai.triggerKeywords', 'ai.generationPriority', 'composition.planned', 'syncBoundary', 'rightToLeft'];

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

type Json = Record<string, unknown>;
const at = (o: Json, path: string): unknown => path.split('.').reduce<unknown>((x, k) => (x as Json | undefined)?.[k], o);
/** A record's field paths: one level into the objects whose keys are sorted one by one, and whole for the rest. */
const SPLIT = new Set([...SHOWN, ...WITHHELD].filter((p) => p.includes('.')).map((p) => p.split('.')[0]));
const paths = (o: Json): string[] => Object.entries(o).flatMap(([k, v]) => (SPLIT.has(k) ? Object.keys(v as Json).map((j) => `${k}.${j}`) : [k]));

const engine = JSON.parse(readFileSync(join(OUT, 'components/components.ai.json'), 'utf8')).components as Record<string, Json>;
const ids = Object.values(engine).map((c) => String(c.id));
const pages = componentPages() as { path: string; markdown: string; component: Json }[];

// The floor is 74 since #5629: the two flush icon button components it removed were among the 76.
ok(ids.length >= 74, `the engine registers ${ids.length} components (floor 74)`);
const want = ids.filter((id) => !BUILDING_BLOCKS.includes(id));
const got = pages.map((p) => String(p.component.id));
ok(JSON.stringify(got) === JSON.stringify(want), 'every registered component but the building blocks has a page, in the engine\'s order',
  `missing: ${want.filter((i) => !got.includes(i)).join(', ')}; extra: ${got.filter((i) => !want.includes(i)).join(', ')}`);
ok(BUILDING_BLOCKS.every((id) => ids.includes(id) && componentPath(id) === null) && componentPath('no-such-component') === null, 'a building block and an unknown id have no page address');

const unsorted = [...new Set(Object.values(engine).flatMap((c) => paths(c)))].filter((p) => !SHOWN.includes(p) && !WITHHELD.includes(p));
ok(unsorted.length === 0, 'every field the engine writes is sorted into shown or withheld', `not sorted: ${unsorted.join(', ')}`);

for (const { path, markdown, component } of pages) {
  const id = String(component.id);
  const source = Object.values(engine).find((c) => c.id === id) ?? {};
  ok(path === `components/${id}.html` && componentPath(id) === path, `${id}'s page is components/${id}.html`, `got ${path}`);
  const wrong = SHOWN.filter((p) => JSON.stringify(at(component, p)) !== JSON.stringify(at(source, p)));
  ok(wrong.length === 0, `${id} shows every field a reader may see, as the engine wrote it`, wrong.join(', '));
  const leaked = paths(component).filter((p) => !SHOWN.includes(p));
  ok(leaked.length === 0, `${id} shows no withheld field`, leaked.join(', '));
  ok(existsSync(markdown) && readFileSync(markdown, 'utf8').startsWith(`# ${String(source.name)}\n`), `${id}'s markdown is the engine's page for it`, markdown);
}

const brands = readdirSync(OUT).flatMap((f) => /^([\w-]+)\.ai\.json$/.exec(f)?.[1] ?? []);
const unhosted = brands.filter((b) => !HOSTED.includes(b));
ok(HOSTED.every((b) => brands.includes(b)) && unhosted.length >= 2, `out/ holds the hosted brands and ${unhosted.length} fixture brands (floor 2)`, brands.join(', '));
const named = pages.flatMap((p) => [JSON.stringify(p.component), readFileSync(p.markdown, 'utf8')].flatMap((t) => unhosted.filter((b) => t.toLowerCase().includes(b)).map((b) => `${p.path} names ${b}`)));
ok(named.length === 0, "no component page names a brand the site doesn't host", [...new Set(named)].join('; '));
const internal = pages.flatMap((p) => [JSON.stringify(p.component), readFileSync(p.markdown, 'utf8')].flatMap((t) => { const m = /figma\.com|prism ?2\b|#\d{3,}|\bQ-?[A-Z]*\d+ [A-E]\b/i.exec(t); return m ? [`${p.path}: ${m[0]}`] : []; }));
ok(internal.length === 0, 'no component page carries a private file link, an issue number or a decision number', internal.join('; '));

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
