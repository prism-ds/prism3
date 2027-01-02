/**
 * The strip's messages, by id (#5484, "Messages, round three", step 1), no browser, no engine.
 *
 *   npx tsx apps/studio/test-messages.ts
 *
 * WHAT IT HOLDS: moving the words into one list changed none of them. TODAY is typed here, word for word as the strip
 * showed each message on `main` at 09ba11f2, but the families that have moved to the card, whose words are round one's
 * DRAFT (#5484 step 7: a brand that can't be opened, a refused change, saving, kept work, and a brand updated as it loads): its line, its Details, and its buttons with their hooks, in order.
 * INDEPENDENCE (docs/34): nothing here is built with `lineOf`'s parts or read from the list; `lineOf` is the one the strip
 * draws with. Mutations, each failing by name: a word changed in `MESSAGES` → that id; `lineOf` dropping the body → each
 * id with one; `act` numbering `dismiss` from 0 → `runs`; an id added to the list and not here → `every message`.
 */
import type { Offer } from './src/state/kept-work';
import { lineOf, message, MESSAGES, type Message, type MessageId } from './src/state/messages';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const J = JSON.stringify;
const noop = (): void => {};
const FILE_LINE = "This file’s brand couldn’t be opened Update file and Clean up are off, so nothing in the file gets overwritten.";
const WHY = 'The first breakpoint must be 0px. This brand starts at 320px.';

const KEPT: Offer = { key: 'k', at: new Date(2026, 11, 22, 16, 10).getTime(), file: 'Shop', sure: true, start: { paste: '---' } } as unknown as Offer;
const KEPT_30 = 'Prism3 keeps work that isn’t in the file for 30 days, on this computer only.';

