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
  /** The closing button's name, where it depends on what is said. */ readonly dismiss?: string; /** The level, where it does. */ readonly level?: MessageLevel;
  /** The first button's name, the same way. */ readonly act?: string };
type Entry = { readonly type: MessageType; readonly level: MessageLevel;
  readonly say: (...args: any[]) => Words;
  /** Up to two. */
  readonly actions?: readonly [Button] | readonly [Button, Button];
  /** The button that puts it away. Absent, it stays until it is no longer true. */
  readonly dismiss?: Button;
  /** The status line already says it (`activity.ts`), so its card is not read out as well. */
  readonly heard?: true };
const list = <T extends Record<string, Entry>>(all: T): T => all;

/** #5484 step 7, DRAFT: the file's brand, refused by the engine or unreadable to the host. `why` is written for whoever edits the
 *  design.md, or is the host's own, so it sits behind Details (Q-MS2 A). */
const FILE_BRAND = (why: string): Words => ({ title: "This file’s brand couldn’t be opened", body: 'Update file and Clean up are off, so nothing in the file gets overwritten.', detail: why });
const TO_START: readonly [Button] = [{ label: 'Go to Start', hook: 'file-brand-start' }];
/** #5484 step 7, DRAFT: why a change was refused, in plain words, by what the refusal says. The common ones only (Q-MS2 A): any
 *  other is in Details alone. Studio's own sentence about the contrast floor is plain already (`floor-refusal.ts`). */
const PLAIN: readonly (readonly [RegExp, string])[] = [
  [/too different in hue from this palette/, 'That color is too different from the palette it was added to. Add it as its own palette instead.'],
  [/ both land on step /, 'Two colors in one palette are too close in lightness. Keep one, or make one lighter or darker.'],
  [/would run out of order|non-monotonic lightness/, 'That color breaks the palette’s order from light to dark. Make it lighter or darker.'],
  [/is closer to (?:black|white) than /, 'That color is too close to black or white for a palette.'],
  [/screens can’t show .+ exactly/, 'That color is too vivid for a screen to show. Make it less vivid.'],
  [/a palette takes at most/, 'One palette can’t take that many added colors. Remove one, or make it its own palette.'],
  [/lands on step 500, which must reach/, 'That color can’t be read on both white and black, as the palette’s middle shade has to be. Make it lighter or darker.'],
  [/ has no \d+ weight/, 'That font doesn’t come in a weight this brand uses. Choose another font or weight.'],
  [/at most seven breakpoints/, 'A brand can have seven breakpoints at most. Remove one.'],
  [/first breakpoint must be 0px/, 'The first breakpoint has to be 0px.'],
];
/** A message beside a field: what to say, and the technical text kept for Details. */
export type Said = { readonly text: string; readonly why: string | null };
/** The same reason in plain words, or null where only Details can say it. A message beside a field asks it too (step 6). */
export const plainReason = (why: string): string | null => /^The contrast floor has to match a page background in [^.]+\. Choose [\d, or]+ or return to Automatic\.$/.test(why) ? why : PLAIN.find(([re]) => re.test(why))?.[1] ?? null;
const plainOf = (why: string): string => plainReason(why) ?? 'Details says why.';
const NOT_APPLIED = (why: string): Words => ({ title: 'That change wasn’t applied', body: `${plainOf(why)} You’re seeing your last working theme.`, detail: why });

/** A stored brand changed to load in this version, with what changed in Details, a line each. `look`: a setting is gone, or a name
 *  is another one now, so it is a Warning, which stays (Q-MS10 A). */
const UPDATED = (whose: string, notes: readonly string[], look: boolean, saves: string): Words => ({ title: `${whose} was updated for this version`,
  body: [look ? 'Some names or settings are different now. Details lists them.' : 'Details lists what changed.', saves].filter(Boolean).join(' '), detail: notes.join('\n'), ...(look ? { level: 'warning' as const } : {}) });

