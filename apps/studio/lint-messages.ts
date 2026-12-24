/**
 * EVERY MESSAGE IS IN THE LIST, AND SAYS WHAT A PERSON NEEDS (#5484, "Messages, round three", step 2).
 *
 *   npx tsx apps/studio/lint-messages.ts
 *
 * The strip under the top bar, the panel's toast and Figma's own toast say what the two lists hold, by id:
 * `src/state/messages.ts` (the panel) and `apps/plugin/src/notices.ts` (the main thread). Five rules, each failing by name:
 *   · [listed]   code draws one of the three around its list: a `figma.notify` outside `notices.ts`' one caller, a strip
 *                shown something other than `message(…)`, a toast or a strip built somewhere new, words handed to a toast raw.
 *   · [action]   a danger or a warning that lasts gives nothing to do.
 *   · [plain]    a title or a sentence holds an error class, an arrow, a token path or "the engine". Those go in Details.
 *   · [toast]    a toast is a danger or a warning.
 *   · [sample]   a message has no sample here, so none of the rules above has read it.
 * A sixth, [stale], fails an exception below that nothing needs any more, so TODAY only shrinks.
 *
 * HOW IT COMPARES TWO INDEPENDENT THINGS (docs/34). The subject is what each entry says when it is called, and the source
 * text. The patterns, the samples and the exceptions are typed here and read from neither list. Each sample is given
 * twice: with plain words, and with every string in it replaced by RAW, so an entry that puts a caller's text in its
 * sentence is caught whatever that text is today. `selfCheck` runs each pattern on a line that has it and one that doesn't.
 *
 * TODAY holds what the lists still say that a rule forbids, as they said it before this gate, each with why and what ends
 * it. The words are the owner's, and change with the card (#5484, step 7). Add to it only with a reason a reviewer can check.
 *
 * WHAT IT DOES NOT READ: messages beside a field or a row (about 100), and History's lines. They join the list family by
 * family, and this gate holds each as it comes.
 *
 * MUTATIONS, each proven red by name, then restored: `figma.notify('x')` added to `main.ts` → [listed] figma.notify;
 * `globalErr.show({ … })` in `main.ts` → [listed] show; `toast.say('x')` → [listed] toast.say; `actions` dropped from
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
  'file-brand-refused': ['A color is missing.'], 'file-brand-unreadable': ['It is damaged.'], 'file-brand-held': [], 'file-brand-updated': [['One link was added.']],
  'work-not-kept': [], 'review-not-kept': [], 'kept-work': [kept, null, 'Shop'], 'kept-work-cant-open': [kept], 'kept-work-discarded': [kept], 'kept-work-unread': [],
  'run-finished': ['File updated', 3, '0:48'], 'run-stopped': ['Button', '1 of 3 updated'], 'write-finished': ['Specs'], 'write-stopped': ['Specs'],
  'saved-brand-refused': ['A color is missing.'], 'other-tab-saved': ['A color is missing.'], 'change-refused': ['A color is missing.'], 'first-breakpoint-refused': ['It starts above 0px.'],
  'not-saving': [], 'replace-brand': ['a new brand', null, 'Harbor'], 'saved-brand-updated': [['One link was added.'], false],
  'file-held': ['apply-theme'], 'file-newer-save': ['A newer release wrote this file.'], 'file-newer': ['A newer release wrote this file.'], 'add-kept': [], 'add-again': [],
  'agent-running': ['update-file'], 'agent-finished': ['Agent finished Update file.'], 'agent-unfinished': ["Agent's Update file did not finish."], 'run-ended': ['File updated'], 'agent-link-kept': [],
};
/** Samples whose strings name one of a fixed set (a command, a file, a brand, a set, a count): never replaced by RAW. */
const FIXED = new Set(['file-held', 'agent-running', 'replace-brand', 'kept-work', 'kept-work-cant-open', 'kept-work-discarded', 'run-finished', 'run-stopped', 'write-finished', 'write-stopped']);