/** What each message is, its line, its Details and its buttons, as they stood before the list. */
const TODAY: readonly (readonly [label: string, m: Message, level: string, line: string, detail: string | null, buttons: readonly (readonly [string, string])[]])[] = [
  ['file-brand-refused', message('file-brand-refused', [WHY], noop, noop), 'banner danger', FILE_LINE, WHY, [['Go to Start', 'file-brand-start']]],
  ['file-brand-unreadable', message('file-brand-unreadable', ['It is damaged.'], noop, noop), 'banner danger', FILE_LINE, 'It is damaged.', [['Go to Start', 'file-brand-start']]],
  ['other-tab-saved', message('other-tab-saved', [], noop, noop), 'banner warning', 'This brand is open in another tab The other tab has newer changes, so this tab has stopped saving.', null,
    [['Open the newer brand', 'saving-open-other'], ['Keep this one', 'saving-keep-this']]],
  ['change-refused', message('change-refused', [WHY], noop, noop), 'banner warning', 'That change wasn’t applied The first breakpoint has to be 0px. You’re seeing your last working theme.', WHY, []],
  ['first-breakpoint-refused', message('first-breakpoint-refused', [WHY], noop, noop), 'banner warning', 'That change wasn’t applied The first breakpoint has to be 0px. You’re seeing your last working theme.', WHY,
    [['Add a 0px breakpoint', 'error-fix']]],
  ['not-saving', message('not-saving', [], noop, noop), 'banner warning', 'Your edits aren’t being saved This browser is blocking storage, or it is full. Download a copy to keep your work.', null, [['Download design.md', 'saving-download']]],
  ['replace-brand, with edits', message('replace-brand', ['this file’s brand', 'the prism3 example', 'Prism3'], noop, noop), 'confirm warning', 'Replace the current brand with this file’s brand? Your edits to the prism3 example are not saved anywhere else.', null,
    [['Replace brand', 'overwrite-replace'], ['Cancel', 'overwrite-cancel']]],
  ['replace-brand, with none', message('replace-brand', ['a new brand', null, 'Prism3'], noop, noop), 'confirm warning', 'Replace the current brand with a new brand? Undo load brings Prism3 back until your next edit.', null,
    [['Replace brand', 'overwrite-replace'], ['Cancel', 'overwrite-cancel']]],
  ['replace-brand, the file’s brand with none', message('replace-brand', ['this file’s brand', null, 'Prism3'], noop, noop), 'confirm warning', 'Replace the current brand with this file’s brand? Undo load brings Prism3 back until your next edit.', null,
    [['Replace brand', 'overwrite-replace'], ['Cancel', 'overwrite-cancel']]],
  ['file-brand-held', message('file-brand-held', [], noop, noop), 'banner info', 'This file has its own brand You chose another first, so yours is on screen.', null, [["Open the file’s brand", 'error-fix']]],
  ['file-brand-moved', message('file-brand-moved', [], noop), 'banner warning', 'This file\'s brand changed. Yours is still on screen.', null, [['Load the file’s brand', 'file-brand-load']]],
  ['file-brand-first', message('file-brand-first', [], noop), 'banner warning', 'This file has a brand now.', null, [['Load the file’s brand', 'file-brand-load']]],
  ['file-brand-moved-unread, with no brand chosen', message('file-brand-moved-unread', [true]), 'banner info', 'This file has a brand now. This version of Prism3 can\'t read it, so it can\'t be loaded here.', null, []],
  ['file-brand-moved-unread', message('file-brand-moved-unread', []), 'banner info', 'This file\'s brand changed. This version of Prism3 can\'t read it, so it can\'t be loaded here.', null, []],
  ['agent-brand-set', message('agent-brand-set', ['Harbor']), 'banner info', 'Your agent set up this file with Harbor.', null, []],
  ['agent-brand-waits', message('agent-brand-waits', ['Harbor'], noop), 'banner info', 'Your agent set up this file with Harbor.', null, [['Open the file’s brand', 'agent-brand-open']]],
  ['agent-brand-replaced', message('agent-brand-replaced', ['Harbor', 'Aurora'], noop), 'banner info', 'Your agent’s brand replaced Aurora This file now has Harbor. You had picked Aurora here and not added it to the file.', null, [['Bring Aurora back', 'agent-brand-back']]],
  ['file-set-up', message('file-set-up', ['Harbor'], noop), 'banner info', 'This file is set up with Harbor.', null, [['See what’s in this file', 'file-summary-open']]],
  ['file-brand-updated', message('file-brand-updated', [['One.', 'Two.']], noop, noop), 'banner info', 'This file’s brand was updated for this version Details lists what changed. Update file saves the change to the file.', 'One.\nTwo.', [['Dismiss', 'restore-migrated-close']]],
  ['file-brand-updated, with a name moved', message('file-brand-updated', [['One.'], true], noop, noop), 'banner warning', 'This file’s brand was updated for this version Some names or settings are different now. Details lists them. Update file saves the change to the file.', 'One.', [['Dismiss', 'restore-migrated-close']]],
  ['imported-brand-updated', message('imported-brand-updated', [['One.']], noop), 'banner info', 'Your design.md was updated for this version Details lists what changed.', 'One.', []],
  ['imported-brand-updated, to look at', message('imported-brand-updated', [['One.'], true], noop), 'banner warning', 'Your design.md was updated for this version Some names or settings are different now. Details lists them.', 'One.', []],
  ['saved-brand-updated', message('saved-brand-updated', [['One.', 'Two.']], noop, noop), 'banner info', 'Your saved brand was updated for this version Details lists what changed.', 'One.\nTwo.', [['Dismiss', 'restore-migrated-close']]],
  ['saved-brand-updated, not written back', message('saved-brand-updated', [['One.'], false, false], noop, noop), 'banner info', 'Your saved brand was updated for this version Details lists what changed. Your next edit saves the change in this browser.', 'One.', [['Dismiss', 'restore-migrated-close']]],
  ['work-not-kept', message('work-not-kept', [], noop), 'banner warning', 'This computer isn’t keeping your unsaved work Update the file, or download design.md, before you close Prism3.', null, [['Download design.md', 'kept-download']]],
  ['work-not-kept, on a first run', message('work-not-kept', [], undefined), 'banner warning', 'This computer isn’t keeping your unsaved work Update the file, or download design.md, before you close Prism3.', null, []],
  ['review-not-kept', message('review-not-kept', [], noop), 'banner warning', 'This file review is too large to keep on this computer Finish it, or export the draft, before you close Prism3.', null, [['Go to Start', 'review-start']]],
  ['kept-work', message('kept-work', [KEPT, null, 'Shop'], noop, noop, undefined), 'banner info', 'You have work from Dec 22, 4:10 PM A pasted design.md is kept on this computer, not in this file.', KEPT_30, [['Bring back', 'kept-open'], ['Discard', 'kept-drop']]],
  ['kept-work, from another file', message('kept-work', [{ ...KEPT, sure: false, file: 'Blog' }, null, 'Shop'], noop, undefined, noop), 'banner info', 'You have work from Dec 22, 4:10 PM A pasted design.md is kept on this computer, not in this file. Made in “Blog”.', KEPT_30,
    [['Bring back', 'kept-open'], ['Not now', 'kept-later']]],
  ['kept-work-cant-open', message('kept-work-cant-open', [KEPT], noop, noop, undefined), 'banner warning', 'This version of Prism3 can’t open your work from Dec 22, 4:10 PM Download it as design.md to keep it.', KEPT_30, [['Download design.md', 'kept-download'], ['Discard', 'kept-drop']]],
  ['kept-work-discarded', message('kept-work-discarded', [KEPT], noop, noop), 'banner info', 'Discarded your work from Dec 22, 4:10 PM Undo brings it back.', null, [['Undo', 'kept-undo'], ['Dismiss', 'kept-close']]],
  ['kept-work-unread', message('kept-work-unread', [], noop), 'banner warning', 'Prism3 couldn’t read the work kept on this computer It is still there. Close Prism3 and open it again.', null, [['Dismiss', 'kept-close']]],
  ['reset-gradients', message('reset-gradients', [['dawn']], noop, noop), 'banner warning', 'Reset changed a color to primary in a gradient you turned off The saved brand doesn’t have a matching color. Undo reset brings it back until your next edit.', 'dawn', [['Undo reset', 'reset-gradients-undo'], ['Dismiss', 'reset-gradients-close']]],
  ['reset-gradients, two', message('reset-gradients', [['dawn', 'dusk']], noop, noop), 'banner warning', 'Reset changed a color to primary in 2 gradients you turned off The saved brand doesn’t have a matching color. Undo reset brings it back until your next edit.', 'dawn, dusk', [['Undo reset', 'reset-gradients-undo'], ['Dismiss', 'reset-gradients-close']]],
  // How Update file ends, and any other write, until its result is seen (#5484 step 8).
  ['run-failed', message('run-failed', [false, 'Stopped at Tag'], noop), 'banner warning', 'Update file didn’t finish Stopped at Tag. The result says why.', null, [['See the result', 'run-see']]],
  ['run-failed, Docs', message('run-failed', [true, '1 set wasn’t added'], noop), 'banner warning', 'Docs didn’t finish 1 set wasn’t added. The result says why.', null, [['See the result', 'run-see']]],
  ['run-look', message('run-look', [false, false, 0], noop), 'banner warning', 'Update file finished, with something to look at The result lists what to check.', null, [['See the result', 'run-see']]],
  ['run-look, stopped, edits kept', message('run-look', [false, true, 2], noop), 'banner warning', 'Update file stopped, as you asked, with something to look at 2 of your edits were kept. The result lists what to check.', null, [['See the result', 'run-see']]],
  ['write-failed', message('write-failed', ['Clean up', false, true], noop), 'banner warning', 'Clean up didn’t finish History says why.', null, [['Open History', 'write-see']]],
  ['write-failed, an agent’s, with a warning', message('write-failed', ['Style guides', true, false], noop), 'banner warning', 'Your agent’s run: Style guides finished with a warning History says why.', null, [['Open History', 'write-see']]],
  // The panel's toasts (#5866), as `toast.say` was given them on `main`.
  ['run-finished', message('run-finished', ['File updated', 3, '0:48']), 'toast success', 'File updated · 3 sets · 0:48', null, []],
  ['run-finished, one set', message('run-finished', ['File updated', 1, '0:48']), 'toast success', 'File updated · 1 set · 0:48', null, []],
  ['run-finished, with no set', message('run-finished', ['Theme applied', 0, '0:48']), 'toast success', 'Theme applied · 0:48', null, []],
  ['run-finished, with edits kept', message('run-finished', ['File updated', 3, '0:48', 2]), 'toast success', 'File updated · 3 sets · 2 edits kept · 0:48', null, []],
  ['run-stopped', message('run-stopped', ['Button', '1 of 3 updated']), 'toast info', 'Stopped after Button, as you asked · 1 of 3 updated', null, []],
  ['write-finished', message('write-finished', ['Specs']), 'toast success', 'Specs finished.', null, []],
  ['write-stopped', message('write-stopped', ['Specs']), 'toast info', 'Specs stopped, as you asked.', null, []],
];