const KEPT_FOR = 'Prism3 keeps work that isn’t in the file for 30 days, on this computer only.';
const DISCARD: Button = { label: 'Discard', hook: 'kept-drop' }, NOT_NOW: Button = { label: 'Not now', hook: 'kept-later' };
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
  'agent-brand-waits': { type: 'banner', level: 'info', say: (name: string) => ({ title: `Your agent set up this file with ${name}.` }), actions: [{ label: 'Open the file’s brand', hook: 'agent-brand-open' }] },
  /** #6614 (owner B), DRAFT: an agent's brand took the place of one picked on Start that the file never held. */
  'agent-brand-replaced': { type: 'banner', level: 'info', say: (name: string, picked: string) => ({ title: `Your agent’s brand replaced ${picked}`,
    body: `This file now has ${name}. You had picked ${picked} here and not added it to the file.`, act: `Bring ${picked} back` }),
    actions: [{ label: 'Bring it back', hook: 'agent-brand-back' }] },
  /** #5484 (Q-FR4 A), DRAFT: the first time this person opens a file that already has a brand. */
  'file-set-up': { type: 'banner', level: 'info', say: (name: string) => ({ title: `This file is set up with ${name}.` }), actions: [{ label: 'See what’s in this file', hook: 'file-summary-open' }] },
  /** #3697 R9: the file's brand, held because it arrived after the designer acted. On a card, as the kept work is (#5484 step 7). DRAFT. */
  'file-brand-held': { type: 'banner', level: 'info', say: () => ({ title: 'This file has its own brand', body: 'You chose another first, so yours is on screen.' }),
    actions: [{ label: "Open the file’s brand", hook: 'error-fix' }] },
  /** #6739 (owner A, 2026-12-31), DRAFT: the file's saved brand is another one than this window knows. A line in the strip
   *  under the top bar, until the brand is loaded or the file holds this window's again. */
  'file-brand-moved': { type: 'banner', level: 'warning', say: () => ({ title: "This file's brand changed.", body: 'Yours is still on screen.' }),
    actions: [{ label: "Load the file’s brand", hook: 'file-brand-load' }] },
  /** #6739 (Q6, the owner's to answer), DRAFT: the same, with no brand chosen here yet, as on Start in an empty file. */
  'file-brand-first': { type: 'banner', level: 'warning', say: () => ({ title: 'This file has a brand now.' }),
    actions: [{ label: "Load the file’s brand", hook: 'file-brand-load' }] },
  /** #6739, DRAFT: the same, where this build can't read the file's brand. */
  'file-brand-moved-unread': { type: 'banner', level: 'info', say: (first = false) => ({ title: first ? 'This file has a brand now.' : "This file's brand changed.", body: "This version of Prism3 can't read it, so it can't be loaded here." }) },
  /** #4206: a stored brand migrated as it loaded. On a card (#5484 step 7; Q-MS10 A), DRAFT. */
  'file-brand-updated': { type: 'banner', level: 'info', say: (notes: readonly string[], look = false) => UPDATED('This file’s brand', notes, look, 'Update file saves the change to the file.'),
    dismiss: { label: 'Dismiss', hook: 'restore-migrated-close' } },
  /** Q5976.4.5: this computer isn't keeping the unsaved work, or not the file review. On a card (#5484 step 7). DRAFT, as every one of these. */
  'work-not-kept': { type: 'banner', level: 'warning', say: () => ({ title: 'This computer isn’t keeping your unsaved work', body: 'Update the file, or download design.md, before you close Prism3.' }),
    actions: [{ label: SAVE_FIRST.brief, hook: 'kept-download' }] },
  'review-not-kept': { type: 'banner', level: 'warning', say: () => ({ title: 'This file review is too large to keep on this computer', body: 'Finish it, or export the draft, before you close Prism3.' }),
    actions: [{ label: 'Go to Start', hook: 'review-start' }] },
  /** Work an earlier session kept for this file. Surely this file's, it can be discarded; another's can only wait. */
  'kept-work': { type: 'banner', level: 'info', say: (o: Offer, fileHolds: BrandInput | null, fileName: string) => ({ ...keptWords(o, fileHolds, fileName), detail: KEPT_FOR }),
    actions: [{ label: 'Bring back', hook: 'kept-open' }, DISCARD], dismiss: NOT_NOW },
  'kept-work-cant-open': { type: 'banner', level: 'warning', say: (o: Offer) => ({ title: `This version of Prism3 can’t open your work from ${when(o.at)}`, body: 'Download it as design.md to keep it.', detail: KEPT_FOR }),
    actions: [{ label: SAVE_FIRST.brief, hook: 'kept-download' }, DISCARD], dismiss: NOT_NOW },
  'kept-work-discarded': { type: 'banner', level: 'info', say: (o: Offer) => ({ title: `Discarded your work from ${when(o.at)}`, body: 'Undo brings it back.' }),
    actions: [{ label: 'Undo', hook: 'kept-undo' }], dismiss: { label: 'Dismiss', hook: 'kept-close' } },
  'kept-work-unread': { type: 'banner', level: 'warning', say: () => ({ title: 'Prism3 couldn’t read the work kept on this computer', body: 'It is still there. Close Prism3 and open it again.' }),
    dismiss: { label: 'Dismiss', hook: 'kept-close' } },
  /** #5866 (Q5866.10 A; #5484 step 8), DRAFT: how a run ended, until its result is seen. `where`: the run's own words for where it stopped, or how many
   *  sets weren't added. Every reason is in the result, so no card repeats one. */
  'run-failed': { type: 'banner', level: 'warning', heard: true, say: (docs: boolean, where: string) => ({ title: `${docs ? 'Docs' : 'Update file'} didn’t finish`, body: `${where}. The result says why.` }),
    actions: [{ label: 'See the result', hook: 'run-see' }] },
  'run-look': { type: 'banner', level: 'warning', say: (docs: boolean, stopped: boolean, edits: number) => ({ title: `${docs ? 'Docs' : 'Update file'} ${stopped ? 'stopped, as you asked' : 'finished'}, with something to look at`,
    body: `${edits ? `${edits} of your edits ${edits === 1 ? 'was' : 'were'} kept. ` : ''}The result lists what to check.` }), actions: [{ label: 'See the result', hook: 'run-see' }] },
  /** The same for any other write, an agent's included. */
  'write-failed': { type: 'banner', level: 'warning', heard: true, say: (what: string, agent: boolean, failed: boolean) => ({ title: `${agent ? 'Your agent’s run: ' : ''}${what} ${failed ? 'didn’t finish' : 'finished with a warning'}`, body: 'History says why.' }),
    actions: [{ label: 'Open History', hook: 'write-see' }] },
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
    title: "Your saved brand couldn’t be opened",
    body: 'Studio started without it. Choosing a brand replaces it.',
    detail: why ?? 'It’s damaged, or another version of Studio saved it.' }),
  actions: [{ label: 'Export saved brand', hook: 'refused-brand-export' }, { label: 'Clear it', hook: 'refused-brand-clear' }] },
  /** #6055. On a card, as `not-saving` is (#5484 step 7). DRAFT, both. */
  'other-tab-saved': { type: 'banner', level: 'warning', say: () => ({ title: 'This brand is open in another tab', body: 'The other tab has newer changes, so this tab has stopped saving.' }),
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
  'not-saving': { type: 'banner', level: 'warning', say: () => ({ title: 'Your edits aren’t being saved', body: 'This browser is blocking storage, or it is full. Download a copy to keep your work.' }),
    actions: [{ label: SAVE_FIRST.brief, hook: 'saving-download' }] },
  /** #160, #722, #1033: one sentence for every load that replaces a brand. `edits`: what the edits at risk are to, or null
   *  with none; `undo`: the brand Undo load brings back (#5979, #1037). */
  'replace-brand': { type: 'confirm', level: 'warning', say: (by: string, edits: string | null, undo: string) => ({ title: `Replace the current brand with ${by}?`,
    body: edits !== null ? `Your edits to ${edits} are not saved anywhere else.` : `Undo load brings ${undo} back until your next edit.` }),
  actions: [{ label: 'Replace brand', hook: 'overwrite-replace' }], dismiss: { label: 'Cancel', hook: 'overwrite-cancel' } },
  /** #6777: what a design.md's import changed to read it. DRAFT title. */
  'imported-brand-updated': { type: 'banner', level: 'info', say: (notes: readonly string[], look = false) => UPDATED('Your design.md', notes, look, '') },
  /** #5068: the web saves the migrated brand back at once, so it names no save step, but where nothing was written back
   *  (`saved` false, #5729). */
  'saved-brand-updated': { type: 'banner', level: 'info', say: (notes: readonly string[], look = false, saved = true) => UPDATED('Your saved brand', notes, look, saved ? '' : 'Your next edit saves the change in this browser.'),
    dismiss: { label: 'Dismiss', hook: 'restore-migrated-close' } },
}) };
export type MessageId = keyof typeof MESSAGES;
type Args<K extends MessageId> = Parameters<(typeof MESSAGES)[K]['say']>;

