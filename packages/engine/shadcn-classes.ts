/**
 * Prism3 — THE PINNED SHADCN CLASSES, PER STYLE (#5989).
 *
 *   npx tsx packages/engine/shadcn-classes.ts --check <dir> [--project <components.json>]    # the pin against a fresh download
 *   npx tsx packages/engine/shadcn-classes.ts --accept <dir> --project <components.json>     # rewrite the pin from it
 *
 * shadcn/ui ships its components as source, in several styles, and the theme's rules are tied to the class names that
 * source uses. `schema/shadcn-classes.json` pins, for each style the theme is checked on, the classes that matter to
 * them, as the registry served them on `readOn`:
 *
 *   tokens   every class in the style's components that draws text, a fill, a border or a ring in `destructive`, or a
 *            faded `ring` (`THEMED`), with the components that use it. A new form of the focus ring shows up here.
 *   button   the class attribute the Button and the Badge render, per variant, and the Button's per-size classes.
 *   badge    `cn` has dropped the classes a later one replaces, as it does in a project (`mergeClasses`).
 *   defaultStyle   the style `npx shadcn init -d` writes into a new project's `components.json`.
 *
 * `lint-shadcn-contrast.ts` compiles these classes with the stock Tailwind and measures them in Chromium, so a rule is
 * held against what each style renders and not against a class string retyped here.
 *
 * TO REFRESH, in an empty directory (the names come from https://ui.shadcn.com/r/index.json, every `registry:ui` item):
 *   for s in new-york-v4 base-nova radix-nova; do mkdir -p $s; for n in <names>; do
 *     curl -sf https://ui.shadcn.com/r/styles/$s/$n.json -o $s/$n.json; done; done
 *   npx shadcn@latest init -d -n <project>          # writes the components.json `--project` reads
 * A style's missing component is normal: `questionnaire` is not in `new-york-v4`. The download is read as text and
 * never run. No gate downloads it: CI runs offline, and `shadcn-vars.ts` reports the default style the same way.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isEntry } from './entry-point.ts';

export const CLASSES_PATH = resolve(dirname(fileURLToPath(import.meta.url)), 'schema/shadcn-classes.json');
/** The older style a project made before nova has, and nova on both of the component libraries shadcn offers for it. */
export const SHADCN_STYLES = ['new-york-v4', 'base-nova', 'radix-nova'] as const;

export type StyleClasses = {
  tokens: Record<string, string[]>;
  button: { variant: Record<string, string>; size: Record<string, string> };
  badge: { variant: Record<string, string> };
};
export type ShadcnClasses = { note: string; readOn: string; source: string; defaultStyle: string; styles: Record<string, StyleClasses> };

const byCodePoint = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
/** A class the theme's component rules may have to reach, whatever variants precede it. */
const THEMED = /(?:^|:)(?:ring-ring\/\d+|(?:ring|border|bg|text)-destructive(?:\/\d+)?!?)$/;

/** Class strings in a component's source: every string literal, split on spaces. */
export const themedTokens = (source: string): string[] =>
  [...new Set([...source.matchAll(/"([^"\n]*)"|`([^`]*)`|'([^'\n]*)'/g)].flatMap((m) => (m[1] ?? m[2] ?? m[3] ?? '').split(/\s+/)).filter((c) => THEMED.test(c)))];

/** The property a class sets, for the ones a Button or Badge variant replaces; undefined for the rest, which all stay. */
const groupOf = (utility: string): string | undefined => {
  const u = utility.replace(/\/\d+$/, '');
  if (/^ring-(?:\d|\[)/.test(u)) return undefined; // a width
  const color = /^(bg|text|ring|border)-(?:background|foreground|card|primary|secondary|muted|accent|destructive|input|ring|border|white|transparent)/.exec(u);
  return color ? color[1] : /^rounded(?:-(?!t|b|l-|r-)|$)/.test(u) ? 'rounded' : undefined;
};
/** `cn(base, variant, size)`: a later class drops an earlier one that sets the same property under the same variants. */
export const mergeClasses = (...parts: string[]): string => {
  const all = parts.join(' ').split(/\s+/).filter(Boolean);
  const key = (c: string): string | undefined => {
    // The utility is what follows the last colon outside brackets.
    let depth = 0, cut = 0;
    for (let i = 0; i < c.length; i++) { if ('[('.includes(c[i]!)) depth++; else if ('])'.includes(c[i]!)) depth--; else if (c[i] === ':' && !depth) cut = i + 1; }
    const g = groupOf(c.slice(cut));
    return g && `${c.slice(0, cut)}${g}`;
  };
  const keys = all.map(key);
  return all.filter((_, i) => !keys[i] || keys.lastIndexOf(keys[i]) === i).join(' ');
};

/** A `cva(…)` recipe's base string and one named group of variants, read as text. */
const recipe = (source: string, group: string): { base: string; entries: Record<string, string> } => {
  const from = source.indexOf('cva(');
  const base = /^cva\(\s*"([^"]*)"/.exec(source.slice(from))?.[1];
  const at = source.indexOf(`${group}: {`, from);
  if (from < 0 || base === undefined || at < 0) throw new Error(`no cva base with a ${group} group`);
  const body = source.slice(at, source.indexOf('\n      }', at));
  const entries = Object.fromEntries([...body.matchAll(/(?:"([\w-]+)"|(\w+)):\s*"([^"]*)"/g)].map((m) => [m[1] ?? m[2]!, m[3]!]));
  if (!Object.keys(entries).length) throw new Error(`the ${group} group read as empty`);
  return { base, entries };
};

/** One style's pin, from its registry items' sources by component name. */
export const styleClasses = (sources: Readonly<Record<string, string>>): StyleClasses => {
  const tokens: Record<string, string[]> = {};
  for (const name of Object.keys(sources).sort(byCodePoint)) for (const t of themedTokens(sources[name]!)) (tokens[t] ??= []).push(name);
  const variants = (name: string): Record<string, string> => {
    const { base, entries } = recipe(sources[name] ?? '', 'variant');
    return Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, mergeClasses(base, v)]));
  };
  return {
    tokens: Object.fromEntries(Object.entries(tokens).sort(([a], [b]) => byCodePoint(a, b))),
    button: { variant: variants('button'), size: recipe(sources['button'] ?? '', 'size').entries },
    badge: { variant: variants('badge') },
  };
};

