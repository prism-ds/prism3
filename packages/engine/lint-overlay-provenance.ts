/**
 * OVERLAY PROVENANCE GATE (#1257) — an overlay leaf's provenance describes ITS OWN value, not the
 * base mode's.
 *
 *   npx tsx packages/engine/lint-overlay-provenance.ts
 *
 * THE DEFECT THIS CATCHES. `emit-dtcg-overlay.ts` built a mode's leaf as
 * `{ ...projectLeaf(n), ...m, $value: m.$value }` — the mode entry spread over the leaf's TOP level.
 * A mode entry's fields (`contrast`, `against`, `min`) live under `$extensions.prism3` on a leaf, so
 * the spread put the mode's CORRECT rating outside `$extensions` as a stray sibling of `$type` that
 * no consumer reads, and left the BASE mode's `aliasOf` and `contrast` under `$extensions` beside a
 * value they do not describe. Measured on `main` immediately before the fix:
 *
 *     2369 aliased colour leaves across all twelve overlays — EVERY ONE — naming a path its own
 *     `$value` does not resolve to. `$value: "{refds.core.palette.white}"` beside
 *     `aliasOf: "refds.core.palette.neutral.050"`. 2057 also carried a stale `contrast`.
 *
 * WHY EVERY EXISTING GATE PASSED IT. Nothing was computed wrongly — the mode's rating was present the
 * whole time, 163/163 correct in `ref-legacy.hc-light`, merely filed at the wrong depth. `regen --check`
 * compares bytes of what the engine writes and the engine wrote the wrong thing consistently.
 * `lint-overlay-completeness.ts` (#708) asks WHICH leaves are in an overlay and what their `$value`
 * is, which were both right. `lint-ratio-truth.ts` (#956) recomputes ratios from the CANONICAL tree
 * and never opens an overlay. The projected files are the artifact a conforming consumer is told to
 * read standalone, and no gate had ever asked whether a leaf there is internally consistent.
 *
 * ── SINCE #2552: THE SUBJECT IS THE METADATA-KEEPING OVERLAY ───────────────────────────────────
 *
 * The committed overlays are now the clean consumer set and carry no `$extensions`, so there is no
 * provenance in them to be wrong (`lint-consumer-build.ts` holds that). Provenance still ships in ONE
 * place: the studio's internal "Include build metadata" export, which is `buildOverlay` with its
 * extensions kept. So ACTUAL is that overlay, computed here from the COMMITTED canonical tree, and the
 * #1257 defect stays caught where it can still occur.
 *
 * ── INDEPENDENCE (docs/34) — READ BEFORE CHANGING ANY COMPARISON BELOW ──────────────────────────
 *
 *   ACTUAL   — the projector's metadata-keeping OVERLAY (`buildOverlay`), run over the committed
 *              canonical tree. The projector is the SUBJECT, so calling it for ACTUAL is the point.
 *   EXPECTED — the emitted CANONICAL tree (`<brand>.tokens.json`), written by `tree.ts`, which the
 *              overlay projector does not write and this gate reads by its own traversal.
 *
 * Two artifacts, two producers. Arm B compares them directly, which is the strong claim: the
 * overlay's provenance must name what the canonical tree says that mode's value IS.
 *
 * WHAT MUST NEVER BE DONE HERE, because each turns the gate into agreement with itself:
 *
 *   ✗ calling `buildOverlay()` or `modeLeaf()` to compute what a leaf SHOULD contain (EXPECTED) — the #1257 bug
 *     would be reproduced on both sides and reported as a pass (`docs/34` shape 2);
 *   ✗ deriving EXPECTED from the overlay leaf's own `$extensions` — that is the field under test;
 *   ✗ resolving an alias through `emit-dtcg.ts`'s resolver. Arm A walks the palette itself, below.
 *
 * ARM A'S STATED LIMIT, because it is smaller than it looks and saying so is the point. It resolves
 * `aliasOf` and `$value` through the palette INDEPENDENTLY of the emitter and compares the two hexes,
 * which catches the shipped defect at full width. It would NOT catch a future writer that derived
 * `aliasOf` by stripping the braces off `$value` — the two would agree by construction (`docs/34`
 * shape 17, both sides descending from one producer). Arm B is what covers that case, and it is the
 * reason both arms exist rather than the stronger one alone.
 *
 * ── THE ARMS ────────────────────────────────────────────────────────────────────────────────────
 *
 *   A  SELF-CONSISTENT — the leaf's `aliasOf` and its `$value` resolve, through the palette, to the
 *                        SAME colour. Resolution is this file's own walker over the canonical tree.
 *   B  AGREES WITH THE CANONICAL TREE — the leaf's `aliasOf` and `contrast` equal what the canonical
 *                        tree's `modes[mode]` entry declares for that same token path. This is the
 *                        cross-artifact arm and the one that survives a shape-17 refactor.
 *   C  NO STRAY TOP-LEVEL FIELDS — a leaf carries only `$`-prefixed keys. The old spread's visible
 *                        signature was `contrast`/`against`/`min` sitting beside `$type`; a leaf that
 *                        grows one again has had the merge reverted, whatever the values say.
 *   D  THE MODE ENTRY CARRIES ITS OWN `aliasOf` — checked on the canonical tree, upstream of the
 *                        projector. This is the #1257 CAUSE rather than its symptom: before the fix
 *                        no colour mode entry had an `aliasOf` at all, so the overlay had nothing
 *                        correct to copy and any fix confined to the projector would have had to
 *                        invent one. A see-through entry names a `tint` instead (#5792): the fill role and the
 *                        opacity step, which must resolve to the color it ships.
 *
 * FLOORS (`docs/34` shape 9). Every arm is a statement about a set and passes vacuously over an empty
 * one — a renamed artifact or a changed extension shape would take the census to zero and this would
 * report clean. So: every discovered overlay must be READ, each must yield at least one aliased
 * colour leaf, and the corpus-wide aliased-leaf count has a floor well below today's 2369.
 *
 * SCOPE BY RULE, NOT BY LIST. Brands and modes are discovered from `out/`, and a leaf is in scope
 * because it HAS an `aliasOf` and a string `$value` — not because it is a colour. A future aliased
 * type is covered the day it is emitted, with no edit here.
 *
 * PURE-ADJACENT — reads the committed artifacts only, like `regen --check`.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildOverlay } from './emit-dtcg-overlay';

const OUT = join(import.meta.dirname, 'out');

type Node = Record<string, unknown>;

const isLeaf = (n: unknown): n is Node => !!n && typeof n === 'object' && '$value' in (n as Node);

/** Every `$value` leaf in a tree, by dotted path. One traversal, used for both artifacts. */
const leavesOf = (tree: unknown): Map<string, Node> => {
  const out = new Map<string, Node>();
  const walk = (n: unknown, p: string): void => {
    if (!n || typeof n !== 'object') return;
    if (isLeaf(n)) { out.set(p, n); return; }
    for (const [k, v] of Object.entries(n as Node)) walk(v, p ? `${p}.${k}` : k);
  };
  walk(tree, '');
  return out;
};

