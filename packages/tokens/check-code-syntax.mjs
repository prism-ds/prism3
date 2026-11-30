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
for (const f of readdirSync(FIGMA_OUT).filter((x) => x.endsWith('.json')).sort()) {
  const j = JSON.parse(readFileSync(join(FIGMA_OUT, f), 'utf8'));
  for (const v of j.variables ?? []) {
    const seen = emitted.get(v.name) ?? [];
    seen.push(JSON.stringify(v.codeSyntax ?? {}));
    emitted.set(v.name, seen);
  }
}
console.log(`  ${emitted.size} variables emitted in out/figma/${BRAND}`);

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
ok(carrying > 0, `[FLOOR] ${carrying} of ${emitted.size} variables carry a code syntax; ${[...entryHits.values()].reduce((a, b) => a + b, 0)} have no shipped property`);
console.log(`  coverage stops at the engine's token tree, which names both sides, and at the house brand, the one that ships CSS`);

console.log(failed ? `\n✗ code syntax: ${failed} assertion(s) failed` : '\ncode syntax: all assertions pass');
process.exit(failed ? 1 : 0);