// ── what the lists still say that a rule forbids ──
const CARD = 'the words are the owner\'s, and change with the card (step 7)';
const TODAY: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  action: {
    'file-brand-refused': `names the way out in words, with no button: ${CARD}`, 'file-brand-unreadable': `the same: ${CARD}`,
    'change-refused': `Undo is in the page, and the message names no button: ${CARD}`, 'review-not-kept': `Start's own buttons finish or export the review: ${CARD}`,
    'kept-work-unread': `closing Prism3 is the way out, and no button can do it: ${CARD}`,
  },
  plain: {
    'file-brand-unreadable': `the host's reason is in the title: ${CARD}`, 'change-refused': `the refusal is in the title: ${CARD}`, 'first-breakpoint-refused': `the same: ${CARD}`,
    'file-brand-updated': `each repair's own line is in the title: ${CARD}`, 'saved-brand-updated': `the same: ${CARD}`,
    'file-newer-save': 'the caller\'s sentence, written once for the notice and the refusal (`build-stamp.ts`)', 'file-newer': 'the same',
    'agent-finished': 'the command\'s own headline is in it (#2368)', 'agent-unfinished': 'the same, until Q-MS8 is answered', 'run-ended': 'the panel\'s own line, from its list',
  },
  toast: {
    'agent-running': 'the one exception, if Q-MS9 is A: Figma\'s toast is all that shows over the canvas', 'agent-unfinished': 'a failed agent run, neutral until Q-MS8 is answered',
    'file-newer-save': 'the panel shows the refusal only in some places (#6013)', 'file-newer': 'the same',
  },
};
/** Where one of the three is built or called, with how many times: typed here, so a new one is seen. */
const CALLS: readonly (readonly [what: string, re: RegExp, at: Readonly<Record<string, number>>, instead: string])[] = [
  ['figma.notify', /\bfigma\s*\.\s*notify\s*\(/g, { 'apps/plugin/src/main.ts': 1 }, 'say it with `say(NOTICES[…], …)`'],
  ['errorStrip(', /\berrorStrip\(\)/g, { 'apps/studio/src/main.ts': 1 }, 'the panel has one strip: show a listed message in it'],
  ['mountToast(', /\bmountToast\((?!role)/g, { 'apps/studio/src/shell/update-file.ts': 1 }, 'the panel has one toast'],
  ['toast.say(', /\btoast\.say\(/g, { 'apps/studio/src/shell/update-file.ts': 1 }, 'a run\'s words come through `onEnd`, from the list'],
  ["'p3-errstrip'", /'p3-errstrip'/g, { 'apps/studio/src/shell/notices.ts': 1, 'apps/studio/src/entry.ts': 1 }, 'a message drawn as the strip is belongs in the strip'],
];

// ── the rules over what each entry says ──
type Said = { readonly title: string; readonly body?: string | null };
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
  const grave = m.level === 'danger' || m.level === 'warning';
  if (grave && m.type !== 'toast' && m.acts === 0) out.push(['action', `is a ${m.level} with no button to act on`]);
  if (grave && m.type === 'toast') out.push(['toast', `is a toast, which goes by itself, and a ${m.level}`]);
  for (const [how, args] of [['', sample], ...(fixed ? [] : [[', given raw text by its caller', sample.map(raw)] as const])] as const) {
    const said = m.say(args);
    const hit = PLAIN.find(([, re]) => re.test(said.title) || re.test(said.body ?? ''));
    if (hit) { out.push(['plain', `says ${hit[0]}${how}: "${said.title}${said.body ? ` ${said.body}` : ''}"`]); break; }
  }
  return out;
};

const selfCheck = (): void => {
  for (const [name, re, has, hasNot] of PLAIN) if (!re.test(has) || re.test(hasNot)) fail('self-check', `the pattern for ${name} no longer tells "${has}" from "${hasNot}"`);
  const bad: Read = { id: 'x', type: 'banner', level: 'warning', acts: 0, say: (a) => ({ title: String(a[0]) }) };
  const rules = (m: Read, fixed = false): string => problemsOf(m, ['Plain words.'], fixed).map(([r]) => r).join();
  if (rules(bad) !== 'action,plain' || rules({ ...bad, type: 'toast' }, true) !== 'toast' || rules({ ...bad, acts: 1 }, true) !== '') fail('self-check', 'the rules no longer find a planted fault, or find one in a clean message');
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
const SHOWN = /\bglobalErr\??\.show\(/g, LISTED = /^(?:[\w ?.!='-]*\? *)?(?:message\(|overwriteConfirm\(|migratedNote\)|null\))/;
let shown = 0;
for (const [f, s] of sources) for (const m of s.matchAll(SHOWN)) {
  shown++;
  const rest = s.slice(m.index + m[0].length);
  if (!LISTED.test(rest)) fail('listed', `${f}:${s.slice(0, m.index).split('\n').length} shows the strip something other than a listed message: ${rest.slice(0, 50).replace(/\s+/g, ' ')}`);
}
if (shown < 10) fail('self-check', `only ${shown} calls that show the strip were found`);

for (const f of failures) console.error(`  ✗ ${f}`);
if (failures.length) { console.error(`\n✗ lint-messages — ${failures.length} problem(s). Each rule is in this file's header.`); process.exit(1); }
console.log(`✓ lint-messages — ${read.length} messages in two lists, each read twice; ${shown} strip calls and ${CALLS.length} ways to draw one, over ${sources.length} files; ${used.size} exceptions, none stale`);