/**
 * Resolve a token PATH to the concrete value it ends at, following `{…}` aliases through the
 * canonical tree. This file's own resolver, deliberately — see the header's independence note.
 *
 * Returns `undefined` for a path that does not resolve, which arm A reports rather than skips: a
 * dangling alias is a defect in its own right, and skipping it would let a leaf whose provenance
 * names a nonexistent path pass as "nothing to compare" (`docs/34` shape 9's empty-set tell).
 *
 * The depth cap is not defensive decoration — an alias cycle would otherwise hang the gate, and a
 * gate that hangs is indistinguishable from one that is slow.
 */
const resolvePath = (canon: Map<string, Node>, path: string): unknown => {
  let cur = path;
  for (let hop = 0; hop < 16; hop++) {
    const leaf = canon.get(cur);
    if (!leaf) return undefined;
    const v = leaf.$value;
    if (typeof v === 'string' && /^\{.+\}$/.test(v)) { cur = v.slice(1, -1); continue; }
    return v;
  }
  return undefined;
};

/** A shipped color as `r,g,b,a`, from hex or `rgb()` / `rgba()`, the two notations `out/` holds. The alpha is kept to the
 *  two places both can carry. */
const rgbaOf = (v: unknown): string | undefined => {
  if (typeof v !== 'string') return undefined;
  const h = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(v), f = /^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)$/.exec(v);
  const of = (rgb: number[], a: number): string => `${rgb.join(',')},${a.toFixed(2)}`;
  if (h) return of([0, 2, 4].map((k) => parseInt(h[1].slice(k, k + 2), 16)), h[2] ? parseInt(h[2], 16) / 255 : 1);
  return f ? of([f[1], f[2], f[3]].map(Number), f[4] === undefined ? 1 : Number(f[4])) : undefined;
};
/** The color a tint's two references make in one mode, as `rgbaOf` writes it: the fill role's own value there, at the
 *  opacity step. `undefined` when either doesn't resolve, which the caller reports. */
