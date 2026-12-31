/**
 * What the panel offers of the work an earlier session kept (Q5976.4.5), in Node.
 *
 *   npx tsx apps/studio/test-kept-work.ts
 *
 * EXPECTED is typed here: the work offered, what the storage is told to hold, the strip's words, and what the edits count
 * against once they are back. Mutations that fail here BY NAME: work the file already holds still offered → `offer/in the
 * file`; the same let go when it isn't surely this file's → `offer/in another file`; Bring back letting the offer go →
 * `book/brought back`; `replaced` doing nothing → `book/undo load`; `offersOf` taking any `v` → `offer/another form`;
 * `stamp` leaving the time out → `offer/older copy`;
 * `sure` not read → `words/another file`; the file's brand not compared → `words/changed since`.
 */
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { createKeptBook, offersOf, openable, type KeptWork, type Offer } from './src/state/kept-work';
import { lineOf, message } from './src/state/messages';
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
const one = (raw: object): Offer | undefined => offersOf([{ v: 1, key: 'a', at, file: 'Shop', sure: true, ...raw }])[0];
/** A book that has heard `os`, over a file holding `holds`. */
const bookOf = (os: Offer[], holds: BrandInput | null = harbor, screen: BrandInput = harbor) => {
  const b = createKeptBook(); b.hear(os, 'me.');
  return { b, next: () => b.next(holds, screen)?.key ?? null, on: (x: BrandInput) => { screen = x; }, gone: () => b.state(null).gone.join() };
};
const line = (raw: object, holds: BrandInput | null = harbor): string => lineOf(message('kept-work', [one(raw)!, holds, 'Shop'])).replace(/\u202f/g, ' ');

const A = one({ brand })!, B = one({ brand: { ...brand, input: other }, key: 'b' })!;
ok(bookOf([A]).next() === 'a', 'offer/edits: edits the file does not hold are offered');
ok(bookOf([one({ brand: { ...brand, origin: { kind: 'new' }, held: null } })!], null).next() === 'a', 'offer/new file: a brand made in a file that holds no theme is offered');
{
  const k = bookOf([A], edited), u = bookOf([{ ...A, sure: false }], edited);
  ok(k.next() === null && k.gone() === 'a', 'offer/in the file: edits the file holds by now are finished with');
  ok(u.next() === null && u.gone() === '', 'offer/in another file: a file that only shares the name offers them no more, and leaves them kept');
  ok(bookOf([one({ brand, start: { paste: '---' } })!], edited).next() === 'a', 'offer/in the file: what Start held with them is still offered');
}
ok(offersOf([null, 7, {}, { ...A, v: 2 }, { ...A, brand: { input: 7 } }, { ...A, brand: { shape: 'newer' }, start: { paste: '---' } }]).length === 0, 'offer/another form: work this build can\'t read is not offered, so it is never answered');
ok(JSON.stringify(one({ brand: { ...brand, modesWere: { sale: ['promo'] } } })?.brand?.modesWere) === '{"sale":["promo"]}', '#5828 offer/mode names: a renamed mode\'s earlier names come back with the edits');
{
  const newer = { ...B, from: [`a@${at}`] };
  ok(bookOf([newer, A]).next() === 'b' && bookOf([newer, A]).gone() === 'a', 'offer/older copy: work brought back and kept again is offered once, and its older copy goes');
  // The window it was brought back from was still open, and saved again under the same key.
  const since = bookOf([{ ...A, at: at + 1 }, newer]);
  const first = since.next();
  since.b.discard(newer);
  ok(first === 'a' && since.gone() === 'b', 'offer/saved since: what the other window saved after that is offered as its own, and discarding the copy leaves it');
  const u = bookOf([newer, { ...A, sure: false }]);
  ok(u.next() === 'b' && u.gone() === '', 'offer/older copy: one that may be another file\'s only waits');
}
{
  const k = bookOf([A, B]);
  k.b.opened(A);
  ok(k.gone() === '' && k.b.state({ v: 1, at, file: 'Shop' } as KeptWork).own['me.']!.from!.join() === `a@${at}`, 'book/brought back: it stays kept, and the work on screen says where it comes from');
  ok(k.next() === 'b', 'book/brought back: the next offer is the next one');
  k.b.replaced();
  ok(k.next() === 'a' && k.gone() === '', 'book/undo load: another brand on screen puts it back on offer');
  k.b.opened(A); k.b.wrote(k.b.from());
  ok(k.gone() === 'a', 'book/written: Update file ends it');
}
{
  const k = bookOf([A, B]);
  k.b.discard(A);
  ok(k.b.discarded() === A && k.gone() === 'a', 'book/discard: it goes, and can be undone with another still waiting');
  k.b.undoDiscard();
  ok(k.gone() === '' && k.next() === 'a', 'book/discard: undone, it is offered again');
  k.b.later(A);
  ok(k.next() === 'b' && k.gone() === '', 'book/not now: it stays kept');
  const key = k.b.aside({ v: 1, at, file: 'Shop' } as KeptWork);
  const held = Object.keys(k.b.state(null).own).join();
  k.b.back(key);
  ok(held === key && key.startsWith('me.') && Object.keys(k.b.state(null).own).length === 0, 'book/set aside: work a Bring back replaces is kept under a key of its own, until it is back');
}

ok(line({ brand }) === 'You have work from Dec 22, 4:10 PM Theme edits are kept on this computer, not in this file.', `words/plain (${line({ brand })})`);
ok(line({ brand }, other).endsWith(' The file’s theme has changed since.'), `words/changed since (${line({ brand }, other)})`);
ok(line({ brand, sure: false, file: 'Blog' }).endsWith(' Made in “Blog”.'), `words/another file: its name is said (${line({ brand, sure: false, file: 'Blog' })})`);
ok(line({ brand, sure: false }).endsWith(' Another file named “Shop” may be where they were made.'), `words/another file: a file known only by its name says so (${line({ brand, sure: false })})`);
ok(line({ start: { paste: '---' } }) === 'You have work from Dec 22, 4:10 PM A pasted design.md is kept on this computer, not in this file.', `words/one paste (${line({ start: { paste: '---' } })})`);
ok(line({ brand, start: { paste: '---', review: {} } }).endsWith(' Theme edits, a pasted design.md and a file review’s choices are kept on this computer, not in this file.'), `words/all three (${line({ brand, start: { paste: '---', review: {} } })})`);

const back = openable(one({ brand })!.brand!, other);
ok(back?.provenance.origin.kind === 'file' && editCount(back.input, back.provenance.baseline) === 1 && back.provenance.baseline.density === 'spacious', 'open/over the file: the edits count against what the file holds now, so Reset returns to it');
const fresh = openable({ ...one({ brand })!.brand!, origin: { kind: 'new' }, held: null }, null);
ok(fresh?.provenance.origin.kind === 'new' && editCount(fresh.input, fresh.provenance.baseline) === 1, 'open/no brand in the file: they count against what they were made on');
ok(openable({ ...one({ brand })!.brand!, input: { id: 'x' } as BrandInput }, harbor) === null, 'open/refused: a brand this build can\'t open is not opened');

console.log(`\n${executed - failed}/${executed} kept-work assertions passed.`);
process.exit(failed ? 1 : 0);
