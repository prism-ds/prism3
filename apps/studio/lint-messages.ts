/**
 * EVERY MESSAGE IS IN THE LIST, AND SAYS WHAT A PERSON NEEDS (#5484, "Messages, round three", step 2).
 *
 *   npx tsx apps/studio/lint-messages.ts
 *
 * The strip under the top bar, the message cards, the panel's toast and Figma's own toast say what the two lists hold, by id:
 * `src/state/messages.ts` (the panel) and `apps/plugin/src/notices.ts` (the main thread). Six rules, each failing by name:
 *   · [listed]   code draws one of them around its list: a second `notify`, however it is reached, a line in Figma's
 *                toast said by anything but its id, a strip that can be shown something other than `message(…)`, in any branch
 *                of a choice, a card put anything but `message(…)`, a toast, a strip or a card built somewhere new, words handed to a toast raw.
 *   · [action]   a danger or a warning that lasts gives nothing to do.
 *   · [plain]    a title or a sentence holds an error class, an arrow, a token path or "the engine". Those go in Details.
 *   · [raw]      the same, once a caller's text is let into it.
 *   · [toast]    a toast is a danger or a warning.
 *   · [sample]   a message has no sample here, so none of the rules above has read it.
 * A seventh, [stale], fails an exception below that nothing needs any more, so TODAY only shrinks.
 *
 * HOW IT COMPARES TWO INDEPENDENT THINGS (docs/34). The subject is what each entry says when it is called, and the source
 * text. The patterns, the samples and the exceptions are typed here and read from neither list. Each sample is given
 * twice: with plain words, and with every string in it replaced by RAW, so an entry that puts a caller's text in its
 * sentence is caught whatever that text is today ([raw]). An exception to that leaves the message's own words held. `selfCheck` runs each pattern on a line that has it and one that doesn't.
 *
 * TODAY holds what the lists still say that a rule forbids, as they said it before this gate, each with why and what ends
 * it. The words are the owner's, and change with the card (#5484, step 7). Add to it only with a reason a reviewer can check.
 *
 * WHAT IT DOES NOT READ: messages beside a field or a row (about 100), and History's lines. They join the list family by
 * family, and this gate holds each as it comes.
 *
 * MUTATIONS, each proven red by name, then restored: `figma.notify('x')`, `figma?.notify('x')` or `const { notify } = figma` in `main.ts`
 * → [listed] notify; `sayNotice({ … } as never, [])`, and `tellFigma` or `hostToast` called again → [listed]; one branch of
 * `globalErr.show(x ? message(…) : { … })` a literal → [listed] show; "The engine" before the words of `change-refused` → [plain];
 * `globalErr.show({ … })` in `main.ts` → [listed] show; `onCard({ … })` in `main.ts`, or `messageCardsNow()?.put({ … })` in
 * `entry.ts` → [listed] card; `toast.say('x')` → [listed] toast.say; `actions` dropped from
 * `not-saving` → [action]; "→" or "the engine" in a sentence → [plain]; `run-finished` made a warning → [toast]; an entry
 * added to a list alone → [sample]; an exception for `not-saving` added to TODAY → [stale].
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MESSAGES } from './src/state/messages';
import { DEV_NOTICES, NOTICES } from '../plugin/src/notices';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const failures: string[] = [];
const fail = (rule: string, what: string): void => { failures.push(`[${rule}] ${what}`); };

// ── the patterns, typed here ──
const PLAIN: readonly (readonly [name: string, re: RegExp, has: string, hasNot: string])[] = [
  ['an error class', /\b[A-Z]\w*(?:Error|Exception)\b/, 'TypeError: x is null', 'An error was made'],
  ['an arrow', /[→⇒]|->|=>/, 'a → b', 'a - b'],
  ['a token path', /\b[a-z][a-z0-9]*(?:\.[a-z0-9-]+){2,}\b/, 'color.text.primary', 'Download design.md. Then go on.'],
  ['"the engine"', /\bthe engine\b/i, 'The engine refused it', 'Prism3 refused it'],
];
const RAW = 'TypeError: a → b in color.text.primary, says the engine';

// ── one plain sample an entry, typed here: what its words are given ──
const kept = { key: 'k', at: 0, file: 'Shop', sure: true, start: { paste: '---' } };
const SAMPLES: Readonly<Record<string, readonly unknown[]>> = {
  'reset-gradients': [['dawn', 'dusk']],
  'file-brand-refused': ['A color is missing.'], 'file-brand-unreadable': ['It is damaged.'], 'agent-brand-set': ['Harbor'], 'agent-brand-waits': ['Harbor'], 'agent-brand-replaced': ['Harbor', 'Aurora'], 'file-set-up': ['Harbor'], 'file-brand-held': [], 'file-brand-moved': [], 'file-brand-first': [], 'file-brand-moved-unread': [], 'file-brand-updated': [['One link was added.'], true],
  'work-not-kept': [], 'review-not-kept': [], 'kept-work': [kept, null, 'Shop'], 'kept-work-cant-open': [kept], 'kept-work-discarded': [kept], 'kept-work-unread': [],
  'run-failed': [false, 'Stopped at Button'], 'run-look': [false, false, 2], 'write-failed': ['Clean up', true, true],
  'run-finished': ['File updated', 3, '0:48'], 'run-stopped': ['Button', '1 of 3 updated'], 'write-finished': ['Specs'], 'write-stopped': ['Specs'],
  'saved-brand-refused': ['A color is missing.'], 'other-tab-saved': [], 'change-refused': ['A color is missing.'], 'first-breakpoint-refused': ['It starts above 0px.'],
  'not-saving': [], 'replace-brand': ['a new brand', null, 'Harbor'], 'saved-brand-updated': [['One link was added.'], true, false], 'imported-brand-updated': [['A motion start size of 0.92 is now 0.9.']],
  'file-held': ['apply-theme'], 'file-newer-save': ['A newer release wrote this file.'], 'file-newer': ['A newer release wrote this file.'], 'add-kept': [], 'add-again': [],
  'agent-running': ['update-file'], 'agent-finished': ['Agent finished Update file.'], 'agent-ended': ['Agent finished Set up file — file partly set up'], 'agent-unfinished': ['Agent’s Update file didn’t finish. History says why.'], 'run-ended': ['File updated'], 'run-ended-failed': ['Update file failed.'], 'agent-link-kept': [],
};
/** Samples whose strings name one of a fixed set (a command, a file, a brand, a set, a count): never replaced by RAW. */
const FIXED = new Set(['file-set-up', 'agent-brand-set', 'agent-brand-waits', 'agent-brand-replaced', 'file-held', 'agent-running', 'replace-brand', 'kept-work', 'kept-work-cant-open', 'kept-work-discarded', 'run-failed', 'write-failed', 'run-finished', 'run-stopped', 'write-finished', 'write-stopped']);

