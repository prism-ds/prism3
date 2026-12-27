/**
 * A brand that already carries personality words keeps them, and every value they fill, with no control for them in
 * Studio (#6715). In Node, against the real store and engine.
 *
 *   npx tsx apps/studio/test-words-kept.ts
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The oracle is the same brand with no words and every value
 * "generous" and "bold" fill typed out here by hand, resolved by the engine: a brand with the words must resolve to
 * that theme. Keeping the words is read off the brand after the real persist, design.md and Reset paths.
 *
 * Mutations this fails by name: the web's persist dropping `personality` → `#6715 reload: the words are kept`; the
 * session dropping it on load → `#6715 a brand with words resolves as the same values written out`.
 */
import { brandTheme, toDesignMd, type BrandInput } from '@prism3/engine';
import * as store from './src/state/store';
import { BLANK_BRAND, validateDesignMd } from './src/state/start-input';
import { persistInput, restoreSession, type LocalStore } from './src/persist-local';
import { setDensity, setRadiusScale } from './src/state/shape-input';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

const WORDS = ['generous', 'bold'];
const KEPT = JSON.stringify(WORDS);
const words = (b: unknown): string => JSON.stringify((b as { personality?: string[] }).personality ?? null);
const withWords = (): BrandInput => ({ ...BLANK_BRAND(), personality: [...WORDS] }) as BrandInput;
/** What the two words fill, by hand (`TRAITS`, `packages/engine/vocabulary.ts`). */
const writtenOut = (): BrandInput => ({
  ...BLANK_BRAND(), density: 'spacious', radiusScale: 2, neutralEmphasis: 'strong',
  layout: { containerNarrow: 840 }, typography: { typeScale: 'expressive', displayCeiling: '3xl' },
}) as BrandInput;
/** The theme as data, without the notes, which say where each value came from. */
const drawn = (b: BrandInput): string => { const { notes: _n, ...t } = brandTheme(structuredClone(b)); return JSON.stringify(t); };

const load = (b: BrandInput): void => store.initSession(b, { kind: 'example', id: 'x' });
load(withWords());
ok(drawn(store.brandState) === drawn(writtenOut()), '#6715 a brand with words resolves as the same values written out');
ok(drawn(store.brandState) !== drawn(BLANK_BRAND()), '#6715 premise: the words change the theme');

const mem = new Map<string, string>();
const disk: LocalStore = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) };
persistInput(disk, store.brandState, { origin: { kind: 'file' }, baseline: structuredClone(store.brandState) });
const back = restoreSession(disk);
ok(!!back && 'input' in back && words(back.input) === KEPT, `#6715 reload: the words are kept (${back && 'input' in back ? words(back.input) : 'nothing restored'})`);

const md = validateDesignMd(toDesignMd(structuredClone(store.brandState)));
ok('input' in md && words(md.input) === KEPT, `#6715 design.md, exported and imported: the words are kept (${'input' in md ? words(md.input) : md.error.text})`);
ok('input' in md && drawn(md.input) === drawn(writtenOut()), '#6715 design.md, exported and imported: the same theme');

// Every setting the words fill, picked by hand: the words stay in the file and fill nothing.
load(withWords());
setDensity('light', 'compact');
setRadiusScale('light', 0.5);
for (const [path, v] of [['neutralEmphasis', 'subtle'], ['layout.containerNarrow', 720], ['typography.typeScale', 'compact'], ['typography.displayCeiling', 'lg']] as const) store.setPath(store.brandState, path, v);
store.rebuild();
const picked = brandTheme(structuredClone(store.brandState)).notes.filter((n) => n.startsWith('personality'));
ok(words(store.brandState) === KEPT, `#6715 every filled setting picked by hand: the words stay in the brand (${words(store.brandState)})`);
ok(picked.length === 2 && picked.every((n) => n.includes('nothing to fill')), `#6715 every filled setting picked by hand: the words fill nothing (${picked.join(' | ')})`);

// Reset goes back to the saved brand, words and all.
store.resetToSaved(withWords(), 'x');
ok(words(store.brandState) === KEPT && drawn(store.brandState) === drawn(writtenOut()), `#6715 Reset: the saved brand's words and values are back (${words(store.brandState)})`);

console.log(`\n${executed - failed}/${executed} words-kept assertions passed.`);
if (failed) process.exit(1);
