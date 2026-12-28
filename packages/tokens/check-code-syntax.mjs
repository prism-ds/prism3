/**
 * CODE SYNTAX GATE (#4667) — does every Figma variable the engine emits name, as its WEB code syntax, the custom
 * property the shippable token CSS defines for the same token?
 *
 *   node packages/tokens/check-code-syntax.mjs        (part of `npm run -w @prism3/tokens check:package`)
 *
 * Figma's own MCP hands an agent a variable's code syntax in place of its path. Apply Theme writes the one the
 * engine's Figma emission states (`packages/engine/code-syntax.ts`); `apps/plugin/test-readback-parity.ts` holds the
 * file Apply Theme leaves to that emission, CODE SYNTAX arm. This gate holds the emission to the CSS:
 *
 *     the shippable CSS  ⇐ this gate ⇒  the Figma emission  ⇐ test:readback-parity ⇒  Apply Theme's file
 *
 * ── the two sides, read independently (docs/34) ────────────────────────────────────────────────
 *
 *   CSS       the house brand's shippable CSS, built here by `sd.ship.mjs`'s own `buildShip()` (stock Style
 *             Dictionary, `name/kebab`), every `--pds3-…` declared in any mode block. Read as text; nothing here
 *             asks Style Dictionary what a name would be.
 *   EMISSION  every variable in the committed `packages/engine/out/figma/prism3/*.json`, with the `codeSyntax`
 *             the engine stamped on it.
 *
 * The link between a variable and a property is written out HERE, not imported: a Figma variable is named by its DTCG
 * path with `/` for `.` (`figma-names.ts`), and stock Style Dictionary names a property by the same path with `-`, so
 * `pds3/color/text/primary` is `--pds3-color-text-primary`. `check-package.mjs` writes the contract side the same way.
 * The engine's join and this one are two spellings of one rule; DEDUPLICATING THEM DELETES THE GATE.
 *
 * ── the arms ────────────────────────────────────────────────────────────────────────────────────
 *
 *   [SHIPPED]     a variable whose property the CSS declares carries exactly `{ WEB: "var(--<that property>)" }`.
 *   [NAMED]       a variable carrying a code syntax names a property the CSS declares, as `var(--…)`, WEB only.
 *   [UNSHIPPED]   a variable whose property the CSS does not declare carries none, and is one of `UNSHIPPED` below:
 *                 the owner's open question (#4667), so a new one fails here until it is asked, not named by guess.
 *                 An entry that matches no emitted variable fails too, so the list cannot outlive its subject.
 *   [ONE VALUE]   a variable emitted in several mode files carries the same code syntax in each.
 *   [FLOOR]       the emission carries a code syntax at all, so two empty sides cannot agree.
 *   [DESCRIPTION] no emitted variable's description, in ANY brand's emission, carries that variable's own code
 *                 name: its property spelled out here (`<path with ->`, with or without `--`, on a name boundary,
 *                 #4750) or the code syntax stamped on it. The owner
 *                 decision on #4667 (2026-11-30): the name goes in the code syntax field and never into the
 *                 description, which stays exactly as it was. Every brand directory under `out/figma/` must be read
 *                 and hold variables, so a brand that drops out of the scan fails here rather than passing empty.
 *
 * WHY [DESCRIPTION] IS A PROPERTY AND NOT A DIFF (docs/34). The owner asked that descriptions stay byte-identical to
 * what main writes. A diff against the merge base answers that once, for the PR that adds the stamp, and then
 * compares main with itself; a committed pin of every description would have to be re-accepted by every PR that
 * rewords one, so it would stop guarding this and start guarding wording. What the decision forbids is narrower and
 * lasts: a code name inside a description. This arm reads only the description text and the variable's name, so the
 * stamp cannot move it: an engine that appended the name to the description and regenerated would move the emission
 * and readback parity's two sides together (both green), and fail here. The Apply Theme side of the same rule is
 * `apps/plugin/test-readback-parity.ts`'s `description (#4667)` arm, over the file the executor leaves.
 *
 * WHERE THE COVERAGE STOPS (docs/34 shape 17). Both sides descend from the engine's one token tree: a token renamed in
 * the tree renames the variable and the property together, and this gate passes, which is the point (they cannot
 * drift). It does not judge whether a name is a good one. Only the house brand ships CSS, so only its emission is
 * held here; the other brands' variables are stamped by the same engine code, which `test.ts` and readback parity cover.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildShip, BRAND } from './sd.ship.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const FIGMA_OUT = resolve(here, '../engine/out/figma', BRAND);

/**
 * The emitted variables with no shipped property, and why — #4667's owner question, by the tail below the brand root.
 * A pattern ending `/` matches every variable under it. Changing this list is an owner decision, not a fix.
 */