console.log('\n1. Each message says what it said before the list');
for (const [label, m, level, line, detail, buttons] of TODAY) {
  const drawn = [`${m.type} ${m.level}`, lineOf(m).replace(/\u202f/g, ' '), m.detail, [...m.actions, ...(m.dismiss ? [m.dismiss] : [])].map((b) => [b.label, b.hook])];
  ok(J(drawn) === J([level, line, detail, buttons]), `#5484 ${label}: the same words, details and buttons (${J(drawn)})`);
}
// The web's saved brand, put on its card by `entry.ts`.
for (const [why, lines] of [
  ['No primary color.', ["Your saved brand couldn’t be opened", 'No primary color.', 'Studio started without it. Choosing a brand replaces it.']],
  [null, ["Your saved brand couldn’t be opened", 'It’s damaged, or another version of Studio saved it.', 'Studio started without it. Choosing a brand replaces it.']],
] as const) {
  const m = message('saved-brand-refused', [why], noop, noop);
  ok(J([m.title, m.detail, m.body]) === J(lines) && J(m.actions.map((b) => [b.label, b.hook])) === J([['Export saved brand', 'refused-brand-export'], ['Clear it', 'refused-brand-clear']]) && m.level === 'danger',
    `#5484 saved-brand-refused, ${why ? 'refused' : 'damaged'}: its title, Details and sentence, and two buttons (${J([m.title, m.detail, m.body])})`);
}

console.log('\n2. The list');
const held = new Set([...TODAY.map(([, m]) => m.id), 'saved-brand-refused']);
ok(Object.keys(MESSAGES).every((id) => held.has(id as MessageId)), `#5484 every message in the list is held here (${Object.keys(MESSAGES).filter((id) => !held.has(id as MessageId)).join(', ') || 'none missing'})`);
const pressed: string[] = [];
const m = message('replace-brand', ['a', null, 'b'], () => pressed.push('replace'), () => pressed.push('cancel'));
m.actions[0].run(); m.dismiss!.run();
ok(J(pressed) === '["replace","cancel"]', `#5484 runs: the buttons run what they were given, in the list's order, the dismissing one last (${J(pressed)})`);

console.log(`\n${executed - failed}/${executed} message assertions passed.`);
if (failed) process.exit(1);
