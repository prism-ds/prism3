/**
 * EVERY MESSAGE THE STRIP CAN SHOW, BY ID (#5484, "Messages, round three", step 1). One type for a message, one list. The
 * words, the level and the buttons' names are here; `main.ts` picks which message shows and what its buttons do, and the
 * strip draws it (`shell/notices.ts`, and `entry.ts` for the saved brand the engine refused).
 *
 * NOTHING ON SCREEN CHANGED WITH THIS FILE. The words are the ones each message had, still DRAFT where they were. The strip
 * draws `title` and `body` as one line and draws no level yet: the card (step 4) reads both. The new words come later, one
 * family a PR.
 *
 * Pure: no DOM, no store.
 */
import type { BrandInput } from '@prism3/engine';
import type { MessageLevel } from '../../../plugin/src/notices';
import { keptWords, when, type Offer } from './kept-work';
import { SAVE_FIRST } from './leave-guard';

/** `banner`: about the whole brand or file, and it lasts. `confirm`: asked before something is replaced. `toast`: a run that
 *  ended, said for six seconds (`shell/toast.ts`). */
export type MessageType = 'banner' | 'confirm' | 'toast';
type Button = { readonly label: string; /** The button's `data-p3`. */ readonly hook: string };
type Words = { readonly title: string; readonly body?: string; /** Technical text, behind Details. */ readonly detail?: string | null;
  /** The closing button's name, where it depends on what is said. */ readonly dismiss?: string;
  /** The first button's name, the same way. */ readonly act?: string };
type Entry = { readonly type: MessageType; readonly level: MessageLevel;
  readonly say: (...args: any[]) => Words;
  /** Up to two. */
  readonly actions?: readonly [Button] | readonly [Button, Button];
  /** The button that puts it away. Absent, it stays until it is no longer true. */
  readonly dismiss?: Button;
  /** #6310 (Q-SA1 B, the owner, 2026-12-31): an Info card whose button is the way on, so it doesn't go by itself. */
  readonly stays?: true };
const list = <T extends Record<string, Entry>>(all: T): T => all;

/** #5484 step 7, DRAFT: the file's brand, refused by the engine or unreadable to the host. `why` is written for whoever edits the
 *  design.md, or is the host's own, so it sits behind Details (Q-MS2 A). */
const FILE_BRAND = (why: string): Words => ({ title: "This file's brand couldn't be opened", body: 'Update file and Clean up are off, so nothing in the file gets overwritten.', detail: why });
const TO_START: readonly [Button] = [{ label: 'Go to Start', hook: 'file-brand-start' }];
/** #5484 step 7, DRAFT: why a change was refused, in plain words, by what the refusal says. The common ones only (Q-MS2 A): any
 *  other is in Details alone. Studio's own sentence about the contrast floor is plain already (`floor-refusal.ts`). */