// ── what the lists still say that a rule forbids ──
const CARD = 'the words are the owner\'s, and change with the card (step 7)';
const TODAY: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  action: {
    'change-refused': 'the change has gone back by itself (#6053), so there is nothing to do',
    'file-brand-updated': 'the change is made, and what to look at differs by brand: Details lists it', 'saved-brand-updated': 'the same', 'imported-brand-updated': 'the same',
    'kept-work-unread': 'closing Prism3 is the way out, and no button can do it',
  },
  // Read with raw text only: its own words are held to [plain] like any other's.
  raw: {
    'file-newer-save': 'the caller\'s sentence, written once for the notice and the refusal (`build-stamp.ts`)', 'file-newer': 'the same',
    'agent-finished': 'the command\'s own headline is in it (#2368)', 'agent-ended': 'the same', 'agent-unfinished': 'its line is written for it, and holds only the command\'s name (`agentDoneNotice`)', 'run-ended': 'the panel\'s own line, from its list', 'run-ended-failed': 'the same',
  },
  toast: {
    'agent-running': 'the one exception (Q-MS9 A): Figma\'s toast is all that shows over the canvas', 'agent-unfinished': 'a failure said over the canvas, in Figma\'s red style (Q-MS8 A)', 'run-ended-failed': 'the same',
    'file-newer-save': 'the panel shows the refusal only in some places (#6013)', 'file-newer': 'the same',
  },
};
/** Where one of them is built or called, with how many times: typed here, so a new one is seen. */
const CALLS: readonly (readonly [what: string, re: RegExp, at: Readonly<Record<string, number>>, instead: string])[] = [
  // By the name, however it is reached: `figma?.notify`, or taken out of `figma` first.
  ['notify', /\bnotify\b/g, { 'apps/plugin/src/main.ts': 1 }, 'put it in NOTICES and say it with `sayNotice(id, …)`'],
  ['tellFigma(', /\btellFigma\(/g, { 'apps/plugin/src/main.ts': 1 }, 'say it with `sayNotice(id, …)`'],
  ['tellFigmaDev(', /\btellFigmaDev\(/g, { 'apps/plugin/src/main.ts': 1 }, 'a development build has one line of its own'],
  ['hostToast', /\bhostToast\b/g, { 'apps/plugin/src/main.ts': 3 }, 'it takes any words: say it with `sayNotice(id, …)`'],
  ['errorStrip(', /\berrorStrip\(\)/g, { 'apps/studio/src/main.ts': 1 }, 'the panel has one strip: show a listed message in it'],
  ['mountToast(', /\bmountToast\((?!role)/g, { 'apps/studio/src/shell/update-file.ts': 1 }, 'the panel has one toast'],
  ['toast.say(', /\btoast\.say\(/g, { 'apps/studio/src/shell/update-file.ts': 1 }, 'a run\'s words come through `onEnd`, from the list'],
  ["'p3-errstrip'", /'p3-errstrip'/g, { 'apps/studio/src/shell/notices.ts': 1 }, 'a message drawn as the strip is belongs in the strip'],
  // `onCard`'s own call, and in `entry.ts` the web's saved brand and the test hook.
  ['cards.put', /(?:\bcards|\bmessageCardsNow\(\))\??\.put\b/g, { 'apps/studio/src/main.ts': 1, 'apps/studio/src/entry.ts': 2 }, 'put it in MESSAGES and show it through `onCard(message(id, …))`'],
  ["'p3-msgcard'", /'p3-msgcard'/g, { 'apps/studio/src/shell/message-cards.ts': 1 }, 'the cards are drawn in one place: put a listed message on them'],
];

// ── the rules over what each entry says ──
type Said = { readonly title: string; readonly body?: string | null; /** Where the words set it. */ readonly level?: string };
type Read = { readonly id: string; readonly type: string; readonly level: string; readonly acts: number; readonly say: (a: readonly unknown[]) => Said };
const used = new Set<string>();
const excused = (rule: string, id: string): boolean => { if (TODAY[rule]?.[id] === undefined) return false; used.add(`${rule}/${id}`); return true; };
const raw = (x: unknown): unknown => (typeof x === 'string' ? RAW : Array.isArray(x) ? x.map(raw) : x);

const read: Read[] = [
  ...Object.entries(MESSAGES).map(([id, e]): Read => ({ id, type: e.type, level: e.level, acts: 'actions' in e ? e.actions.length : 0, say: (a) => (e.say as (...x: readonly unknown[]) => Said)(...a) })),
  ...Object.entries({ ...NOTICES, ...DEV_NOTICES }).map(([id, e]): Read => ({ id, type: 'toast', level: e.level, acts: 'action' in e ? 1 : 0, say: (a) => ({ title: (e.say as (...x: readonly unknown[]) => string)(...a) }) })),
];
export const problemsOf = (m: Read, sample: readonly unknown[], fixed: boolean): (readonly [rule: string, what: string])[] => {
  const out: (readonly [string, string])[] = [];
  const level = m.say(sample).level ?? m.level, grave = level === 'danger' || level === 'warning';
  if (grave && m.type !== 'toast' && m.acts === 0) out.push(['action', `is a ${level} with no button to act on`]);
  if (grave && m.type === 'toast') out.push(['toast', `is a toast, which goes by itself, and a ${level}`]);
  for (const [how, args] of [['', sample], ...(fixed ? [] : [[', given raw text by its caller', sample.map(raw)] as const])] as const) {
    const said = m.say(args);
    const hit = PLAIN.find(([, re]) => re.test(said.title) || re.test(said.body ?? ''));
    if (hit) out.push([how ? 'raw' : 'plain', `says ${hit[0]}${how}: "${said.title}${said.body ? ` ${said.body}` : ''}"`]);
  }
  return out;
};

const selfCheck = (): void => {
  for (const [name, re, has, hasNot] of PLAIN) if (!re.test(has) || re.test(hasNot)) fail('self-check', `the pattern for ${name} no longer tells "${has}" from "${hasNot}"`);
  const bad: Read = { id: 'x', type: 'banner', level: 'warning', acts: 0, say: (a) => ({ title: String(a[0]) }) };
  const rules = (m: Read, fixed = false): string => problemsOf(m, ['Plain words.'], fixed).map(([r]) => r).join();
  if (rules(bad) !== 'action,raw' || rules({ ...bad, acts: 1, say: () => ({ title: 'The engine refused it' }) }) !== 'plain,raw' || rules({ ...bad, type: 'toast' }, true) !== 'toast' || rules({ ...bad, acts: 1 }, true) !== '') fail('self-check', 'the rules no longer find a planted fault, or find one in a clean message');
};
selfCheck();

const ids = read.map((m) => m.id);
for (const id of ids.filter((x, i) => ids.indexOf(x) !== i)) fail('listed', `${id} is in both lists`);
for (const m of read) {
  const sample = SAMPLES[m.id];
  if (!sample) { fail('sample', `${m.id} has no sample in SAMPLES, so no rule has read it`); continue; }
  for (const [rule, what] of problemsOf(m, sample, FIXED.has(m.id))) if (!excused(rule, m.id)) fail(rule, `${m.id} ${what}`);
}
for (const id of Object.keys(SAMPLES)) if (!ids.includes(id)) fail('stale', `SAMPLES names ${id}, which no list holds`);
for (const [rule, by] of Object.entries(TODAY)) for (const id of Object.keys(by)) if (!used.has(`${rule}/${id}`)) fail('stale', `TODAY.${rule} excuses ${id}, which no longer needs it: take it out`);

// ── the rules over the source ──
const files = (dir: string): string[] => readdirSync(join(REPO, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : e.name.endsWith('.ts') ? [`${dir}/${e.name}`] : []));
/** Code alone: a comment may name any of these. Line numbers are kept. */
const code = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/(^|[\s;{}(),])\/\/[^\n]*/g, '$1');
const sources = ['apps/studio/src', 'apps/plugin/src'].flatMap(files).map((f) => [relative('.', f), code(readFileSync(join(REPO, f), 'utf8'))] as const);
if (sources.length < 100) fail('self-check', `only ${sources.length} source files were read`);
for (const [what, re, at, instead] of CALLS) for (const [f, s] of sources) {
  const n = s.match(re)?.length ?? 0, want = at[f] ?? 0;
  if (n > want) fail('listed', `${what} is in ${f} ${n} time(s), ${want} expected: ${instead}`);
  if (n < want) fail('stale', `${what} is expected ${want} time(s) in ${f}, and is there ${n}: update CALLS`);
}
/** Where the bracket opened at `i` closes, past strings, or -1. */
const closes = (s: string, i: number): number => {
  let depth = 0;
  for (let k = i; k < s.length; k++) {
    const c = s[k];
    if (c === "'" || c === '"' || c === '`') { for (k++; k < s.length && s[k] !== c; k++) if (s[k] === '\\') k++; }
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c) && --depth === 0) return k;
  }
  return -1;
};
/** What an expression can come to: itself, or every branch of the choices it makes. */
const branches = (x: string): string[] => {
  let asked = -1, open = 0;
  for (let k = 0; k < x.length; k++) {
    const c = x[k];
    if ('([{'.includes(c)) { const e = closes(x, k); if (e < 0) return [x]; k = e; }
    else if (c === "'" || c === '"' || c === '`') { for (k++; k < x.length && x[k] !== c; k++) if (x[k] === '\\') k++; }
    else if (c === '?' && (x[k + 1] === '.' || x[k + 1] === '?')) k++;
    else if (c === '?') { if (asked < 0) asked = k; open++; }
    else if (c === ':' && asked >= 0 && --open === 0) return [...branches(x.slice(asked + 1, k)), ...branches(x.slice(k + 1))];
  }
  return [x.trim()];
};
/** A listed message, whole: nothing may stand beside the call (`message(…) ?? { … }`). */
const isListed = (x: string): boolean => /^(?:null|migratedNote)$/.test(x) || (/^(?:message|overwriteConfirm)\(/.test(x) && closes(x, x.indexOf('(')) === x.length - 1);
const isNoticeId = (x: string): boolean => /^'[a-z-]+'$/.test(x);
if (branches("a ? message('x', [b ? 1 : 2]) : c?.d ? null : { title: 'e' }").join('|') !== "message('x', [b ? 1 : 2])|null|{ title: 'e' }" || isListed("message('x', []) ?? y")) fail('self-check', 'a choice is no longer read to its last branch');
/** The one put that isn't a listed message: the test hook's (`entry.ts`), which no release bundle carries. */
const HOOK_PUT = /^\{ \.\.\.m, actions: m\.actions\.map\(/;
let shown = 0, noticed = 0, carded = 0;
for (const [f, s] of sources) for (const m of s.matchAll(/\b(globalErr\??\.show|sayNotice|onCard|messageCardsNow\(\)\??\.put)\(/g)) {
  const from = m.index + m[0].length, kind = m[1] === 'sayNotice' ? 'toast' : m[1].startsWith('globalErr') ? 'strip' : 'card';
  const all = s.slice(from, closes(s, from - 1));
  // `sayNotice`'s id and `onCard`'s message are their first argument.
  let cut = all.length;
  if (kind === 'toast' || m[1] === 'onCard') for (let k = 0; k < all.length; k++) { if ('([{'.includes(all[k])) k = closes(all, k); else if (all[k] === ',') { cut = k; break; } }
  if (kind === 'strip') shown++; else if (kind === 'toast') noticed++; else carded++;
  // A card's message may stand behind the fact that makes it true: `failure && message(…)`.
  const said = kind === 'card' ? all.slice(0, cut).replace(/^\s*[\w.]+\s*&&\s*/, '') : all.slice(0, cut);
  for (const b of branches(said)) if (!(kind === 'toast' ? isNoticeId(b) : isListed(b) || (kind === 'card' && f === 'apps/studio/src/entry.ts' && HOOK_PUT.test(b)))) {
    fail('listed', `${f}:${s.slice(0, m.index).split('\n').length} ${kind === 'strip' ? 'shows the strip something other than a listed message' : kind === 'card' ? 'puts a card something other than a listed message' : "says something in Figma's toast that isn't an id of NOTICES"}: ${b.slice(0, 60).replace(/\s+/g, ' ')}`);
  }
}
if (noticed < 6) fail('self-check', `only ${noticed} calls of sayNotice were found`);
if (shown < 3) fail('self-check', `only ${shown} calls that show the strip were found`);
if (carded < 16) fail('self-check', `only ${carded} calls that put a card were found`);

for (const f of failures) console.error(`  ✗ ${f}`);
if (failures.length) { console.error(`\n✗ lint-messages — ${failures.length} problem(s). Each rule is in this file's header.`); process.exit(1); }
console.log(`✓ lint-messages — ${read.length} messages in two lists, each read twice; ${shown} strip calls, ${carded} card calls and ${CALLS.length} ways to draw one, over ${sources.length} files; ${used.size} exceptions, none stale`);