const tintColor = (canon: Map<string, Node>, mode: string, tint: Node): string | undefined => {
  const at = (ref: unknown): string | undefined => typeof ref === 'string' && /^\{.+\}$/.test(ref) ? ref.slice(1, -1) : undefined;
  const fill = canon.get(at(tint.color) ?? '');
  const own = (((fill?.$extensions as Node | undefined)?.prism3 as Node | undefined)?.modes as Record<string, Node> | undefined)?.[mode]?.$value ?? fill?.$value;
  const color = rgbaOf(at(own) ? resolvePath(canon, at(own)!) : own), opacity = resolvePath(canon, at(tint.opacity) ?? '');
  return color?.endsWith(',1.00') && typeof opacity === 'number' ? color.replace(/1\.00$/, opacity.toFixed(2)) : undefined;
};

const brands = [...new Set(
  readdirSync(OUT).filter((f) => f.endsWith('.overlay.tokens.json')).map((f) => f.split('.')[0]),
)].sort();

if (!brands.length) {
  console.error('✗ no overlay artifacts found in packages/engine/out — this gate examined nothing, which is a failure, not a pass');
  process.exit(1);
}

const failures: string[] = [];
const perBrand: string[] = [];
let overlaysRead = 0;
let aliasedAsserted = 0;
let tinted = 0;

for (const brand of brands) {
  const canonPath = join(OUT, `${brand}.tokens.json`);
  const canonTree = JSON.parse(readFileSync(canonPath, 'utf8'));
  const canon = leavesOf(canonTree);

  // ---- ARM D: the CAUSE, checked upstream on the canonical tree ---------------------------------
  // Every colour mode entry must carry its own `aliasOf`. Before #1257 none did (measured: 729 colour
  // mode entries per brand, 0 with an alias), which is why the projector had nothing right to copy.
  // Asked here rather than only downstream because a projector fix alone would have had to invent the
  // value, and an invented provenance is worse than a stale one.
  let modeEntries = 0;
  let missingAlias = 0;
  for (const [path, leaf] of canon) {
    const modes = ((leaf.$extensions as Node | undefined)?.prism3 as Node | undefined)?.modes as Node | undefined;
    if (!modes) continue;
    for (const [mode, entry] of Object.entries(modes)) {
      const e = entry as Node;
      // Scoped to entries whose BASE leaf is aliased: a composite (shadow) has no `aliasOf` at either
      // tier and demanding one would be inventing a field, not restoring one.
      if (typeof ((leaf.$extensions as Node).prism3 as Node).aliasOf !== 'string') continue;
      modeEntries++;
      // A see-through entry has no single primitive to name: its provenance is `tint`, the fill role and the opacity step it
      // is made of (#5792). It counts only where those two, resolved here, are the color that ships.
      if (typeof e.aliasOf !== 'string' && e.tint !== undefined) {
        tinted++;
        const made = tintColor(canon, mode, e.tint as Node);
        if (made === undefined || made !== rgbaOf(e.$value)) failures.push(`${brand}: canonical leaf '${path}' mode '${mode}' says it is ${JSON.stringify(e.tint)}, which resolves to ${String(made)}, and it ships ${String(e.$value)} — its tint does not describe its value (#5792, arm D)`);
        continue;
      }
      if (typeof e.aliasOf !== 'string') {
        missingAlias++;
        if (missingAlias <= 3) failures.push(`${brand}: canonical leaf '${path}' mode '${mode}' carries no aliasOf, but its base leaf is aliased — the mode's value has no provenance for the overlay to copy (#1257 arm D)`);
      }
    }
  }
  if (missingAlias > 3) failures.push(`${brand}: …and ${missingAlias - 3} further canonical mode entries with no aliasOf (${missingAlias} of ${modeEntries})`);

  const notes: string[] = [];
  const files = readdirSync(OUT).filter((f) => f.startsWith(`${brand}.`) && f.endsWith('.overlay.tokens.json')).sort();
  for (const file of files) {
    const mode = file.slice(brand.length + 1, -'.overlay.tokens.json'.length);
    // ACTUAL: the metadata-keeping overlay for this mode (see the header's #2552 note), from the committed canonical tree.
    const overlay = leavesOf(buildOverlay(canonTree, mode));
    overlaysRead++;
    let aliased = 0;

    for (const [path, leaf] of overlay) {
      // ---- ARM C: no stray top-level descriptive fields ----------------------------------------
      const stray = Object.keys(leaf).filter((k) => !k.startsWith('$'));
      if (stray.length) failures.push(`${brand}/${mode}: leaf '${path}' carries non-$ top-level key(s) [${stray.join(', ')}] — the mode entry was spread over the leaf instead of merged into $extensions.prism3, which is #1257's exact signature`);

      const p3 = (leaf.$extensions as Node | undefined)?.prism3 as Node | undefined;
      const aliasOf = p3?.aliasOf;
      if (typeof aliasOf !== 'string' || typeof leaf.$value !== 'string') continue;
      aliased++;
      aliasedAsserted++;

      // ---- ARM A: aliasOf and $value resolve to the same colour --------------------------------
      const valuePath = /^\{.+\}$/.test(leaf.$value) ? leaf.$value.slice(1, -1) : undefined;
      if (valuePath === undefined) {
        failures.push(`${brand}/${mode}: leaf '${path}' declares aliasOf '${aliasOf}' but its $value is a literal, not an alias — provenance names a path the value does not travel`);
        continue;
      }
      const viaValue = resolvePath(canon, valuePath);
      const viaAlias = resolvePath(canon, aliasOf);
      if (viaValue === undefined) failures.push(`${brand}/${mode}: leaf '${path}' has $value '{${valuePath}}', which does not resolve in the canonical tree`);
      else if (viaAlias === undefined) failures.push(`${brand}/${mode}: leaf '${path}' has aliasOf '${aliasOf}', which does not resolve in the canonical tree`);
      else if (JSON.stringify(viaValue) !== JSON.stringify(viaAlias))
        failures.push(`${brand}/${mode}: leaf '${path}' provenance disagrees with its own value — aliasOf '${aliasOf}' resolves to ${JSON.stringify(viaAlias)}, $value '{${valuePath}}' resolves to ${JSON.stringify(viaValue)} (#1257 arm A)`);

      // ---- ARM B: agrees with the canonical tree's own mode entry ------------------------------
      const canonLeaf = canon.get(path);
      const entry = ((canonLeaf?.$extensions as Node | undefined)?.prism3 as Node | undefined)?.modes as Node | undefined;
      const me = entry?.[mode] as Node | undefined;
      if (!me) {
        failures.push(`${brand}/${mode}: leaf '${path}' is in the overlay but the canonical tree records no '${mode}' entry for it — nothing to check its provenance against`);
        continue;
      }
      if (me.aliasOf !== aliasOf)
        failures.push(`${brand}/${mode}: leaf '${path}' declares aliasOf '${aliasOf}', but the canonical tree's '${mode}' entry says '${String(me.aliasOf)}' (#1257 arm B)`);
      if (me.contrast !== undefined && p3?.contrast !== me.contrast)
        failures.push(`${brand}/${mode}: leaf '${path}' declares contrast ${String(p3?.contrast)}, but the canonical tree's '${mode}' entry measured ${String(me.contrast)} (#1257 arm B)`);
    }

    // FLOOR: an overlay that yields no aliased leaf is one this gate did not examine.
    if (!aliased) failures.push(`${brand}/${mode}: 0 aliased leaves found in ${file} — every arm above is vacuous over an empty set, so this is a failure rather than a clean run (docs/34 shape 9)`);
    notes.push(`${mode}=${aliased}`);
  }
  perBrand.push(`  ${brand.padEnd(8)} ${notes.join('  ')}`);
}

