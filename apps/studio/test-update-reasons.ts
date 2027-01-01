/**
 * #6824 — EVERY REASON THE PLUGIN CAN GIVE FOR LEAVING A SET HAS WORDS IN STUDIO. The plugin keeps them in one list
 * (`apps/plugin/src/update-reasons.ts`), and its check takes no sentence from anywhere else, so this reads that list itself.
 *
 *   npx tsx apps/studio/test-update-reasons.ts
 *
 * INDEPENDENCE (docs/34): what is filled into each reason, and what the row must then say, are typed here.
 *
 * Mutations this fails by name:
 *   · a reason added to the list with no words in `blockedWhy` → `words/every reason`; one added with no arm here → `words/listed`;
 *   · a reason reworded in the plugin → `words/every reason` or `words/says`; a step dropped → `words/a step`.
 */
import { WHY } from '../plugin/src/update-reasons';
import { blockedReason, blockedWhy } from './src/state/update-file';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

/** Each reason, filled in as the plugin would, and words its row must hold. */
const FAULT = 'The fault is Prism3’s';
const CASES: { [K in keyof typeof WHY]: [Parameters<(typeof WHY)[K]>, string] } = {
  ownAxis: [['mine'], 'a variant property named "mine" that Prism3 didn’t make'], renamedAxis: [['chosen', 'selection'], '"chosen", and Prism3’s own "selection" is missing'],
  twin: [['label'], 'a property named "label" that Prism3 didn’t make'], ownProperty: [['label'], 'needs a property named "label"'],
  sameCoordinate: [[2, 'selection=on, size=small', '1:2, 1:3'], '2 variants share one name, selection=on, size=small.'], unlikeAxes: [['[size] vs [size,state]'], 'don’t all have the same properties'],
  noDefinitions: [[], 'Figma can’t read its properties'], collapse: [[], 'would merge variants into one'], unstamped: [[2, 'a; b'], '2 variants not built by Prism3'],
  renameClash: [['size=a', 'size=b'], 'enaming size=a would clash with size=b'], sameName: [[2, 'Popover'], '2 sets in this file are named Popover'],
  notPrism3s: [['button-rtl'], 'didn’t build the set named button-rtl'], changed: [[], 'It changed in the file since the check'], breaksMore: [[], 'would break more in files that use this library'], theme: [[], 'no Arabic type yet'],
  earlier: [['nav-item'], 'nests Nav item, which this file holds as an earlier component'], absent: [['icon/close', 'icon'], 'needs Icon, which this file doesn’t have'],
  variables: [[2, 'a, b'], 'needs 2 variables'], textStyles: [[1, 'Body/md'], 'a text style this file doesn’t have: Body/md'], effectStyles: [[2, 'a, b'], 'effect styles this file doesn’t have: a, b'],
  swaps: [[1, 'icon/close'], 'swaps to Icon'], fonts: [['Inter Bold'], 'fonts won’t load: Inter Bold'], partOff: [['old-button'], 'Old button is part of it now'],
  unread: [[new Error('no')], 'couldn’t read it (Error: no)'], unreadIn: [['"Tag usage"', new Error('no')], 'waits for "Tag usage"'], losesBanners: [['"Tag usage"'], 'on the banners in "Tag usage"'],
  losesWords: [['message', 'Status message'], 'removes the property "message"'],
  losesToasts: [['the page Samples (2)'], 'on the toasts in the page Samples (2)'],
  losesItems: [['list: type=ordered'], 'on the items in list: type=ordered'], losesLines: [[1, '"Tag usage"'], 'lines on a sheet edited by hand: "Tag usage"'],
  notCoordinate: [['x'], FAULT], contradicts: [['x'], FAULT], ledger: [['x'], FAULT], noPlan: [[new Error('x')], FAULT],
};
const nameOf = (id: string): string => id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, ' ');
const lineOf = (k: keyof typeof WHY): string => (WHY[k] as (...a: unknown[]) => string)(...((CASES[k]?.[0] ?? ['x', 'x', 'x']) as unknown[]));
const all = Object.keys(WHY) as (keyof typeof WHY)[];
const unlisted = [...all.filter((k) => !(k in CASES)), ...Object.keys(CASES).filter((k) => !(k in WHY))];
ok(all.length === 34 && !unlisted.length, `words/listed: each of the plugin's ${all.length} reasons has its words typed here (${unlisted.join(', ') || 'all'})`);
const wordless = all.filter((k) => /doesn’t recognize/.test(blockedWhy(lineOf(k), nameOf).why));
ok(!wordless.length, `words/every reason: Studio has words for every reason the plugin gives (${wordless.join(', ') || 'all'})`);
const wrong = all.filter((k) => k in CASES && !blockedReason([lineOf(k)], false, nameOf).includes(CASES[k][1]));
ok(!wrong.length, `words/says: each row names what the plugin named (${wrong.map((k) => `${k}: ${blockedReason([lineOf(k)], false, nameOf)}`).join(' | ') || 'all'})`);
// A person is told what to do, wherever there is something to do. `collapse` has none (D3721.4), and an unread set says why alone.
const stuck = all.filter((k) => !blockedWhy(lineOf(k), nameOf).next);
ok(stuck.sort().join() === 'collapse,unread,unreadIn', `words/a step: every other reason says what clears it (none for ${stuck.join(', ')})`);
ok(/doesn’t recognize/.test(blockedWhy('something new', nameOf).why), 'words/control: a sentence that is not on the list still reads as not recognized');
console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