export type MessageAction = Button & { readonly run: () => void };
export type Message = { readonly id: MessageId; readonly type: MessageType; readonly level: MessageLevel; readonly title: string; readonly body: string | null;
  readonly detail: string | null; readonly actions: readonly MessageAction[]; readonly dismiss: MessageAction | null;
  /** Said elsewhere already, so its card is silent. */ readonly heard?: true };

/** The message `id`, with what its words name and, in the list's order, what its buttons do, the dismissing one last. A
 *  button given nothing to do is not drawn. */
export const message = <K extends MessageId>(id: K, args: Args<K>, ...runs: readonly ((() => void) | undefined)[]): Message => {
  const e: Entry = MESSAGES[id];
  const w = e.say(...args);
  const act = (b: Button, i: number, label = b.label): MessageAction[] => { const run = runs[i]; return run ? [{ ...b, label, run }] : []; };
  const all = e.actions ?? [];
  return { id, type: e.type, level: w.level ?? e.level, title: w.title, body: w.body ?? null, detail: w.detail ?? null, actions: all.flatMap((b, i) => act(b, i, i === 0 ? w.act : undefined)), dismiss: (e.dismiss && act(e.dismiss, all.length, w.dismiss)[0]) ?? null, ...(e.heard ? { heard: e.heard } : {}) };
};
/** A toast's words: it has no button and no Details. */
export const toastLine = <K extends 'run-finished' | 'run-stopped' | 'write-finished' | 'write-stopped'>(id: K, ...args: Args<K>): string => message(id, args).title;
/** The message as the one line today's strip draws. */
export const lineOf = (m: Pick<Message, 'title' | 'body'>): string => (m.body === null ? m.title : `${m.title} ${m.body}`);
