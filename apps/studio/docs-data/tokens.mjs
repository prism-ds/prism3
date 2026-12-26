/**
 * The token pages' data (#5983): one row per token a hosted brand ships, with its value and measured contrast in each of
 * the brand's modes. Read from the engine's committed output, `<brand>.tokens.json` for values and ratios and
 * `<brand>.ai.json` for the words, never typed here. `docs-tokens.mjs` draws the pages.
 *
 * Ratios are printed as the engine recorded them and never measured again here; `test-docs-tokens.ts` does that. A file
 * can hold a second brand (Prism3's holds an example one): its modes and its own palettes are left out, so a page shows
 * the brand it names. `requirement` and `mode_overrides` name those modes in prose, so a row carries the same facts from
 * the token file instead: a mode's own `description` too, since a floor in the first mode's sentence can be another in
 * the next.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOSTED } from '../registry-hosted.mjs';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../packages/engine/out');
const read = (file) => JSON.parse(readFileSync(resolve(OUT, file), 'utf8'));

/** The tiers of `<brand>.ai.json`, in the order it writes them. Color roles there drop the leading `color.`. */
const TIERS = ['color', 'typography', 'layout', 'motion', 'gradient', 'primitives'];
const WORDS = ['$description', 'meaning', 'when_to_use', 'avoid_when', 'usage_limit', 'intent', 'consume'];

const ratio = (n) => `${n}:1`;

/** One hosted brand's token pages: `{ brand, root, modes, rows }`. A row is `{ path, tier, type, words, values, pairs }`:
 *  `values[mode]` holds the emitted `value`, the literal it resolves to, and, where the engine measured one, the printed
 *  `ratio`, its floor and what it was measured against. `pairs` are the role's contrast contracts in the first mode. */
export const tokenPages = (brand) => {
  if (!HOSTED.includes(brand)) throw new Error(`docs-data/tokens: ${brand} is not a hosted brand`);
  const tree = read(`${brand}.tokens.json`), meta = read(`${brand}.ai.json`);
  const { root, brands = [] } = tree.$extensions.prism3;
  const guests = brands.filter((b) => b.name !== brand);
  const guestModes = guests.flatMap((b) => Object.values(b.modes));
  const token = (path) => path.split('.').reduce((node, key) => node?.[key], tree[root]);
  const inMode = (t, mode) => t.$extensions?.prism3?.modes?.[mode];
  const valueIn = (t, mode) => inMode(t, mode)?.$value ?? t.$value;
  const literal = (value, mode) => {
    const alias = typeof value === 'string' && /^\{[^.}]+\.([^}]+)\}$/.exec(value);
    return alias ? literal(valueIn(token(alias[1]), mode), mode) : value;
  };
  const modes = ['light', ...new Set(Object.keys(meta.color).flatMap((k) => Object.keys(token(`color.${k}`).$extensions.prism3.modes ?? {})))].filter((m) => !guestModes.includes(m));

  const row = (tier, key, words) => {
    const path = tier === 'color' ? `color.${key}` : key;
    const t = token(path);
    const varies = t.$extensions?.prism3?.modes ? modes : ['light'];
    return {
      path, tier, type: t.$type,
      words: Object.fromEntries(WORDS.filter((w) => words[w] !== undefined).map((w) => [w.replace('$', ''), words[w]])),
      values: Object.fromEntries(varies.map((mode) => {
        const measured = mode === 'light' ? t.$extensions.prism3 : (inMode(t, mode) ?? t.$extensions.prism3);
        const value = valueIn(t, mode);
        const contrast = measured.contrast !== undefined && measured.against !== 'self'
          ? { ratio: ratio(measured.contrast), against: measured.against, ...(measured.min ? { floor: ratio(measured.min) } : {}) } : {};
        // What the engine says of this mode, where it says something of its own; its CSS for a value CSS can't be read off
        // (a gradient's kind and color space); and the faces to fall back to.
        const own = { words: mode === 'light' ? undefined : inMode(t, mode)?.description, css: measured.css, fallback: measured.fallbackStack };
        return [mode, { value, literal: literal(value, mode), ...contrast, ...Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined)) }];
      })),
      pairs: (words.contrast_with ?? []).map((c) => ({ token: c.token, ratio: ratio(c.ratio), floor: c.min })),
    };
  };
  const rows = TIERS.flatMap((tier) => Object.entries(meta[tier] ?? {}).map(([key, words]) => [tier, key, words]))
    .filter(([, key]) => !guests.some((g) => key.split('.').some((part) => part.startsWith(`${g.name}-`))))
    .map(([tier, key, words]) => row(tier, key, words));
  return { brand, root, modes, rows };
};

/** Every hosted brand's token pages. */
export const allTokenPages = () => HOSTED.map(tokenPages);
