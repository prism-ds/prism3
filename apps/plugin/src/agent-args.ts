/**
 * THE ARGUMENTS EACH AGENT COMMAND TAKES (#6012). A key a command doesn't take is refused by name before the command
 * runs. It used to be dropped, so `set-properties` with `confirm: false` wrote, and `build-components` with a mistyped
 * `def` built Button. #4122 did the same for the engine's MCP tools.
 *
 * `ARG_KEYS` is typed against `AgentArgs`, so a command or an argument added there without its key here fails typecheck.
 * Pure, with type-only imports, like `agent-protocol.ts`: the plugin and the bridge both read it.
 */
import type { AgentArgs, AgentCmd } from './agent-protocol';

type KeysOf<T> = T extends unknown ? Extract<keyof T, string> : never;
/** `retired` is the parser's own note, never an agent's argument. */
type ArgKeys<C extends AgentCmd> = string extends KeysOf<AgentArgs[C]> ? Record<string, never> : Record<Exclude<KeysOf<AgentArgs[C]>, 'retired'>, 1>;

const LAYER = { version: 1, protect: 1, budgetMs: 1 } as const;
const PREVIEWED = { ...LAYER, confirm: 1, previewHash: 1 } as const;
/** `run-code` is not here: a release build must not hold its name, so `dev-commands.ts` passes its own keys. */
export const ARG_KEYS: { [C in Exclude<AgentCmd, 'run-code'>]: ArgKeys<C> } = {
  status: {}, context: {}, 'file-setup': {}, readback: {}, 'panels-add': {},
  'apply-theme': { input: 1, collisions: 1 },
  'build-components': { def: 1 }, 'capture-baseline': { def: 1 }, 'adopt-members': { def: 1 }, 'draw-specs': { def: 1 },
  'style-guide': { collections: 1, types: 1, valueFormat: 1, header: 1, display: 1, aliases: 1, description: 1, tables: 1, rem: 1, dimensionDisplay: 1, fontDisplay: 1, paragraphSpacing: 1, textDecoration: 1, titleCell: 1, tokenNames: 1 },
  prune: { input: 1, confirm: 1, previewHash: 1 },
  'update-components': { def: 1, confirm: 1, previewHash: 1, choices: 1 },
  'update-file': { confirm: 1, previewHash: 1, choices: 1 },
  inspect: { ids: 1, depth: 1, fields: 1, maxNodes: 1 },
  'component-keys': { names: 1, sets: 1 },
  'audit-frames': { ids: 1, legacy: 1, nameRule: 1 },
  snapshot: { id: 1, scale: 1 },
  activity: { since: 1, limit: 1 },
  'panels-clean': { confirm: 1, previewHash: 1, of: 1 },
  'add-queue': { ids: 1, on: 1 },
  'updates-off': { def: 1, off: 1 },
  'docs-select': { output: 1, choice: 1, add: 1, remove: 1 },
  'style-guide-select': { tables: 1, view: 1, add: 1, choice: 1 },
  'set-override': { changes: 1, confirm: 1, previewHash: 1 },
  'set-properties': { ...LAYER, edits: 1 },
  'swap-instances': { ...LAYER, swaps: 1 },
  'restyle-text': { ...LAYER, ids: 1, mode: 1, styleKeys: 1 },
  'rename-layers': { ...PREVIEWED, renames: 1, ids: 1, rule: 1 },
  'set-layout': { ...PREVIEWED, edits: 1 },
  annotate: { ...PREVIEWED, add: 1, update: 1, remove: 1 },
  'set-text': { ...PREVIEWED, edits: 1 },
  'size-usage': { defs: 1 },
  'stop-run': { id: 1 },
  'scan-facts': { op: 1, scope: 1, budgetMs: 1, sliceBytes: 1, run: 1, k: 1 },
};

/** Keys let past the table because the parser answers them itself: `pixels` is accepted and ignored (owner decision 20),
 *  and `titles` is refused in its own words (#5404). */
const PARSER_ANSWERS: Record<string, string> = { 'style-guide': 'pixels', 'style-guide-select': 'titles' };
/** The commands that write as soon as they run: a `confirm` sent to one is refused with that said. */
const NO_PREVIEW = ['apply-theme', 'build-components', 'file-setup', 'style-guide', 'capture-baseline', 'adopt-members', 'draw-specs', 'panels-add', 'add-queue', 'updates-off', 'docs-select', 'style-guide-select', 'set-properties', 'swap-instances', 'restyle-text'];
/** Names that mean one thing across the commands and the engine's MCP tools. */
const ALIKE = [['def', 'defs', 'component', 'components', 'names'], ['input', 'brand', 'theme']];

/** Letters to add, drop or change to turn `a` into `b`. */
const distance = (a: string, b: string): number => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
};

/** The one of `allowed` that `key` most likely meant, or null when none is close. */
export const nearestKey = (key: string, allowed: readonly string[]): string | null => {
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const k = plain(key);
  const alike = ALIKE.find((g) => g.includes(k))?.find((x) => allowed.includes(x));
  if (alike) return alike;
  const near = allowed.map((a) => {
    const n = plain(a);
    const part = Math.min(k.length, n.length) > 1 && (n.startsWith(k) || k.startsWith(n) || k.endsWith(n));
    return { a, d: n === k ? 0 : part ? 1 : distance(k, n), most: Math.min(2, (Math.max(k.length, n.length) - 1) / 2) };
  }).filter((x) => x.d <= x.most).sort((x, y) => x.d - y.d);
  return near[0]?.a ?? null;
};

/** DRAFT (#6012): why `args` can't be used as sent, naming each key `cmd` doesn't take; null when it takes them all. */
export const unknownArgs = (cmd: AgentCmd, args: Record<string, unknown>, allowed = Object.keys((ARG_KEYS as Record<string, object>)[cmd])): string | null => {
  const bad = Object.keys(args).filter((k) => args[k] !== undefined && !allowed.includes(k) && PARSER_ANSWERS[cmd] !== k);
  if (!bad.length) return null;
  const near = bad.length === 1 ? nearestKey(bad[0], allowed.filter((k) => args[k] === undefined)) : null;
  return `${cmd} takes no ${bad.map((k) => `args.${k}`).join(' or ')}, so it did not run.${near ? ` Did you mean args.${near}?` : ''}`
    + ` It takes ${allowed.length ? allowed.map((k) => `args.${k}`).join(', ') : 'no args'}.`
    + (bad.includes('confirm') && NO_PREVIEW.includes(cmd) ? ' It has no preview: it writes as soon as it runs.' : '');
};

/** DRAFT (#6012): why `outer`'s keys can't be used: one of them is an argument (or close to one) sent beside `args`.
 *  `own` are the keys that belong out there. A key that is neither is left to the caller. */
export const misplacedArg = (cmd: string, outer: Record<string, unknown>, own: readonly string[]): string | null => {
  const allowed = Object.keys((ARG_KEYS as Record<string, object | undefined>)[cmd] ?? {});
  for (const key of Object.keys(outer)) {
    if (own.includes(key) || outer[key] === undefined) continue;
    const name = allowed.includes(key) ? key : nearestKey(key, allowed);
    if (name) return `${cmd} did not run: ${key} was sent beside args. Put it inside, as args: { ${name}: … }.`;
  }
  return null;
};
