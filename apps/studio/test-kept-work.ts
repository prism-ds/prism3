/**
 * What the panel offers of the work an earlier session kept (Q5976.4.5), in Node.
 *
 *   npx tsx apps/studio/test-kept-work.ts
 *
 * EXPECTED is typed here: the sets offered, the strip's words, and what the edits count against once they are back.
 * Mutations that fail here BY NAME: a set the file already holds not dropped → `offer/in the file`; `sure` not read →
 * `words/another file`; the file's brand not compared → `words/changed since`.
 */
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { KEPT_COPY, offersOf, openable, type Offer } from './src/state/kept-work';
import { editCount } from './src/provenance';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const harbor = structuredClone((exampleBrands as Record<string, BrandInput>).harbor!);
const edited: BrandInput = { ...harbor, density: 'compact' };
const other: BrandInput = { ...harbor, density: 'spacious' };
const at = new Date(2026, 11, 22, 16, 10).getTime();
const brand = { input: edited, origin: { kind: 'file' }, baseline: harbor, held: harbor };
const one = (raw: object, holds: BrandInput | null = harbor): Offer | undefined => offersOf([{ at, file: 'Shop', sure: true, ...raw }], holds)[0];
const line = (raw: object, holds: BrandInput | null = harbor): string => KEPT_COPY.line(one(raw, holds)!, holds, 'Shop').replace(/\u202f/g, ' ');

ok(!!one({ brand }), 'offer/edits: edits the file does not hold are offered');
ok(!one({ brand }, edited), 'offer/in the file: edits the file holds by now are not');
ok(!!one({ brand, start: { paste: '---' } }, edited)?.start && !one({ brand, start: { paste: '---' } }, edited)?.brand, 'offer/in the file: what Start held with them still is');
ok(offersOf([null, 7, {}, { at, file: 'Shop', brand: { input: 7 } }], null).length === 0, 'offer/damaged: a set that is not one is left out');

ok(line({ brand }) === 'Theme edits from Dec 22, 4:10 PM are kept on this computer and not in this file.', `words/plain (${line({ brand })})`);
ok(line({ brand }, other).endsWith(' The file’s theme has changed since.'), `words/changed since (${line({ brand }, other)})`);
ok(line({ brand, sure: false, file: 'Blog' }).endsWith(' Made in “Blog”.'), `words/another file: its name is said (${line({ brand, sure: false, file: 'Blog' })})`);
ok(line({ brand, sure: false }).endsWith(' Another file named “Shop” may be where they were made.'), `words/another file: a file known only by its name says so (${line({ brand, sure: false })})`);
ok(line({ start: { paste: '---' } }) === 'A pasted design.md from Dec 22, 4:10 PM is kept on this computer and not in this file.', `words/one paste (${line({ start: { paste: '---' } })})`);
ok(line({ brand, start: { paste: '---', review: {} } }).startsWith('Theme edits, a pasted design.md and a file review’s choices from '), `words/all three (${line({ brand, start: { paste: '---', review: {} } })})`);

const back = openable(one({ brand }, other)!.brand!, other);
ok(back?.provenance.origin.kind === 'file' && editCount(back.input, back.provenance.baseline) === 1 && back.provenance.baseline.density === 'spacious', 'open/over the file: the edits count against what the file holds now, so Reset returns to it');
const fresh = openable({ ...one({ brand })!.brand!, origin: { kind: 'new' }, held: null }, null);
ok(fresh?.provenance.origin.kind === 'new' && editCount(fresh.input, fresh.provenance.baseline) === 1, 'open/no brand in the file: they count against what they were made on');
ok(openable({ ...one({ brand })!.brand!, input: { id: 'x' } as BrandInput }, harbor) === null, 'open/refused: a brand this build can\'t open is not opened');

console.log(`\n${executed - failed}/${executed} kept-work assertions passed.`);
process.exit(failed ? 1 : 0);