// FLOOR: the corpus-wide count. Set well below today's 2369 so a legitimate change does not trip it,
// and far enough above zero that a detector that stopped recognizing leaves cannot pass.
const FLOOR = 1500;
if (aliasedAsserted < FLOOR)
  failures.push(`only ${aliasedAsserted} aliased overlay leaves examined corpus-wide, floor ${FLOOR} — the census collapsed, so the arms above are reporting on a set too small to mean anything (docs/34 shape 9)`);

// FLOOR: the see-through entries, five statuses in every brand's dark (#5792). None read means the arm's branch is dead.
if (tinted < 5 * brands.length)
  failures.push(`only ${tinted} see-through mode entries read, floor ${5 * brands.length} — the dark status backgrounds stopped being see-through, or stopped naming their tint (#5792)`);

console.log(`overlay provenance — aliased leaves per metadata-keeping overlay, built from the committed canonical trees (#2552):`);
for (const line of perBrand) console.log(line);

if (failures.length) {
  console.error(`\n✗ ${failures.length} overlay provenance failure(s):\n`);
  for (const f of failures.slice(0, 40)) console.error(`  • ${f}`);
  if (failures.length > 40) console.error(`  • …and ${failures.length - 40} more`);
  console.error(
    `\nAn overlay leaf's $extensions.prism3 must describe ITS OWN value: the mode's aliasOf and the\n` +
    `mode's contrast, not the base's. The projector merges the mode entry INTO $extensions.prism3\n` +
    `(see MODE_SCOPED in emit-dtcg-overlay.ts), and the canonical mode entry carries the aliasOf it\n` +
    `copies (tree.ts). If the overlays look right and this gate is wrong, do not relax the\n` +
    `comparison — the two sides are separate artifacts on purpose (#1257, docs/34).`,
  );
  process.exit(1);
}

console.log(
  `\n  ✓ clean — ${aliasedAsserted} aliased leaves across ${overlaysRead} overlays in ${brands.length} brands: ` +
  `every one's aliasOf and contrast describe its own value, and agree with the canonical tree's entry for that mode.`,
);