const PLAIN: readonly (readonly [RegExp, string])[] = [
  [/too far from the palette's hue/, 'That color is too different from the palette it was added to. Add it as its own palette instead.'],
  [/ both land on step /, 'Two colors in one palette are too close in lightness. Keep one, or make one lighter or darker.'],
  [/would run out of order|non-monotonic lightness/, 'That color breaks the palette’s order from light to dark. Make it lighter or darker.'],
  [/is closest to (?:black|white) /, 'That color is too close to black or white for a palette.'],
  [/ is outside sRGB;/, 'That color is too vivid for a screen to show. Make it less vivid.'],
  [/a palette takes at most/, 'One palette can’t take that many added colors. Remove one, or make it its own palette.'],
  [/lands on step 500, which must read/, 'That color can’t be read on both white and black, as the palette’s middle shade has to be. Make it lighter or darker.'],
  [/ has no \d+ weight/, 'That font doesn’t come in a weight this brand uses. Choose another font or weight.'],
  [/at most seven breakpoints/, 'A brand can have seven breakpoints at most. Remove one.'],
  [/first breakpoint must be 0px/, 'The first breakpoint has to be 0px.'],
];
const plainOf = (why: string): string => /^The contrast floor has to match a page background in [^.]+\. Choose [\d, or]+ or return to Auto\.$/.test(why) ? why : PLAIN.find(([re]) => re.test(why))?.[1] ?? 'Details says why.';
const NOT_APPLIED = (why: string): Words => ({ title: 'That change wasn’t applied', body: `${plainOf(why)} You’re seeing your last working theme.`, detail: why });

const KEPT_FOR = 'Prism3 keeps work that isn’t in the file for 30 days, on this computer only.';
const dropOf = (o: Offer): string => (o.sure ? 'Discard' : 'Not now');
/** The file's brand, and work kept beside the file: the plugin's alone. The web hears no host, so its page carries none of these. A test, which has no
 *  host, holds them all. */
const fileMessages = () => list({
  /** #1989, #4222 (owner A): the engine's refusal is written for whoever edits the design.md, so it sits behind Details. */
  'file-brand-refused': { type: 'banner', level: 'danger', say: FILE_BRAND, actions: TO_START },
  /** #1994. */
  'file-brand-unreadable': { type: 'banner', level: 'danger', say: FILE_BRAND, actions: TO_START },
  /** #6310 (Q-ST1 A), DRAFT: an agent's brand opened in place of Start. */
  'agent-brand-set': { type: 'banner', level: 'info', say: (name: string) => ({ title: `Your agent set up this file with ${name}.` }) },
  /** #6310 (Q-ST1 A), DRAFT: the same, waiting while Start holds what was typed there. */
  'agent-brand-waits': { type: 'banner', level: 'info', say: (name: string) => ({ title: `Your agent set up this file with ${name}.` }), actions: [{ label: 'Open it', hook: 'agent-brand-open' }], stays: true },
  /** #6614 (owner B), DRAFT: an agent's brand took the place of one picked on Start that the file never held. */
  'agent-brand-replaced': { type: 'banner', level: 'info', say: (name: string, picked: string) => ({ title: `Your agent’s brand replaced ${picked}`,
    body: `This file now has ${name}. You had picked ${picked} here and not added it to the file.`, act: `Bring ${picked} back` }),
    actions: [{ label: 'Bring it back', hook: 'agent-brand-back' }], stays: true },
  /** #5484 (Q-FR4 A), DRAFT: the first time this person opens a file that already has a brand. */
  'file-set-up': { type: 'banner', level: 'info', say: (name: string) => ({ title: `This file is set up with ${name}.` }), actions: [{ label: 'See what’s in this file', hook: 'file-summary-open' }] },
  /** #3697 R9: the file's brand, held because it arrived after the designer acted. */
  'file-brand-held': { type: 'banner', level: 'info', say: () => ({ title: 'This file holds a saved brand.', body: 'Your choice came first, so it stays on screen.' }),
    actions: [{ label: "Load the file's brand", hook: 'error-fix' }] },
  /** #4206 (approved by the owner, 2026-12-07, #5087): a stored brand migrated as it loaded. */
  'file-brand-updated': { type: 'banner', level: 'info', say: (notes: readonly string[]) => ({ title: `This file's saved brand was updated to load in this version: ${notes.join(' ')}`, body: 'Update file saves the change to the file.' }),
    dismiss: { label: 'Close', hook: 'restore-migrated-close' } },
  /** Q5976.4.5: this computer isn't keeping the unsaved work, or not the file review. DRAFT, as every one of these. */
  'work-not-kept': { type: 'banner', level: 'warning', say: () => ({ title: 'This computer isn’t keeping your unsaved work.', body: 'Update the file, or download design.md, before you close Prism3.' }),
    actions: [{ label: SAVE_FIRST.brief, hook: 'kept-download' }] },
  'review-not-kept': { type: 'banner', level: 'warning', say: () => ({ title: 'This file review is too large to keep on this computer.', body: 'Finish it, or export the draft, before you close Prism3.' }) },
  /** Work an earlier session kept for this file. */
  'kept-work': { type: 'banner', level: 'info', say: (o: Offer, fileHolds: BrandInput | null, fileName: string) => ({ ...keptWords(o, fileHolds, fileName), detail: KEPT_FOR, dismiss: dropOf(o) }),
    actions: [{ label: 'Bring back', hook: 'kept-open' }], dismiss: { label: 'Discard', hook: 'kept-drop' } },
  'kept-work-cant-open': { type: 'banner', level: 'warning', say: (o: Offer) => ({ title: `This version of Prism3 can’t open the theme edits kept from ${when(o.at)}.`, body: 'Download them as design.md.', detail: KEPT_FOR, dismiss: dropOf(o) }),
    actions: [{ label: SAVE_FIRST.brief, hook: 'kept-download' }], dismiss: { label: 'Discard', hook: 'kept-drop' } },
  'kept-work-discarded': { type: 'banner', level: 'info', say: (o: Offer) => ({ title: `Discarded what was kept from ${when(o.at)}.` }),
    actions: [{ label: 'Undo', hook: 'kept-undo' }], dismiss: { label: 'Close', hook: 'kept-close' } },
  'kept-work-unread': { type: 'banner', level: 'warning', say: () => ({ title: 'Prism3 couldn’t read the work kept on this computer.', body: 'It is still there: close Prism3 and open it again.' }),
    dismiss: { label: 'Close', hook: 'kept-close' } },
  /** #5866 (Q5866.10 A), DRAFT: a run that finished, or that the person stopped, in the panel's toast, on the spoken line and,
   *  minimized, in Figma's own. Update file's names what it did, and how many of a person's edits
   *  it kept (#6419); any other write only that it ended. */
  'run-finished': { type: 'toast', level: 'success', say: (what: string, sets: number, clock: string, edits = 0) => ({ title: `${what}${sets ? ` · ${sets} set${sets === 1 ? '' : 's'}` : ''}${edits ? ` · ${edits} edit${edits === 1 ? '' : 's'} kept` : ''} · ${clock}` }) },
  'run-stopped': { type: 'toast', level: 'info', say: (after: string, count: string) => ({ title: `Stopped after ${after}, as you asked · ${count}` }) },
  'write-finished': { type: 'toast', level: 'success', say: (what: string) => ({ title: `${what} finished.` }) },
  'write-stopped': { type: 'toast', level: 'info', say: (what: string) => ({ title: `${what} stopped, as you asked.` }) },
});
const FILE = typeof PRISM3_HOST === 'undefined' || PRISM3_HOST === 'figma' ? fileMessages() : {} as ReturnType<typeof fileMessages>;

export const MESSAGES = { ...FILE, ...list({
  /** #1997, #6060: the web's saved brand, refused or damaged. #5484 step 7, DRAFT. */
  'saved-brand-refused': { type: 'banner', level: 'danger', say: (why: string | null) => ({
    title: "Your saved brand couldn't be opened",
    body: 'Studio started without it. Choosing a brand replaces it.',
    detail: why ?? 'It’s damaged, or another version of Studio saved it.' }),
  actions: [{ label: 'Export saved brand', hook: 'refused-brand-export' }, { label: 'Clear it', hook: 'refused-brand-clear' }] },
  /** #6055. A refusal made meanwhile keeps its reason, behind Details. */
  'other-tab-saved': { type: 'banner', level: 'warning', say: (refusal: string | null) => ({ title: 'Another tab has saved a newer brand, so this tab has stopped saving.', detail: refusal }),
    actions: [{ label: 'Open the newer brand', hook: 'saving-open-other' }, { label: 'Keep this one', hook: 'saving-keep-this' }] },
  /** #388, #772. On a card, as the two after it are (#5484 step 7). */
  'change-refused': { type: 'banner', level: 'warning', say: NOT_APPLIED },
  /** Owner Q189 A (#2146): a brand that arrives starting above 0px gets a one-click fix. */
  'first-breakpoint-refused': { type: 'banner', level: 'warning', say: NOT_APPLIED, actions: [{ label: 'Add a 0px breakpoint', hook: 'error-fix' }] },
  /** #4472, DRAFT: a Reset put a color of a gradient kept aside on primary, the saved brand having no such color. It shows while Undo reset stands. */
  'reset-gradients': { type: 'banner', level: 'warning', say: (names: readonly string[]) => ({ title: `Reset changed a color to primary in ${names.length === 1 ? 'a gradient' : `${names.length} gradients`} you turned off`,
    body: 'The saved brand doesn’t have a matching color. Undo reset brings it back until your next edit.', detail: names.join(', ') }),
  actions: [{ label: 'Undo reset', hook: 'reset-gradients-undo' }], dismiss: { label: 'Dismiss', hook: 'reset-gradients-close' } },
  /** #6060: site data blocked, or no space left. */
  'not-saving': { type: 'banner', level: 'warning', say: () => ({ title: 'This browser isn’t saving your edits.', body: 'Download design.md to keep them.' }),
    actions: [{ label: SAVE_FIRST.brief, hook: 'saving-download' }] },
  /** #160, #722, #1033: one sentence for every load that replaces a brand. `edits`: what the edits at risk are to, or null
   *  with none; `undo`: the brand Undo load brings back (#5979, #1037). */
  'replace-brand': { type: 'confirm', level: 'warning', say: (by: string, edits: string | null, undo: string) => ({ title: `Replace the current brand with ${by}?`,
    body: edits !== null ? `Your edits to ${edits} are not saved anywhere else.` : `Undo load brings ${undo} back until your next edit.` }),
  actions: [{ label: 'Replace brand', hook: 'overwrite-replace' }], dismiss: { label: 'Cancel', hook: 'overwrite-cancel' } },
  /** #5068 (approved the same day): the web saves the migrated brand back at once, so it names no save step, but where
   *  nothing was written back (`saved` false, #5729, DRAFT). */
  'saved-brand-updated': { type: 'banner', level: 'info', say: (notes: readonly string[], saved = true) => ({ title: `The saved brand was updated to load in this version: ${notes.join(' ')}`,
    ...(saved ? {} : { body: 'Your next edit saves the change in this browser.' }) }),
  dismiss: { label: 'Close', hook: 'restore-migrated-close' } },
}) };
export type MessageId = keyof typeof MESSAGES;
type Args<K extends MessageId> = Parameters<(typeof MESSAGES)[K]['say']>;

export type MessageAction = Button & { readonly run: () => void };
export type Message = { readonly id: MessageId; readonly type: MessageType; readonly level: MessageLevel; readonly title: string; readonly body: string | null;
  readonly detail: string | null; readonly actions: readonly MessageAction[]; readonly dismiss: MessageAction | null; readonly stays: boolean };

/** The message `id`, with what its words name and, in the list's order, what its buttons do, the dismissing one last. A
 *  button given nothing to do is not drawn. */
export const message = <K extends MessageId>(id: K, args: Args<K>, ...runs: readonly ((() => void) | undefined)[]): Message => {
  const e: Entry = MESSAGES[id];
  const w = e.say(...args);
  const act = (b: Button, i: number, label = b.label): MessageAction[] => { const run = runs[i]; return run ? [{ ...b, label, run }] : []; };
  const all = e.actions ?? [];
  return { id, type: e.type, level: e.level, title: w.title, body: w.body ?? null, detail: w.detail ?? null, actions: all.flatMap((b, i) => act(b, i, i === 0 ? w.act : undefined)), dismiss: (e.dismiss && act(e.dismiss, all.length, w.dismiss)[0]) ?? null, stays: !!e.stays };
};
/** A toast's words: it has no button and no Details. */
export const toastLine = <K extends 'run-finished' | 'run-stopped' | 'write-finished' | 'write-stopped'>(id: K, ...args: Args<K>): string => message(id, args).title;
/** The message as the one line today's strip draws. */
export const lineOf = (m: Pick<Message, 'title' | 'body'>): string => (m.body === null ? m.title : `${m.title} ${m.body}`);