const UNSHIPPED = [
  ['core/font/style/', 'the cut name Figma text styles bind (`Semi Bold Italic`); CSS writes weight and style apart'],
  ['grid/columns', 'one variable per layout mode in Figma; the CSS spells a property per breakpoint (`--pds3-grid-<bp>-columns`)'],
  ['grid/gutter', 'as grid/columns'],
  ['grid/margin', 'as grid/columns'],
  ['grid/card-gap', 'as grid/columns (#2934)'],
  ['motion/spring/', 'one EASING variable in Figma; the CSS splits each spring into `-easing-` and `-duration-`'],
  ['font-fluid/', 'the fluid font size per type-set mode; the CSS ships the typography composite, not the size alone'],
];

let failed = 0;
const ok = (cond, msg, detail = []) => {
  if (cond) { console.log(`  ✓ ${msg}`); return; }
  failed++;
  console.error(`  ✗ ${msg}`);
  for (const d of detail.slice(0, 12)) console.error(`      ${d}`);
  if (detail.length > 12) console.error(`      … and ${detail.length - 12} more`);
};

// ── the CSS side ────────────────────────────────────────────────────────────────────────────────
const cssFile = await buildShip();
const css = readFileSync(cssFile, 'utf8');
const declared = new Set([...css.matchAll(/(--pds3-[A-Za-z0-9_-]+)\s*:/g)].map((m) => m[1]));
console.log(`code syntax (#4667): ${declared.size} properties declared in ${cssFile.slice(resolve(here, '../..').length + 1)}`);

// ── the emission side ───────────────────────────────────────────────────────────────────────────
/** name → every code syntax it carries, one per mode file, as text (`{}` for none). */
const emitted = new Map();
/** The `brand` layer's twins (#4472): a Figma layer, never a token, so none ships a property and none carries a code
 *  syntax (docs/47 §2.18, decided 2026-12-11). Held to that here rather than listed as unshipped one by one. */
const twins = [];
for (const f of readdirSync(FIGMA_OUT).filter((x) => x.endsWith('.json')).sort()) {
  const j = JSON.parse(readFileSync(join(FIGMA_OUT, f), 'utf8'));
  if (j.$collection === 'brand') { twins.push(...(j.variables ?? [])); continue; }
  for (const v of j.variables ?? []) {
    const seen = emitted.get(v.name) ?? [];
    seen.push(JSON.stringify(v.codeSyntax ?? {}));
    emitted.set(v.name, seen);
  }
}
console.log(`  ${emitted.size} variables emitted in out/figma/${BRAND}`);
ok(twins.every((v) => v.codeSyntax === undefined), `[BRAND LAYER] none of the ${twins.length} brand twin rows carries a code syntax (§2.18)`, twins.filter((v) => v.codeSyntax !== undefined).map((v) => v.name));

/** The property a variable's token is declared as, written out: the path with `-`. See the header. */
const propertyOf = (name) => `--${name.split('/').join('-')}`;
const tailOf = (name) => name.split('/').slice(1).join('/');
const unshippedEntry = (name) => UNSHIPPED.find(([p]) => (p.endsWith('/') ? tailOf(name).startsWith(p) : tailOf(name) === p));

const wrongShipped = [], wrongNamed = [], wrongUnshipped = [], unlisted = [], split = [];
const entryHits = new Map(UNSHIPPED.map(([p]) => [p, 0]));
let carrying = 0;
for (const [name, all] of emitted) {
  if (new Set(all).size > 1) split.push(`${name}: ${[...new Set(all)].join(' vs ')}`);
  const cs = JSON.parse(all[0]);
  const keys = Object.keys(cs);
  if (keys.length) carrying++;
  const prop = propertyOf(name);
  if (declared.has(prop)) {
    const want = JSON.stringify({ WEB: `var(${prop})` });
    if (all[0] !== want) wrongShipped.push(`${name}: carries ${all[0]}, the CSS declares ${prop}`);
  } else {
    const entry = unshippedEntry(name);
    if (entry) entryHits.set(entry[0], entryHits.get(entry[0]) + 1);
    if (keys.length) wrongUnshipped.push(`${name}: carries ${all[0]}, but the CSS declares no ${prop}`);
    else if (!entry) unlisted.push(`${name}: the CSS declares no ${prop}, and UNSHIPPED does not list it`);
  }
  if (keys.length) {
    const m = /^var\((--[A-Za-z0-9_-]+)\)$/.exec(cs.WEB ?? '');
    if (keys.join() !== 'WEB' || !m || !declared.has(m[1])) wrongNamed.push(`${name}: ${all[0]}`);
  }
}
const stale = [...entryHits].filter(([, n]) => n === 0).map(([p]) => `${p}: matches no emitted variable without a shipped property`);

