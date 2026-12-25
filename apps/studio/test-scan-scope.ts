/**
 * The scope control's decisions (#5563): which choice stands, and what each says it will read.
 *
 *   npx tsx apps/studio/test-scan-scope.ts
 *
 * INDEPENDENCE (docs/34). The canvas states and the words expected of each are typed here. The control on screen is held by
 * `test:chrome` section 2075, and the host's side by `apps/plugin/test-scan-scope.ts`.
 *
 * Mutations this fails by name (`state/scan-scope.ts`): `scopeOf` returning 'file' when nothing is picked → `default/…`;
 * 'selection' kept with nothing selected → `default/nothing selected …`; the frame count read from the listed frames →
 * `says/a page counts every frame …`.
 */
import { SCOPE_COPY, SCOPE_READS, canScan, scopeDetail, scopeOf, type ScanScope } from './src/state/scan-scope';

let failed = 0;
let executed = 0;
const eq = (a: unknown, b: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(a) === JSON.stringify(b)) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}\n      got: ${JSON.stringify(a)}`); }
};
const at = (count: number, frames: boolean, first: string | null, more: Partial<ScanScope> = {}): ScanScope =>
  ({ pages: 6, page: 'Checkout', frames: [], frameCount: 1240, selection: { count, frames, first, ids: [] }, ...more });

eq(scopeOf(null, at(1, true, 'Cart')), 'selection', '#5563 default/something selected: Selection');
eq(scopeOf(null, at(0, false, null)), 'page', '#5563 default/nothing selected: This page, never Whole file');
eq(scopeOf('selection', at(0, false, null)), 'page', '#5563 default/Selection was picked and the selection went: This page');
eq([scopeOf('page', at(1, true, 'Cart')), scopeOf('file', at(1, true, 'Cart'))], ['page', 'file'], '#5563 default/a picked page or file stands while the selection moves');
// Q-FR2 A: Start offers the scan only when there is something to read.
eq([canScan(null), canScan(at(0, false, null, { pages: 1, frameCount: 0 }))], [null, false], '#5484 offered/not known before the host answers, and not in an empty file');
eq([canScan(at(0, false, null, { pages: 1 })), canScan(at(1, false, 'Icon', { pages: 1, frameCount: 0 })), canScan(at(0, false, null, { pages: 2, frameCount: 0 }))], [true, true, true], '#5484 offered/with a frame, a loose layer selected, or another page that may hold some');
eq(scopeOf(null, null), 'selection', '#5563 default/before the host answers: Selection, which reads the page when nothing is selected');
eq(SCOPE_READS, { selection: { from: 'selection' }, page: { from: 'current-page' }, file: { from: 'whole-file' } }, '#5563 reads/each choice asks for its own scope');
eq(scopeDetail('selection', at(1, true, 'Checkout / Cart')), 'Checkout / Cart · 1 frame', '#5563 says/one frame, by name');
eq(scopeDetail('selection', at(3, true, 'Cart')), 'Cart and 2 more · 3 frames', '#5563 says/several frames');
eq(scopeDetail('selection', at(1, false, 'Label')), 'Label · 1 layer', '#5563 says/a layer is not called a frame');
eq(scopeDetail('selection', at(0, false, null)), SCOPE_COPY.nothing, '#5563 says/nothing selected, and what to do');
eq(scopeDetail('selection', at(0, false, null, { frameCount: 0 })), SCOPE_COPY.nothingNoFrames, '#5563 says/nothing selected on a page with no frame to pick');
eq(scopeDetail('page', at(0, false, null)), 'Checkout · 1,240 top-level frames', '#5563 says/a page counts every frame, not only the listed ones');
eq(scopeDetail('file', at(0, false, null, { pages: 1 })), '1 page, read one at a time. It can be stopped.', '#5563 says/the whole file by its pages');

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