/** The `style` a project's `components.json` names. */
export const projectStyle = (text: string): string => {
  const s = /"style"\s*:\s*"([\w-]+)"/.exec(text)?.[1];
  if (!s) throw new Error('no "style" in the project\'s components.json');
  return s;
};
/** The pinned default style against a new project's, by name. */
export const defaultStyleDiff = (pinned: string, now: string): string[] =>
  (pinned === now ? [] : [`DEFAULT STYLE ${pinned} → ${now}: a new project gets another style, so pin its classes (shadcn-classes.ts) and update the README's sizes`]);

export const readClasses = (): ShadcnClasses => JSON.parse(readFileSync(CLASSES_PATH, 'utf8')) as ShadcnClasses;

const readStyle = (dir: string): StyleClasses => styleClasses(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => {
  let item: { files?: Array<{ content?: string }> };
  try { item = JSON.parse(readFileSync(join(dir, f), 'utf8')) as typeof item; } catch { return []; } // a 404 page saved as .json
  return item.files ? [[f.slice(0, -'.json'.length), item.files.map((x) => x.content ?? '').join('\n')]] : [];
})));

if (isEntry(import.meta.url)) {
  const after = (flag: string): string | undefined => { const i = process.argv.indexOf(flag); return i > 0 ? process.argv[i + 1] : undefined; };
  const accept = process.argv.includes('--accept'), dir = after('--accept') ?? after('--check'), project = after('--project');
  if (!dir || !SHADCN_STYLES.every((s) => existsSync(join(dir, s))) || (accept && !project)) {
    console.error(`✗ shadcn classes: give a directory holding ${SHADCN_STYLES.join(', ')} (see this file's header)${accept ? ', and --project <components.json>' : ''}`);
    process.exit(1);
  }
  const styles = Object.fromEntries(SHADCN_STYLES.map((s) => [s, readStyle(join(dir, s))]));
  if (accept) {
    const pin: ShadcnClasses = {
      note: 'Written by packages/engine/shadcn-classes.ts --accept only. The shadcn/ui classes the theme\'s component rules must reach, per style; that file says what each part is and how to refresh it.',
      readOn: after('--read-on') ?? new Date().toISOString().slice(0, 10),
      source: 'https://ui.shadcn.com/r/styles/<style>/<component>.json',
      defaultStyle: projectStyle(readFileSync(project!, 'utf8')), styles,
    };
    writeFileSync(CLASSES_PATH, `${JSON.stringify(pin, null, 2)}\n`);
    console.log(`✓ pinned the classes of ${SHADCN_STYLES.join(', ')}; a new project gets ${pin.defaultStyle}`);
  } else {
    const pin = readClasses(), out = project ? defaultStyleDiff(pin.defaultStyle, projectStyle(readFileSync(project, 'utf8'))) : [];
    for (const s of SHADCN_STYLES) {
      const was = pin.styles[s]!, now = styles[s]!;
      for (const t of Object.keys(now.tokens)) if (!(t in was.tokens)) out.push(`${s}: ADDED ${t} (${now.tokens[t]!.join(', ')})`);
      for (const t of Object.keys(was.tokens)) if (!(t in now.tokens)) out.push(`${s}: DROPPED ${t} (${was.tokens[t]!.join(', ')})`);
      for (const [what, a, b] of [['Button variant', was.button.variant, now.button.variant], ['Button size', was.button.size, now.button.size], ['Badge variant', was.badge.variant, now.badge.variant]] as const) {
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) out.push(`${s}: ${what} ${k} CHANGED\n      was ${a[k]}\n      now ${b[k]}`);
      }
    }
    for (const l of out) console.error(`    ${l}`);
    console.log(out.length ? `✗ shadcn classes: ${out.length} change(s) since ${pin.readOn}` : `✓ shadcn classes match the pin of ${pin.readOn}${project ? `, default style ${pin.defaultStyle} included` : ''}`);
    process.exit(out.length ? 1 : 0);
  }
}