ok(wrongShipped.length === 0, `[SHIPPED] every variable whose property the CSS declares carries it as its WEB code syntax — ${wrongShipped.length} off`, wrongShipped);
ok(wrongNamed.length === 0, `[NAMED] every code syntax is WEB only and names a property the CSS declares — ${wrongNamed.length} off`, wrongNamed);
ok(wrongUnshipped.length === 0, `[UNSHIPPED] no variable without a shipped property carries a code syntax — ${wrongUnshipped.length} off`, wrongUnshipped);
ok(unlisted.length === 0, `[UNSHIPPED] every variable without a shipped property is on the owner's list (${UNSHIPPED.length} entries) — ${unlisted.length} unlisted`, unlisted);
ok(stale.length === 0, `[UNSHIPPED] every list entry still matches an emitted variable — ${stale.length} stale`, stale);
ok(split.length === 0, `[ONE VALUE] each variable carries one code syntax across its mode files — ${split.length} split`, split);
// ── [DESCRIPTION]: every brand's emission, every variable (the owner decision on #4667, 2026-11-30) ──
const FIGMA_ROOT = resolve(here, '../engine/out/figma');
const brandDirs = readdirSync(FIGMA_ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
/**
 * Does description `d` carry variable `name`'s own code name? The bare property (`<path with ->`), with or without
 * its leading `--`, so `var(--…)` is covered too, bounded on both sides by a character no name holds (#4750): a
 * longer name that only starts or ends with this one (`…-brand-subtle` cited in `…-brand`'s description) is another
 * property, not this one. Case-sensitive, as custom properties are. The stamped WEB code syntax still counts as
 * itself, whole, so nothing the arm caught before #4750 slips now.
 */
const NAME_CHAR = '[A-Za-z0-9_-]';
const carriesOwnName = (name, web, d) => {
  const bare = propertyOf(name).slice(2).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`(?<!${NAME_CHAR})(?:--)?${bare}(?!${NAME_CHAR})`).test(d)) return propertyOf(name).slice(2);
  return web && d.includes(web) ? web : undefined;
};
// The matcher, against cases typed here rather than derived from it (docs/34): each must hold or the arm is blind.
const MATCHER_CASES = [
  ['pds3/color/text/primary', 'Body text. Read it as pds3-color-text-primary.', true, 'the bare name, no `--`'],
  ['pds3/color/text/primary', 'Body text; var(--pds3-color-text-primary).', true, 'the var(--…) form'],
  ['pds3/color/text/primary', 'Body text, --pds3-color-text-primary', true, 'the --name at the end'],
  ['pds3/color/brand', 'Pairs with --pds3-color-brand-subtle on hover.', false, 'a longer name that starts with this one'],
  ['pds3/color/brand', 'Pairs with pds3-color-brand-subtle on hover.', false, 'a longer bare name that starts with this one'],
  ['pds3/color/brand', 'See x-pds3-color-brand.', false, 'a longer name that ends with this one'],
  ['pds3/color/brand', 'See PDS3-COLOR-BRAND.', false, 'another case, which names no custom property'],
];
const matcherOff = MATCHER_CASES.filter(([n, d, want]) => !!carriesOwnName(n, undefined, d) !== want).map(([n, d, want, why]) => `${why}: ${n} in ${JSON.stringify(d)} should ${want ? '' : 'not '}match`);
ok(matcherOff.length === 0, `[DESCRIPTION] the own-name matcher holds its ${MATCHER_CASES.length} hand-typed cases (#4750) — ${matcherOff.length} off`, matcherOff);
const namedInDescription = [], emptyBrands = [];
let scanned = 0;
for (const b of brandDirs) {
  let inBrand = 0;
  for (const f of readdirSync(join(FIGMA_ROOT, b)).filter((x) => x.endsWith('.json')).sort()) {
    const j = JSON.parse(readFileSync(join(FIGMA_ROOT, b, f), 'utf8'));
    for (const v of j.variables ?? []) {
      inBrand++;
      const d = String(v.description ?? '');
      const own = carriesOwnName(v.name, v.codeSyntax?.WEB, d);
      if (own) namedInDescription.push(`${b}/${f} ${v.name}: the description carries ${own} — ${JSON.stringify(d.slice(0, 120))}`);
    }
  }
  if (inBrand === 0) emptyBrands.push(b);
  scanned += inBrand;
}
ok(brandDirs.includes(BRAND) && brandDirs.length > 1 && emptyBrands.length === 0,
  `[DESCRIPTION] every brand's emission is read and holds variables (${brandDirs.join(', ')})${emptyBrands.length ? ` — empty: ${emptyBrands.join(', ')}` : ''}`);
ok(namedInDescription.length === 0,
  `[DESCRIPTION] no description carries its variable's own code name, across ${scanned} emitted variables in ${brandDirs.length} brands — ${namedInDescription.length} do`, namedInDescription);
ok(carrying > 0, `[FLOOR] ${carrying} of ${emitted.size} variables carry a code syntax; ${[...entryHits.values()].reduce((a, b) => a + b, 0)} have no shipped property`);
console.log(`  coverage stops at the engine's token tree, which names both sides, and at the house brand, the one that ships CSS`);

console.log(failed ? `\n✗ code syntax: ${failed} assertion(s) failed` : '\ncode syntax: all assertions pass');
process.exit(failed ? 1 : 0);
