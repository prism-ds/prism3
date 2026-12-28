/**
 * HIT-TARGET FLOOR GATE (#1443) — every interactive control presents a hit target of at least 44px at
 * its default size on a comfortable or spacious density, or is one of two named permanent exceptions,
 * and every interactive control is REPRESENTED.
 *
 *   npx tsx packages/engine/lint-hit-target.ts
 *
 * ── THE POLICY (owner-decided, #1437 → #1443, corrected 2026-09-16) ─────────────────────────────
 *
 * Interactive controls adopt a 44px hit-target floor — WCAG 2.2 SC 2.5.5 (Enhanced) Target Size. The
 * floor is about the TOUCH/HIT area, not the visual size (`docs/28`'s touch-target-expansion note is
 * the same distinction). It governs the COMFORTABLE and SPACIOUS densities. There are TWO permanent,
 * owner-decided exceptions and NOTHING else:
 *
 *   1. SMALL SIZE — a small button, a small tag (owner, 2026-09-27: "compact and small as named
 *      exceptions, as for Button"), or a small field or Select (owner, 2026-12-22, #4017), knowingly sits below the
 *      floor and does not grow on touch; choosing it is choosing the smaller target.
 *   2. COMPACT DENSITY — a compact-density brand is a deliberate dense/desktop mode, allowed below the
 *      floor. The exception is scoped to compact ALONE: comfortable and spacious are NOT exempt.
 *
 * TARGETS INSIDE A CONTROL (#1741). The gate used to read each control's own box and nothing inside it, so
 * Tag's remove button — a nested small IconButton, 36px on comfortable inside a 44px medium tag — was neither
 * exception above and was not passed by this gate so much as unseen by it. Three arms close that:
 *
 *   · INNER_TARGETS — a part inside an interactive control that is, or may be, a target of its own. Tag's ×
 *     slot is the one today (owner, 2026-09-28): a square the tag's height, whose status as THE target or a
 *     part of a whole-tag target is the owner's open call. Either way it is measured here at the default size,
 *     read THROUGH the part's own `size` binding, so a slot shrunk below the tag's height fails by name.
 *   · UNSEEN NESTS — every `nest` part of an INTERACTIVE control that nests another INTERACTIVE control must be
 *     listed in INNER_TARGETS, or the gate fails. A nested button inside a control is a second target by
 *     construction, and the next one cannot pass unseen the way #1741's did.
 *   · MARKED PARTS — a target that is not a nested control (Tag's × slot is a `box`) is marked in the def
 *     (`PartDef.innerTarget`), and the list and the marks are compared in BOTH directions: a marked part
 *     INNER_TARGETS does not list fails, an entry naming an unmarked part fails, and a mark on a def this gate
 *     does not measure fails. Before the marker, the × slot was found by the hand-written entry alone, and
 *     deleting the entry left every gate green — the list was its own only witness (docs/34 shape 1).
 *
 * FLUSH MEMBERS (#2408, owner Q154 A). A flush text button (`PartDef.flush`, #2350) keeps its height and drops
 * its minimum width, so its visible box is only as wide as its label. The walk below reads HEIGHT, so it passes a
 * flush member on its height alone and says nothing about a width that can now be narrower than 44px. The owner's
 * rule is that the hit area is at least 44×44 in CODE, through an invisible extension, and Figma is unchanged. No
 * emitted token can carry that, so this gate does not measure it; it requires the def to STATE it. Every measured
 * def with a flush part must be in FLUSH_MEMBERS (and every entry must have one), and each must carry a `codeOnly`
 * entry that names the flush button, the 44×44 hit area and the `::before` extension. The phrases are literals
 * here, never read off the def (docs/34), so deleting the sentence from `button.ts` fails this gate by name.
 * The 44×44 covers MEDIUM and LARGE (owner Q170 B); a SMALL flush button's hit area is at least 24×24 in code,
 * the WCAG 2.5.8 floor (owner Q174 B). So the entry must state both, and must not put small, or every size, at
 * 44×44. FLUSH_SIZES and FLUSH_SMALL_SIZES are checked against each def's own `size` axis, so a new size cannot
 * arrive unscoped, and against literals below (#2443), so widening or narrowing either fails by name.
 *
 * THE UNDERLINE TAG (#2947). Every arm above reads a def as authored, which for Tag is the pill. Under the brand's
 * `tagStyle: underline` the tag hugs its content (owner Q585 A): 20 / 24 / 29px, its × slot only as wide as its glyph,
 * and the 24px target (WCAG 2.5.8) moves to code, as Link's does. An arm materializes it through `applyTagStyle`, walks
 * each member's plan to the box it draws at every density, and holds each size, body and × slot apart, to 24px as
 * drawn or to a size `UNDERLINE_CODE_SIDE` names, both ways, with the named sizes stated in `codeOnly` by literal phrases.
 *
 * The field and row families bind the size rung directly, which is 44px at the comfortable `md` and 56px at the spacious
 * `md`, so a control at its default size clears the floor on both densities.
 *
 * NESTED ACTION HOSTS (owner decision C1, #5047). A small text Button nested in a Toast or Banner owns a code-side hit
 * area of at least 44×44 where the host leaves room, stopping at the midpoint of the gap to a neighbor, never under 24;
 * the close beside it leans outward past the end edge, except on a full-bleed Banner, where it stops at that edge.
 * `NESTED_ACTION_HOSTS` holds the expected room per density, and the part bindings the room is measured through.
 *
 * ── THE TWO THINGS COMPARED, AND WHY THEY ARE INDEPENDENT (docs/34) ─────────────────────────────
 *
 * EXPECTED is `FLOOR_PX = 44`, the WCAG number transcribed HERE as a literal — deliberately NOT imported
 * from `scale.ts`'s `AAA_TARGET_PX`. The emitter computes a menu item's `min-height` AS `max(md,
 * AAA_TARGET_PX)`, so asserting that emitted value `>= AAA_TARGET_PX` would be `x >= x` (docs/34 shape
 * 2). The literal keeps the gate honest about the number it compares to.
 *
 * WHAT THAT INDEPENDENCE DOES NOT BUY (#4239). Lowering `AAA_TARGET_PX` to 40 passes THIS gate. The floor
 * is measured on comfortable and spacious only, where `md` is already 44 and 56, so `max(md, 40)` returns
 * `md` and the constant never decides a value this gate reads. The one density where it does decide one is
 * compact, and compact is exempt. `AAA_TARGET_PX` is held elsewhere: `test.ts` #1437 ("the floor DOES
 * work") fails by name on the compact fixture, and `regen --check` reports the emitted trees drifting. The
 * mutation this gate does catch is the one in the next paragraph: point a control's default hit target at
 * a smaller rung (`button`'s `size.medium.height` bound to `size.sm.height`) and it fails here by name.
 *
 * ACTUAL is the emitted px of the token a control ACTUALLY binds as its hit target, at its DEFAULT size,
 * read THROUGH the def's own `tokens` map (`def.tokens[bindKey]`) and resolved from a freshly built tree
 * per density, so the measurement is mutation-sensitive: point a control's default hit target at a
 * smaller rung and it drops below the floor on a comfortable brand, and the assertion fires by name.
 *
 * ── DENSITY IS THE AXIS THE COMPACT EXCEPTION IS SCOPED TO, SO THE GATE BUILDS IT DIRECTLY ───────
 *
 * The compact exception is about the density LEVER, not about any one brand, so the gate builds one base
 * brand input at each density and asserts each built theme's density is the one it was asked for — a
 * comfortable brand cannot be mislabeled compact and slip past the floor, and the compact measurement
 * cannot be credited to a comfortable one. The FLOOR is asserted over the comfortable + spacious builds;
 * the compact build is exempt, and its exemption is self-justified: the gate asserts compact genuinely
 * runs the default control BELOW 44, so if a future change lifts it to the floor the exemption goes
 * stale and fails by name rather than persisting unexamined. The small-button exception self-justifies
 * the same way — asserted to be actually below the floor on a comfortable brand.
 *
 * ── REPRESENTATION, NOT COUNT (docs/34) ─────────────────────────────────────────────────────────
 *
 * Every def in `componentDefs` is either an INTERACTIVE control measured here, or in EXCLUDED with a
 * stated reason (non-interactive, a nested atom whose target is a row gated separately, a group whose
 * rows are the targets, or the fluid multi-line field with no single-line dimension). A def in neither
 * fails, so a new interactive control cannot arrive unclassified.
 *
 * ── SCOPE / LIMITS, STATED ──────────────────────────────────────────────────────────────────────
 *
 * The floor is measured at each control's DEFAULT size — the tap target a consumer gets without
 * choosing otherwise. Non-default size variants are the density affordance the small-button exception
 * already names in the one place the owner sanctioned it; a small non-button variant sits below the
 * floor on a comfortable brand by the same size ladder, and whether that too should be gated is a scope
 * the owner has not extended (noted in `docs/28`). This reads the emitted TOKEN a control binds, not a
 * rendered pixel: `button`'s CSS `::before` hit overlay and the rows' consumer padding are not emitted,
 * so a control is measured at what it actually emits. Per-mode density overrides are not walked (the
 * base px is read, matching #1437's unit test).
 */

import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentDefs } from './components/index';
import type { ComponentDef } from './component-schema';
import { figmaAnatomySet, figmaAnatomyPlan, planComponentName, applyTagStyle, applySpacingDensity } from './anatomy-figma';
import { buildTree } from './tree';
import { brandTheme } from './theme';
import { parseDesignMd } from './design-md';
import { codeOnlyText } from './code-only-register';
import { COMPONENT_RENAMES } from './component-renames';

const HERE = dirname(fileURLToPath(import.meta.url));

/**
 * EXPECTED — the WCAG 2.2 SC 2.5.5 enhanced target, transcribed as a literal. NOT `scale.ts`'s
 * `AAA_TARGET_PX`, which the emitter derives `size.md.min-height` from — sharing it would be `x >= x`.
 */
const FLOOR_PX = 44;

// ── THE DENSITY LEVER, BUILT DIRECTLY ────────────────────────────────────────────────────────────
// One base brand input (`harbor`, a clean comfortable brand) built at each of the three densities, so
// the floor and its compact exception are tested against the LEVER the exception is scoped to rather
// than whichever example brands happen to exist. Each built theme's density is asserted below.
const baseInput = parseDesignMd(readFileSync(resolve(HERE, './examples/harbor.design.md'), 'utf8')).input;
const buildAt = (density: 'comfortable' | 'spacious' | 'compact') => {
  const theme = brandTheme({ ...baseInput, density });
  const built = buildTree(theme);
  return { density, actualDensity: theme.dims.density, tree: built.tree, root: Object.keys(built.tree)[0] };
};
const FLOOR_DENSITIES = ['comfortable', 'spacious'] as const;
const EXEMPT_DENSITY = 'compact' as const;
const floorBuilds = FLOOR_DENSITIES.map(buildAt);
const compactBuild = buildAt(EXEMPT_DENSITY);

/** Resolve a dotted token path (e.g. `size.md.min-height`) to its emitted px, under the tree's root. */
const resolvePx = (tree: any, root: string, path: string): number | undefined => {
  let node = tree[root];
  for (const seg of path.split('.')) {
    node = node?.[seg];
    if (node === undefined) return undefined;
  }
  return node?.$extensions?.prism3?.px;
};

// ── THE INTERACTIVE CONTROLS AND THEIR HIT-TARGET BINDING ────────────────────────────────────────
// Per control, the KEY in `def.tokens` whose value is the token bound as the hit-target dimension at a
// given size. Read THROUGH `def.tokens` so a reverted binding is caught. `single` marks a control with no
// `size` variant axis whose projected control binds the one `md` min-height rung (none since #2266, when
// `select` and `text-field` gained the size axis); every other control is measured at its declared DEFAULT size.
type Binding = { key: (size: string) => string; why: string; single?: boolean };
const INTERACTIVE: Record<string, Binding> = {
  'button': { key: (s) => `size.${s}.height`, why: 'the button box height' },
  'button-destructive': { key: (s) => `size.${s}.height`, why: 'the button box height' },
  'button-neutral': { key: (s) => `size.${s}.height`, why: 'the button box height' },
  // #2343 PR 4: the slot the provider's button mounts into, at the provider's height.
  'wallet-button': { key: (s) => `size.${s}.height`, why: 'the slot height the provider\'s button is drawn at' },
  'sign-in-button': { key: (s) => `size.${s}.height`, why: 'the button height every provider in a stack shares (#2343 PR 5)' },
  'icon-button': { key: (s) => `size.${s}.side`, why: 'the square icon-button side' },
  'icon-button-destructive': { key: (s) => `size.${s}.side`, why: 'the square icon-button side' },
  'icon-button-neutral': { key: (s) => `size.${s}.side`, why: 'the square icon-button side' },
  // #4112 — the toggle pair: Button's box height and IconButton's square side.
  'toggle-button': { key: (s) => `size.${s}.height`, why: 'the button box height, Button\'s' },
  'toggle-icon-button': { key: (s) => `size.${s}.side`, why: 'the square side, IconButton\'s' },
  // The single-line fields are sized since #2266, each at the same-size Button's height (#4017, #5976). At compact the medium
  // one is drawn under the floor and owes a 44px tap area in code: FIELD_TAP_AREA below.
  'text-field': { key: (s) => `size.${s}.height`, why: 'the field control height, the same-size Button\'s (#4017, #5976)' },
  // #2317: the Password field is TextField's box, from the same factory, so it binds the same height rung.
  'password-field': { key: (s) => `size.${s}.height`, why: 'the field control height — TextField\'s, from the shared field factory (#2317)' },
  // #2888: the Search field is TextField's box too.
  'search-field': { key: (s) => `size.${s}.height`, why: 'the field control height — TextField\'s, from the shared field factory (#2888)' },
  // #2343 PR 4: the Card number field is TextField's box too; its tile is not a target.
  'card-number-field': { key: (s) => `size.${s}.height`, why: 'the field control height — TextField\'s, from the shared field factory (#2343 PR 4)' },
  // Its two buttons are code-side targets nested in it, measured under FLUSH_NESTS below.
  'number-input': { key: (s) => `size.${s}.height`, why: 'the field control height — TextField\'s, from the shared field factory (#2606)' },
  'select': { key: (s) => `size.${s}.min-height`, why: 'the select control floor, the same-size Button\'s height (#4017, #5976)' },
  'switch-row': { key: (s) => `size.${s}.min-height`, why: 'the labelled switch row floor' },
  'checkbox-row': { key: (s) => `size.${s}.min-height`, why: 'the labelled checkbox row floor' },
  'radio-row': { key: (s) => `size.${s}.min-height`, why: 'the labelled radio row floor' },
  'choice-tile': { key: (s) => `size.${s}.min-height`, why: 'the whole tile is the target; its floor is the control-height ladder (#3102)' },
  // Owner decision 4 (2026-09-27): a tag's default (medium) target clears 44, on Button's own height rung.
  'tag': { key: (s) => `size.${s}.height`, why: 'the tag box height' },
  // #2416: a tab's medium target is Button's own height rung, 44 on comfortable and spacious.
  'tab-item': { key: (s) => `size.${s}.height`, why: 'the tab box height' },
  // #2417: the whole header row is the target; its floor is 44px at every size (owner Q182).
  'accordion': { key: (s) => `size.${s}.min-height`, why: 'the header row\'s min-height floor' },
  // #2418: each option\'s full-height cell is its target, on Button\'s own height rung (the visible pill is inset 4px).
  'segmented-control-segment': { key: (s) => `size.${s}.height`, why: 'the option cell height' },
  // #2427: the Counter's row, the height of the value it centers (the spinbutton, its one Tab stop). Its two buttons
  // are code-side targets nested in it, measured under FLUSH_NESTS below.
  'counter': { key: (s) => `size.${s}.height`, why: 'the Counter row height, on Button\'s height rung' },
  // #2665: each page cell is its own target, on IconButton's height rung (owner call 8).
  'pagination-item': { key: (s) => `size.${s}.height`, why: 'the page cell height' },
  // #2669: the control row around the track is the click-to-jump target, on the interactive floor `size.md.min-height`
  // at every size (owner Q550 e: the size axis moves the thumb and the track, never the row). Each thumb is its own
  // code-side target below (CODE_SIDE_TARGETS).
  // #4007: the whole menu row is the target, on the interactive floor at its one size.
  'menu-item': { key: () => 'min-height', why: 'the menu row\'s min-height floor, the whole row being the target', single: true },
  // #4981: the whole item is the link, floored at `size.md.min-height` in both orientations (the #4975 measurement).
  'nav-item': { key: () => 'min-height', why: 'the navigation item\'s min-height floor, the whole item being the target', single: true },
  'slider': { key: () => 'control-height', why: 'the control row around the track, the click-to-jump target, the same at every size' },
};

// ── TARGETS INSIDE A CONTROL (#1741): `<def>.<part>` → the tokens KEY of the part's side at a size ─────────
// Authored here, not read off the def: the arm below asserts the part's own `size` binding expands to this key,
// so a slot rebound to a smaller rung fails as "the binding moved" before it is measured, and one left bound
// to a smaller rung under the same key fails the floor. WHICH parts are targets is stated twice, here and by
// the def's `innerTarget` marker, and the two are compared both ways below — so deleting this entry, or the
// marker, fails by name.
const INNER_TARGETS: Record<string, { key: (size: string) => string; why: string }> = {
  'tag.dismiss': { key: (s) => `size.${s}.height`, why: "the dismissible tag's × slot, a square the tag's height (owner, 2026-09-28) — the target itself or a part of a whole-tag target, the owner's open call; it clears the floor either way" },
  // #2317: a NESTED control with no side bound in the host. Its key is the NESTED def's (Button's box height), read
  // through Button's own tokens at the size the host nests it at, so a toggle pointed at a smaller rung fails here.
  'password-field.toggle': { key: (s) => `size.${s}.height`, why: 'the Show/Hide button, a nested flush text Button, small at every field size (Q301.3 B, Q380 A): its box height on Button\'s own rung; its hit area is the code-side flush rule below' },
  // The paired inputs (owner call 7 A): nested TextFields at medium, measured through TextField's own height rung.
  'slider.inputSingle': { key: (s) => `size.${s}.height`, why: 'the number input of a single value, a nested medium TextField' },
  'slider.inputMin': { key: (s) => `size.${s}.height`, why: 'the minimum input of a range, a nested medium TextField' },
  'slider.inputMax': { key: (s) => `size.${s}.height`, why: 'the maximum input of a range, a nested medium TextField' },
};

// ── A NESTED FLUSH BUTTON SHORTER THAN THE FLOOR (#2804, Q380 A; owner question on #2809, option A) ──────────────
// Password's Show is a SMALL Button (36 tall) at every field size, in a label row one label line tall (21 / 24 at
// medium / large), so its Figma box is below the floor by decision. Its floor at medium and large is the code-side
// 44×44 instead, which the host must state (FLUSH_BUTTON_HOSTS below), AND state ANCHORED: a 44 centered on a 21 or 24px
// row reaches 3.5 or 2px into the input box, which would put one target over another. The anchor phrase is a literal
// here, never read off the def (docs/34). A toggle measured AT the floor makes the entry stale by name.
const CODE_SIDE_NESTED: Record<string, { anchor: RegExp; why: string }> = {
  'password-field.toggle': { anchor: /bottom edge sits on the label row's bottom edge/, why: 'the 44 reaches up and sideways, never down into the input box' },
};

// ── HOSTS OF A NESTED FLUSH BUTTON (#2317): a host whose nested Button is flush owes the same code-side hit area ────
// The nested Button's own def states the rule (FLUSH_MEMBERS), but a designer or agent reads the HOST, so the host
// states it too, with the same phrases. Compared both ways with the defs' nested coordinates.
const FLUSH_BUTTON_HOSTS = new Set(['password-field']);

// ── FLUSH MEMBERS (#2408): the defs whose flush member drops its width floor, so its hit area is code-side ────
// Authored here and compared both ways with the defs' own `flush` fields, so a new flush def cannot arrive with
// only its height measured. The code-side rule each must state, as literals (owner Q154 A):
const FLUSH_MEMBERS = new Set(['button', 'button-destructive', 'button-neutral']);
// Phrases of the RULE, not words that occur anyway: the same entry already says "Apple HIG 44×44" and "(::before /
// absolute overlay)", so bare `44×44` and `::before` passed with the flush sentence deleted (measured).
// Owner Q170 B: 44×44 at medium and large; owner Q174 B: 24×24 at small. The entry names both scopes.
const FLUSH_RULE = [/flush/, /at least 44×44 at medium and large sizes/, /at least 24×24 at small\b/, /::before`? inset outward/];
// …and must not widen the 44×44 back: small, or every size, at 44×44 is the rule over-scoped.
const FLUSH_OVERSCOPE = /44×44 at small\b|\bsmall, medium\b|every size|all sizes/;
const FLUSH_SIZES = ['medium', 'large'];
// The code-side floor each flush member's size binds as a spacing token (owner Q141 revised, Q-HT1 A on #3408):
// 24px at small (WCAG 2.5.8), 44px at medium and large (2.5.5). Literals, never read off the def or `scale.ts`.
const CODE_FLOOR_PX: Record<string, number> = { small: 24, medium: 44, large: 44 };
const FLUSH_SMALL_SIZES = ['small'];
/** The `codeOnly` entry that states the code-side hit area, or the phrases no entry carries (an over-scoped
 *  entry reports the over-scope pattern). Pure, so the self-check can drive it. */
const flushRuleGap = (codeOnly: readonly string[]): string[] => {
  const gaps = (c: string) => [...FLUSH_RULE.filter((re) => !re.test(c)), ...(FLUSH_OVERSCOPE.test(c) ? [FLUSH_OVERSCOPE] : [])];
  const best = codeOnly.map(gaps).sort((a, b) => a.length - b.length)[0];
  return (best ?? FLUSH_RULE).map((re) => re.source);
};

// ── CODE-SIDE TARGETS (#2457, owner Q283.3 A): a control whose whole visible box is below the floor by design ──
// The flush icon button's box IS its glyph (20 or 24px, no padding), so no emitted token is its target: the owner's
// rule is a hit area of at least 44×44 in CODE at every size, through an invisible extension, and Figma draws the
// glyph square only. So, as for FLUSH_MEMBERS, this gate requires the def to STATE it, twice: in `codeOnly` (the
// maintainer record) and in the shipped `docs.implementation` (the page an implementer reads, which `codeOnly` never
// reaches; `docs.do` until #2778 moved the build rules to their own list).
// Each listed def is also measured BELOW the floor at every size on comfortable, so a box later grown to 44 makes the
// entry stale by name rather than leaving a code-side claim on a control that no longer needs one. The phrases are
// literals here, never read off the def (docs/34): deleting either sentence from the def fails this gate by name.
// A def whose OTHER shape draws a box of its own lists it in `atFloor` (#2457 Q287 A, the round shape): those sizes
// are measured the INTERACTIVE way, at or above the floor over the floor densities, so the circle's own box is held
// to 44 where the owner's sizes put it there (medium 44, large 56). The sizes are literals here, never read off the
// def; the size below them (small, 36) stays covered by the code-side rule, which the def states "at every size".
type AtFloor = { key: (size: string) => string; sizes: readonly string[]; why: string };
const CODE_SIDE_TARGETS: Record<string, { key: (size: string) => string; why: string; atFloor?: AtFloor; single?: true }> = {
  // The tone moves no box (#5629), so one entry measures both.
  'flush-icon-button': {
    key: (s) => `size.${s}.flush`, why: "the flush icon button's glyph square, with no padding",
    atFloor: { key: (s) => `size.${s}.round`, sizes: ['medium', 'large'], why: "the round flush icon button's circle, the Counter's height" },
  },
  // #2669 (owner call 6 A, Q550 e): the slider thumb's disc is 18, 24 or 30px by size (smaller at compact), and its hit
  // area is 44×44 in code at every size and density, so the small 18px disc's target is well over 24×24.
  '_slider-thumb': { key: (s) => `size.${s}.thumb`, why: "the slider thumb's disc, `control.size.{sm,md,lg}.thumb`" },
};
// The thumb's entry is centered on the THUMB, the flush icon button's on the GLYPH: one rule, two words for the box.
const CODE_SIDE_RULE = [/at least 44×44px at every size/, /::before`? inset outward/, /centered on the (glyph|thumb)/];
const CODE_SIDE_DOC = [/hit area in code to at least 44×44px at every size/, /::before`? inset outward/];
// ── A PAIR INSIDE A FIELD (#2606): its hit areas stop at the field's edge, so a host shorter than 44px owes a stated area ──
// Number input's buttons sit inside a box 36, 44 or 56px tall, with a label and a message around it. The nested button's
// own rule (44×44 at every size) would reach over them at small, so the host states the area per size instead: 44 wide and
// as tall as the field. The numbers are literals (the approved proposal's table on #2606), never read off the def. Each is
// held to the host's own bound height on the comfortable build, to the pair's spacing, to 24×24 everywhere (WCAG 2.5.8) and
// to 44×44 at every size but small, the owner's exception (#4017). The host must state all three in `codeOnly` and in the
// shipped `accessibility.wcag`, and the rule in `docs.implementation`.
type HostArea = { height: (size: string) => string; px: Record<string, readonly [number, number]>; phrase: RegExp; doc: RegExp };
const AREA_MIN_PX = 24;
// ── FLUSH NESTS (#2427): a host nesting code-side targets, and the room it leaves their hit areas ─────────────
// A code-side target's 44×44 hit area reaches past its box, so a host nesting two of them must keep their centers
// at least 44px apart, or the two areas overlap and one tap lands on both (owner Q296 A, on #2457: "the 44px
// spacing between two flush icon buttons is center to center"). Per host, the nest parts that are code-side
// targets, listed both ways against the def's anatomy, and the PAIR whose spacing is measured (none for a host that
// nests one). Authored here, never read off the def: dropping a part from the anatomy, or nesting a third, fails by name.
const FLUSH_NESTS: Record<string, { parts: readonly string[]; pair?: readonly [string, string]; area?: HostArea; why: string }> = {
  counter: { parts: ['decrement', 'increment'], pair: ['decrement', 'increment'], why: "the Counter's minus and plus, either side of the value" },
  'number-input': {
    parts: ['decrement', 'increment'], pair: ['decrement', 'increment'], why: "the Number input's minus and plus, at the field's trailing end (#2606)",
    area: {
      height: (s) => `size.${s}.height`, px: { small: [44, 36], medium: [44, 44], large: [44, 56] },
      phrase: /44×36px at small, 44×44 at medium and 44×56 at large/, doc: /hit area 44px wide and as tall as the field's tap area, with a transparent `::before` inset outward/,
    },
  },
  // #2808 (Q385 A): the Dialog's close is one code-side target, so there is no second hit area to space it from.
  dialog: { parts: ['close'], why: "the Dialog's close, the one code-side target in its header" },
  popover: { parts: ['close'], why: "the Popover's close, the one code-side target in its header" },
  // Owner QA 2026-10-19: the Banner's dismiss is a flush neutral FlushIconButton, the one code-side target in the row.
  banner: { parts: ['close'], why: "the Banner's close button, the one code-side target in its row" },
  // #2666: the overflow step's flush icon button is the one code-side target in a breadcrumb item, so there is no second hit area to space it from.
  'breadcrumb-item': { parts: ['overflow'], why: "the collapsed-steps button, the one code-side target in a breadcrumb step" },
  // #2668 (Q386): the Toast's close is one code-side target beside the action Button, which is a separate target measured under its own name.
  toast: { parts: ['close'], why: "the Toast's close, the one code-side icon target in its controls" },
  // #2669: the Slider's two thumbs are code-side targets (Slider.Thumb), the minimum one only on a range. No pair is measured:
  // their spacing is the value's, not the layout's, so two thumbs a step apart overlap by design and the code states the
  // nearer-thumb rule (call 10 A) instead of a spacing the layout could keep.
  slider: { parts: ['thumbMin', 'thumb'], why: "the Slider's maximum thumb, and the minimum thumb of a range; Slider.Thumb nested" },
};
/** The 44px center-to-center spacing, a literal (Q296 A), not FLOOR_PX: a different rule that happens to share the number. */
const FLUSH_NEST_SPACING_PX = 44;
/** The nest parts of each def that nest a code-side target, against FLUSH_NESTS, both ways. Pure, for the self-check. */
const flushNestFailures = (defs: readonly ComponentDef[], codeSide: ReadonlySet<string>, listed: Record<string, { parts: readonly string[] }>): string[] => {
  const out: string[] = [];
  for (const def of defs) {
    const nesting = Object.entries(def.anatomy?.parts ?? {}).filter(([, p]) => p.kind === 'nest' && !!p.nests && codeSide.has(p.nests)).map(([n]) => n);
    const want = listed[def.id]?.parts ?? [];
    for (const n of nesting.filter((x) => !want.includes(x)))
      out.push(`${def.id}.${n}: nests a code-side target ('${def.anatomy!.parts[n]!.nests}'), and FLUSH_NESTS does not list it — its 44×44 hit area reaches past its box, so the host's spacing around it is unmeasured. Add it to FLUSH_NESTS['${def.id}'].parts.`);
    for (const n of want.filter((x) => !nesting.includes(x)))
      out.push(`FLUSH_NESTS['${def.id}'] lists '${n}', which is not a nest part of '${def.id}' nesting a code-side target — a stale entry measures nothing.`);
  }
  for (const id of Object.keys(listed)) if (!defs.some((d) => d.id === id)) out.push(`FLUSH_NESTS names '${id}', which is not a def — a stale entry.`);
  return out;
};
/** The phrases of `rule` that no single entry carries (the best entry's gaps). Pure, so the self-check can drive it. */
const ruleGap = (entries: readonly string[], rule: readonly RegExp[]): string[] =>
  (entries.map((e) => rule.filter((re) => !re.test(e))).sort((a, b) => a.length - b.length)[0] ?? [...rule]).map((re) => re.source);

/** The defs carved out as a size-level exception: a small button (owner, #1443) and a small tag (owner,
 *  2026-09-27, "as for Button") sit below the floor on purpose. Kept as data so the walk asserts each is
 *  ACTUALLY below the floor. */
// The fields and Select since #4017 (owner decision 2026-12-22): small is the small Button's height, and stays it on touch.
const SMALL_SIZE = new Set(['text-field', 'password-field', 'search-field', 'card-number-field', 'number-input', 'select', 'button', 'button-destructive', 'button-neutral', 'wallet-button', 'sign-in-button', 'tag', 'tab-item', 'segmented-control-segment', 'pagination-item']);

// ── EXCLUDED: represented, with a stated reason (docs/34 — a hand-enumerated legitimate exclusion) ──
const EXCLUDED: Record<string, string> = {
  'icon': 'a decorative glyph, not a control — an icon-only ACTION is icon-button, which is gated',
  'provider-logo': 'a provider mark, not a control — a sign-in or social action is a button or link around it, which carries the target',
  'focus-ring': 'a decorative ring nested by other controls; never a standalone tap target',
  'field-label': 'a field label, not an interactive control',
  'field-message': 'a helper/validation message, not an interactive control',
  'title': 'one run of text inside a host, not an interactive control',
  'veil': 'a media wash overlay, not an interactive control',
  'scrim': 'the backdrop behind a modal layer, not an interactive control: a click on it is the dialog\'s dismissal, measured on the dialog\'s own controls (#5436)',
  'segmented-control': 'a segmented control\'s track and label — its tap targets are the nested options, which are gated as segmented-control-segment',
  'divider': 'a 1px rule between groups of content, never interactive and never focusable',
  'banner': 'a message in the page flow, never itself a pointer target: its one text action is a Button (Button.Neutral when the file has it) and its dismiss a neutral FlushIconButton, each measured under its own name (#2579, Q533.1)',
  'button-group': 'a layout of one to three Buttons, never itself a pointer target: each Button is measured under its own name (#2661)',
  'dialog': 'a modal panel, never itself a pointer target: its close button and footer buttons are a neutral FlushIconButton and Buttons, each measured under its own name (#2609, Q385 A)',
  'menu': 'a panel of Menu.Items, never itself a pointer target: each item is measured under its own name (#4007)',
  'menu-group': 'a heading over Menu.Items, never itself a pointer target: each item is measured under its own name (#4007)',
  'popover': 'a non-modal panel, never itself a pointer target: its close button and footer buttons are a neutral FlushIconButton and Buttons, each measured under its own name (#4008)',
  'toast': 'a status message over the page, never itself a pointer target: its action and close button are a Button and a neutral FlushIconButton, each measured under its own name; the small close button\'s 44×44 hit area is extended in code, as IconButton records (#2668)',
  'tooltip': 'a label shown on hover and focus, never itself a pointer target: it takes no focus and holds nothing interactive, and its trigger is measured under its own name (#4009)',
  'list': 'a read list of text items, never interactive and never focusable; a link inside an item is its own control (#2319)',
  'list-item': 'one item of a read list, never interactive and never focusable; a link inside it is its own control (#2319)',
  '_accordion-indicator': 'a decorative glyph inside an Accordion header; the tap target is the header row, gated as accordion',
  'image': 'a media frame, not an interactive control; an image that is a link takes the link\'s target',
  'progress': 'a progress bar or ring shows system work and is never interactive (#2670) — a retry after an error is the host\'s own control, placed beside it, which is gated',
  'skeleton': 'a decorative loading placeholder hidden from assistive technology, never interactive; nothing in it takes a pointer or focus',
  'spinner': 'a decorative loading indicator on the icon ladder, never interactive — the tap target is the host control it sits in (a pending button), which is gated',
  'avatar': 'a picture of who something belongs to, never interactive (#4110): an avatar that opens a menu sits inside a Button or IconButton, whose target is gated',
  'badge': 'a static marker, never interactive (owner decision, 2026-09-27) — a count or dot on an icon button relies on the host\'s target, which is gated',
  'checkbox-control': 'a nested-only atom — the tap target is the labeled row (checkbox-row), gated here',
  'radio-control': 'a nested-only atom — the tap target is the labeled row (radio-row), gated here',
  'switch-control': 'a nested-only atom — the tap target is the labeled row (switch-row), gated here; its bare 24–32px track fails SC 2.5.8 in isolation by its own codeOnly',
  'checkbox-group': 'a group container — its interactive tap targets are the nested checkbox-rows, which are gated',
  'card-row': 'a layout of cards, never itself a pointer target: its View all is a Link, measured under its own name, and each card is the target it is (#2934)',
  'choice-tile-group': 'a group container — its interactive tap targets are the nested choice tiles (choice-tile), which are gated',
  'radio-group': 'a group container — its interactive tap targets are the nested radio-rows, which are gated',
  'tag-group': 'a group container — its tap targets are the nested tags, each measured under its own name (#1739)',
  'pagination': 'a navigation row — its tap targets are the nested page cells, gated as pagination-item, and the previous and next IconButton.Neutral and Button.Neutral, each measured under its own name (#2665)',
  'tabs': 'a tab list container — its interactive tap targets are the nested tabs, which are gated as tab-item',
  'link': 'one text line tall in Figma by owner decision (Q289.4 A), so its box is the line, not a control height: code expands the hit area to at least 24px (SC 2.5.8, codeOnly), and an inline link in a sentence is exempt under the inline exception; each size\'s line box is held to 24px below, as drawn or code-side (#3179)',
  // #2428: Code input's target is its row of cells, one target over the one input, built at the owner's literal cell
  // heights (Q330 A: 44, 56, 64, 72px; `builtSize`, no token), so there is no binding here to read. test.ts holds those
  // heights against the 44px floor as literals (`#2428 code-input: the row of cells is a target of at least 44px`).
  'code-input': 'its pointer target is the row of cells over its one input, built at literal cell heights (owner decision Q330 A, no token), so no binding to measure here; test.ts holds every size at 44px or taller',
  'code-input-cell': 'an aria-hidden drawing of one character inside a code input, never focusable and never a target of its own; the row of cells is the code input\'s one target',
  // #2666: neither is a control of its own. The targets are the nested Link (one text line, its code-side 24px area
  // stated under `link`) and the nested neutral FlushIconButton (measured under its own name, 44×44 in code).
  'breadcrumbs': 'a navigation container — its targets are the nested items\' links and overflow button, and the parent path\'s Link, each a control of its own',
  '_breadcrumb-separator': 'a decorative mark between breadcrumb steps (CSS ::after in code, never in the accessibility tree); it takes no pointer and no focus',
  'breadcrumb-item': 'one step of a trail — its targets are the nested Link (one text line, code-side 24px, as `link`) and the nested neutral FlushIconButton (code-side 44×44, measured under its own name); the current page is text and not a target',
  // #3345, rebuilt on NavItem by #4981: not a control of its own. The targets are the nested Nav items, measured under
  // their own name, the current page's included: it stays a link.
  'page-nav': 'a navigation container — its targets are the nested Nav items, each a control of its own',
  // #3055: neither is a control of its own. The target is a complete step's nested Link (one text line, code-side 24px,
  // stated under `link`); no other step is focusable.
  'steps': 'a navigation container — its targets are the nested steps\' Links, each a control of its own',
  'step-item': 'one step of a Steps indicator — its one target is a complete step\'s nested Link (one text line, code-side 24px, as `link`); no other step is focusable',
  'textarea': 'a multi-line field whose height is rows/auto-grow (fluid); it binds no single-line height, so there is no fixed hit-target dimension to measure',
};

/**
 * THE ONE ASSERTION, as a pure predicate so the self-check can drive it (docs/34, never a second
 * spelling of the rule). Returns a failure clause, or `null` when acceptable.
 *   floor      — must be >= 44 on comfortable + spacious (the regression this gate exists to catch).
 *   exception  — must be <  44, or the sanctioned below-floor case (small button, or compact density)
 *                is stale: a change lifted it to the floor, so the exception must be reconsidered.
 */
type Kind = 'floor' | 'exception';
const violation = (px: number, kind: Kind): string | null =>
  kind === 'floor'
    ? (px >= FLOOR_PX ? null : `is ${px}px, below the ${FLOOR_PX}px floor`)
    : (px < FLOOR_PX ? null : `measures ${px}px >= ${FLOOR_PX} — the below-floor exception is stale; a change lifted it to the floor, so reconsider the exception`);

// ── SELF-CHECK: can each arm of `violation` fire, and only when it should? (docs/34) ───────────────
const selfFails: string[] = [];
const CASES: Array<{ px: number; kind: Kind; fires: boolean; why: string }> = [
  { px: 44, kind: 'floor', fires: false, why: 'a control AT the floor passes (comfortable md today)' },
  { px: 36, kind: 'floor', fires: true, why: 'THE MUTATION: a default control pointed at a sub-floor rung (36) is the regression this gate catches, by name' },
  { px: 43, kind: 'floor', fires: true, why: 'one px under the floor still fails — the boundary is >=, not >' },
  { px: 36, kind: 'exception', fires: false, why: 'small button / compact md below the floor on purpose — the sanctioned exception' },
  { px: 44, kind: 'exception', fires: true, why: 'an exception lifted to 44 makes the carve-out stale — the lift must be NOTICED, not silently kept' },
];
for (const c of CASES) {
  const fired = violation(c.px, c.kind) !== null;
  if (fired !== c.fires) selfFails.push(`violation(${c.px}, '${c.kind}') should ${c.fires ? 'FIRE' : 'pass'} — ${c.why} — but did not.`);
}
for (const k of ['floor', 'exception'] as Kind[]) {
  if (!CASES.some((c) => c.kind === k && c.fires)) selfFails.push(`no self-check case makes kind '${k}' FIRE — that arm is unfalsifiable here.`);
  if (!CASES.some((c) => c.kind === k && !c.fires)) selfFails.push(`no self-check case makes kind '${k}' PASS — that arm is a false-positive generator here.`);
}

const failures: string[] = [...selfFails];

// ── DENSITY ASSERTIONS: the floor set is genuinely comfortable/spacious; the exempt build is compact ──
// So the compact exception is scoped to compact ALONE and cannot swallow a comfortable/spacious
// regression — the requirement stated in the #1443 unblock.
for (const b of floorBuilds)
  if (b.actualDensity !== b.density)
    failures.push(`the ${b.density} build resolved to density '${b.actualDensity}' — the floor set must be the densities it claims, or the floor is asserted over the wrong ladder.`);
if (compactBuild.actualDensity !== EXEMPT_DENSITY)
  failures.push(`the exempt build resolved to density '${compactBuild.actualDensity}', not '${EXEMPT_DENSITY}' — the compact exception must be scoped to compact alone.`);

// ── REPRESENTATION: every def is measured or excluded, exactly once ───────────────────────────────
const defIds = new Set(componentDefs.map((d) => d.id));
for (const d of componentDefs) {
  const inInteractive = d.id in INTERACTIVE;
  const inExcluded = d.id in EXCLUDED;
  const inCodeSide = d.id in CODE_SIDE_TARGETS;
  if ([inInteractive, inExcluded, inCodeSide].filter(Boolean).length > 1) failures.push(`${d.id}: appears in more than one of INTERACTIVE, EXCLUDED and CODE_SIDE_TARGETS — decide which, then state it once.`);
  if (!inInteractive && !inExcluded && !inCodeSide) failures.push(`${d.id}: is neither measured nor excluded. A new interactive control must be added to INTERACTIVE with its hit-target binding; a non-control must be added to EXCLUDED with a reason.`);
}
for (const id of Object.keys(INTERACTIVE)) if (!defIds.has(id)) failures.push(`INTERACTIVE names '${id}', which is not a def in componentDefs — a stale entry measures nothing.`);
for (const id of Object.keys(EXCLUDED)) if (!defIds.has(id)) failures.push(`EXCLUDED names '${id}', which is not a def in componentDefs — a stale exclusion.`);
for (const id of Object.keys(CODE_SIDE_TARGETS)) if (!defIds.has(id)) failures.push(`CODE_SIDE_TARGETS names '${id}', which is not a def in componentDefs — a stale entry.`);
for (const id of SMALL_SIZE) if (!(id in INTERACTIVE)) failures.push(`SMALL_SIZE names '${id}', which is not an INTERACTIVE control — a stale exception entry.`);

// ── RETIRED IDS IN A REASON (#1707) ─────────────────────────────────────────────────────────────────
// The keys above are checked against componentDefs; the prose was not, so `radio-control`'s reason named the
// `radio` row id for a year after #1468 renamed it `radio-row`. A reason names the def that carries the target in
// two set forms: a parenthesized id ("the labeled row (radio-row)") and "gated as <id>". Each id written that way
// must not be a RETIRED one. Retired is read from the registry, never from this file: a def-kind entry in
// COMPONENT_RENAMES (`tab` → `tab-item`), or an alias that is a strict prefix of its def's id (`radio` →
// `radio-row`, the shape test.ts's component-refs arm reads). A parenthesized word that was never an id, such as
// "(fluid)", is not a hit: the rule is "not retired", not "is a def", so prose keeps its parentheses.
const retiredIds = new Map<string, string>([
  ...COMPONENT_RENAMES.flatMap((r): [string, string][] => (r.kind === 'def' ? [[r.def, r.to]] : [])),
  ...componentDefs.flatMap((d) => (d.aliases ?? []).filter((a) => d.id.startsWith(`${a}-`)).map((a): [string, string] => [a, d.id])),
].filter(([id]) => !defIds.has(id)));
if (!retiredIds.has('radio') || !retiredIds.has('tab'))
  failures.push(`the retired-id set is missing 'radio' or 'tab' (${retiredIds.size} read) — the registry read is broken, so the reason check below asserts nothing.`);
const citedIds = (why: string): string[] =>
  [...why.matchAll(/\(([a-z][a-z0-9-]*)\)|gated as ([a-z][a-z0-9-]*)/g)].map((m) => m[1] ?? m[2]);
let citedRead = 0;
for (const [id, why] of Object.entries(EXCLUDED)) for (const cited of citedIds(why)) {
  citedRead++;
  if (retiredIds.has(cited)) failures.push(`EXCLUDED['${id}']'s reason names '${cited}', a retired def id — name the current one, '${retiredIds.get(cited)}'.`);
}
if (citedRead < 5) failures.push(`only ${citedRead} id(s) cited in EXCLUDED reasons were read — the reason check is scanning nothing.`);

/** A control's DEFAULT size — the `size` prop's default, or `single` for the no-size-axis control. */
const defaultSizeOf = (def: ComponentDef): string | undefined =>
  (def.props?.find((p) => p.name === 'size') as { default?: string } | undefined)?.default;

// ── THE WALK: default size, floor over comfortable + spacious ─────────────────────────────────────
const rows: string[] = [];
let floorCount = 0;
for (const def of componentDefs) {
  const binding = INTERACTIVE[def.id];
  if (!binding) continue;

  // Locate the default size and assert the enumeration agrees with the def's own axis.
  const declaredSizes = def.variants?.size as string[] | undefined;
  let size: string;
  if (binding.single) {
    if (declaredSizes) failures.push(`${def.id}: is enumerated single-size but declares variants.size [${declaredSizes.join(', ')}].`);
    size = 'single';
  } else {
    const dflt = defaultSizeOf(def);
    if (!dflt || !declaredSizes?.includes(dflt)) {
      failures.push(`${def.id}: could not read a default size from its \`size\` prop that is one of variants.size [${(declaredSizes ?? []).join(', ')}] (got ${dflt ?? 'none'}) — cannot pick the representative tap target.`);
      continue;
    }
    size = dflt;
  }

  const bindKey = binding.key(size);
  const tokenPath = (def.tokens as Record<string, string> | undefined)?.[bindKey];
  if (!tokenPath) {
    failures.push(`${def.id}/${size}: binds no token at tokens['${bindKey}'] (${binding.why}) — the hit-target binding moved. Re-point INTERACTIVE['${def.id}'].key.`);
    continue;
  }

  // ACTUAL: the worst (smallest) emitted px across the FLOOR densities.
  const measured = floorBuilds.map((b) => ({ density: b.density, px: resolvePx(b.tree, b.root, tokenPath) }));
  const missing = measured.filter((m) => m.px === undefined);
  if (missing.length) {
    failures.push(`${def.id}/${size}: token '${tokenPath}' does not resolve to a px on the ${missing.map((m) => m.density).join(', ')} build(s) — cannot measure the hit target.`);
    continue;
  }
  const minPx = Math.min(...measured.map((m) => m.px!));
  floorCount++;
  const bad = violation(minPx, 'floor');
  rows.push(`${def.id}/${size} → ${tokenPath} = ${minPx}px (min over ${FLOOR_DENSITIES.join('+')}) [floor]${bad ? '  ✗' : ''}`);
  if (bad) failures.push(`${def.id}/${size} (${binding.why}, ${tokenPath}) ${bad} on a ${measured.find((m) => m.px === minPx)!.density} brand — a control's default tap target must meet the floor on comfortable and spacious.`);
}

// ── TARGETS INSIDE A CONTROL (#1741): unseen nests and unlisted marked parts fail; each listed inner target
// is a marked part, and clears the floor ─────────────────────────────────────────────────────────────────────
/**
 * The REPRESENTATION arms, as one pure function so the self-check below can drive each with a synthetic def
 * (docs/34: an arm no case can make fire is unfalsifiable). Four ways a target inside a control goes unmeasured:
 * a mark on a def this gate does not measure; a nested interactive control INNER_TARGETS does not list; a marked
 * part it does not list; and an entry naming a part the def does not say is a target.
 */
const markFailures = (defs: readonly ComponentDef[], interactive: ReadonlySet<string>, inner: ReadonlySet<string>): string[] => {
  const out: string[] = [];
  for (const def of defs) {
    const parts = Object.entries(def.anatomy?.parts ?? {});
    if (!interactive.has(def.id)) {
      for (const [name, part] of parts)
        if (part.innerTarget) out.push(`${def.id}.${name}: the def marks it innerTarget, but '${def.id}' is not an INTERACTIVE control here — a target inside a control this gate does not measure is measured by nothing. Classify the def, or drop the marker.`);
      continue;
    }
    for (const [name, part] of parts) {
      if (part.kind === 'nest' && part.nests && interactive.has(part.nests) && !inner.has(`${def.id}.${name}`))
        out.push(`${def.id}.${name}: nests the interactive control '${part.nests}', a second target inside '${def.id}', and INNER_TARGETS does not list it — a nested target this gate cannot see is #1741's defect. Measure it here, or change the anatomy.`);
      if (part.innerTarget && !inner.has(`${def.id}.${name}`))
        out.push(`${def.id}.${name}: the def marks it innerTarget, a second target inside '${def.id}', and INNER_TARGETS does not list it — a marked target this gate does not measure is #1741's defect. Add it to INNER_TARGETS with the key of its side.`);
    }
  }
  for (const id of inner) {
    const [defId, partName] = id.split('.');
    const part = defs.find((d) => d.id === defId)?.anatomy?.parts[partName];
    if (!part || !interactive.has(defId)) continue;   // stale entries are the measure loop's to report
    // The entry's other direction: the def must say the part is a target. A nested interactive control says so
    // by what it nests; any other part says so with the `innerTarget` marker.
    const nestsControl = part.kind === 'nest' && !!part.nests && interactive.has(part.nests);
    if (!part.innerTarget && !nestsControl)
      out.push(`INNER_TARGETS names '${id}', and the def does not mark that part innerTarget (nor does it nest an interactive control) — the entry and the def disagree about whether it is a target. Mark the part, or drop the entry.`);
  }
  return out;
};

// SELF-CHECK: each representation arm fires on its own synthetic case, and a clean case fires none.
{
  const box = (innerTarget?: true) => ({ kind: 'box', size: 'size.{size}.height', ...(innerTarget ? { innerTarget } : {}) });
  const defOf = (id: string, parts: Record<string, unknown>) => ({ id, anatomy: { root: 'root', parts: { root: { kind: 'box', role: 'target' }, ...parts } } }) as unknown as ComponentDef;
  const MARK_CASES: Array<{ why: string; defs: ComponentDef[]; interactive: string[]; inner: string[]; want: RegExp | null }> = [
    { why: 'a mark on a def the gate does not measure', defs: [defOf('x', { slot: box(true) })], interactive: [], inner: [], want: /is not an INTERACTIVE control here/ },
    { why: 'a marked part INNER_TARGETS does not list', defs: [defOf('x', { slot: box(true) })], interactive: ['x'], inner: [], want: /marks it innerTarget, a second target inside 'x', and INNER_TARGETS does not list it/ },
    { why: 'a nested interactive control INNER_TARGETS does not list', defs: [defOf('x', { btn: { kind: 'nest', nests: 'y' } }), defOf('y', {})], interactive: ['x', 'y'], inner: [], want: /nests the interactive control 'y'/ },
    { why: 'an entry naming an unmarked part', defs: [defOf('x', { slot: box() })], interactive: ['x'], inner: ['x.slot'], want: /does not mark that part innerTarget/ },
    { why: 'a marked, listed part (clean)', defs: [defOf('x', { slot: box(true) })], interactive: ['x'], inner: ['x.slot'], want: null },
  ];
  for (const c of MARK_CASES) {
    const got = markFailures(c.defs, new Set(c.interactive), new Set(c.inner));
    if (c.want ? !got.some((f) => c.want!.test(f)) : got.length) selfFails.push(`markFailures, ${c.why}: ${c.want ? 'should FIRE' : 'should pass'}, got ${got.length ? got.join(' | ') : 'nothing'}.`);
  }
}
failures.push(...selfFails.filter((f) => f.startsWith('markFailures')));

// A code-side target nested in a host is a second target inside it too, but its box is below the floor by design, so
// INNER_TARGETS (which measures a side against the floor) cannot hold it. It is FLUSH_NESTS' to list and measure
// (#2427, the Counter's two), so this arm sees INTERACTIVE alone. (#2457 had it see CODE_SIDE_TARGETS as well, which
// would have demanded an INNER_TARGETS entry the measure loop then skips.)
failures.push(...markFailures(componentDefs, new Set(Object.keys(INTERACTIVE)), new Set(Object.keys(INNER_TARGETS))));
for (const id of Object.keys(CODE_SIDE_NESTED)) if (!(id in INNER_TARGETS)) failures.push(`CODE_SIDE_NESTED names '${id}', which INNER_TARGETS does not list — a stale entry.`);
for (const [id, inner] of Object.entries(INNER_TARGETS)) {
  const [defId, partName] = id.split('.');
  const def = componentDefs.find((d) => d.id === defId);
  const part = def?.anatomy?.parts[partName];
  if (!def || !part) { failures.push(`INNER_TARGETS names '${id}', which is not a part of a registered def — a stale entry measures nothing.`); continue; }
  if (!(defId in INTERACTIVE)) { failures.push(`INNER_TARGETS names '${id}', whose def is not an INTERACTIVE control.`); continue; }
  const nestsControl = part.kind === 'nest' && !!part.nests && part.nests in INTERACTIVE;
  if (!part.innerTarget && !nestsControl) continue;   // reported by `markFailures`
  // A single-size host (#2669, the Slider) has no size prop; its nested targets are measured at the size they nest.
  const size = INTERACTIVE[defId].single ? 'single' : defaultSizeOf(def);
  if (!size) { failures.push(`${id}: its def has no default size to measure the inner target at.`); continue; }
  const want = inner.key(size);
  // A NESTED CONTROL WITH NO SIDE OF ITS OWN (#2317): measured through the NESTED def's tokens, at the size the host
  // nests it at (its followed size, or the size its coordinate names).
  if (nestsControl && part.size === undefined && part.width === undefined && part.height === undefined) {
    const nesting = part.nesting as { variant?: Record<string, string>; follow?: readonly string[] } | undefined;
    const nestedSize = nesting?.follow?.includes('size') ? size : nesting?.variant?.size;
    const nested = componentDefs.find((d) => d.id === part.nests)!;
    const key = nestedSize ? inner.key(nestedSize) : undefined;
    const path = key ? (nested.tokens as Record<string, string>)[key] : undefined;
    const got = floorBuilds.map((b) => ({ density: b.density, px: path ? resolvePx(b.tree, b.root, path) : undefined }));
    if (!path || got.some((m) => m.px === undefined)) { failures.push(`${id}/${size}: the nested '${part.nests}' binds nothing at tokens['${key ?? '?'}'] that resolves on every floor density — cannot measure the nested target.`); continue; }
    const px = Math.min(...got.map((m) => m.px!));
    floorCount++;
    const bad = violation(px, 'floor');
    const codeSide = CODE_SIDE_NESTED[id];
    if (codeSide) {
      // Below the floor by decision: the floor moves to code, so the host must be a stated flush host, stating the
      // 44×44 rule (checked with FLUSH_BUTTON_HOSTS below) and its anchor in the SAME codeOnly entry.
      const codeOnly = codeOnlyText(def.anatomy?.codeOnly);
      const flush = nesting?.variant?.inset === 'flush' && FLUSH_BUTTON_HOSTS.has(defId);
      const anchored = codeOnly.some((e) => !flushRuleGap([e]).length && codeSide.anchor.test(e));
      rows.push(`${id}/${size} → ${part.nests} ${key} → ${path} = ${px}px in Figma; the floor is the code-side 44×44, anchored (${codeSide.why}) [nested target, code-side]${!bad || !flush || !anchored ? '  ✗' : ''}`);
      if (!bad) failures.push(`CODE_SIDE_NESTED names '${id}', whose nested box (${px}px) meets the floor — a stale entry; measure it as a nested target.`);
      else if (!flush) failures.push(`${id}/${size} (${inner.why}, ${path}) ${bad}, and its nested Button is not a flush Button of a FLUSH_BUTTON_HOSTS host — nothing carries the floor in code.`);
      else if (!anchored) failures.push(`${id}/${size} (${inner.why}, ${path}) ${bad}: no codeOnly entry states the code-side 44×44 together with its anchor (${codeSide.anchor.source}) — ${codeSide.why}.`);
      continue;
    }
    rows.push(`${id}/${size} → ${part.nests} ${key} → ${path} = ${px}px (min over ${FLOOR_DENSITIES.join('+')}) [floor, nested target]${bad ? '  ✗' : ''}`);
    if (bad) failures.push(`${id}/${size} (${inner.why}, ${path}) ${bad} on a ${got.find((m) => m.px === px)!.density} brand — a target inside a control must meet the floor too.`);
    continue;
  }
  // BOTH SIDES: a square's one `size`, or `width` and `height` each (the schema refuses a marked part with an
  // unbound side). Each must expand to the measured key, so a slot 4 wide and 44 tall cannot clear on its height.
  const sides = part.size !== undefined ? [part.size] : [part.width, part.height];
  const moved = sides.map((k) => k?.replace('{size}', size)).find((k) => k !== want);
  if (sides.some((k) => k === undefined) || moved !== undefined) { failures.push(`${id}/${size}: the part binds '${moved ?? 'nothing'}' as a side, not '${want}' (${inner.why}) — the inner target's binding moved. Re-point INNER_TARGETS['${id}'].key.`); continue; }
  const tokenPath = (def.tokens as Record<string, string>)[want];
  const measured = floorBuilds.map((b) => ({ density: b.density, px: tokenPath ? resolvePx(b.tree, b.root, tokenPath) : undefined }));
  if (!tokenPath || measured.some((m) => m.px === undefined)) { failures.push(`${id}/${size}: tokens['${want}'] does not resolve to a px on every floor density — cannot measure the inner target.`); continue; }
  const minPx = Math.min(...measured.map((m) => m.px!));
  floorCount++;
  const bad = violation(minPx, 'floor');
  rows.push(`${id}/${size} → ${tokenPath} = ${minPx}px (min over ${FLOOR_DENSITIES.join('+')}) [floor, inner target]${bad ? '  ✗' : ''}`);
  if (bad) failures.push(`${id}/${size} (${inner.why}, ${tokenPath}) ${bad} on a ${measured.find((m) => m.px === minPx)!.density} brand — a target inside a control must meet the floor too.`);
}

// ── FLUSH MEMBERS (#2408): the height above passes a flush member; its width floor is a code-side rule ──
{
  const FLUSH_CASES: Array<{ why: string; codeOnly: string[]; fires: boolean }> = [
    { why: 'the rule stated in one entry', codeOnly: ['touch-target-expansion — a flush button\'s hit area is at least 44×44 at medium and large sizes, and at least 24×24 at small, through a transparent ::before inset outward'], fires: false },
    { why: 'THE MUTATION: the size qualifier dropped back to every size', codeOnly: ['touch-target-expansion — a flush button\'s hit area is at least 44×44 at every size, through a transparent ::before inset outward'], fires: true },
    { why: 'THE MUTATION: the small clause removed', codeOnly: ['touch-target-expansion — a flush button\'s hit area is at least 44×44 at medium and large sizes, through a transparent ::before inset outward'], fires: true },
    { why: 'THE MUTATION: small at 44×44', codeOnly: ['touch-target-expansion — a flush button\'s hit area is at least 44×44 at medium and large sizes, and at least 44×44 at small, through a transparent ::before inset outward'], fires: true },
    { why: 'THE MUTATION: small re-added to the 44×44 scope', codeOnly: ['touch-target-expansion — a flush button\'s hit area is at least 44×44 at small, medium and large sizes, and at least 24×24 at small, through a transparent ::before inset outward'], fires: true },
    { why: 'THE MUTATION: medium dropped from the scope', codeOnly: ['touch-target-expansion — a flush button\'s hit area is at least 44×44 at large sizes, and at least 24×24 at small, through a transparent ::before inset outward'], fires: true },
    { why: 'THE MUTATION: the flush sentence deleted, the entry\'s other 44×44 and ::before left', codeOnly: ['touch-target-expansion — the hit box is decoupled (::before / absolute overlay), reconciling Apple HIG 44×44; a flush button hugs its label'], fires: true },
    { why: 'the phrases split across two entries do not state one rule', codeOnly: ['a flush hit area of at least 44×44', 'a ::before inset outward'], fires: true },
    { why: 'an empty codeOnly', codeOnly: [], fires: true },
  ];
  for (const c of FLUSH_CASES)
    if ((flushRuleGap(c.codeOnly).length > 0) !== c.fires) failures.push(`flushRuleGap, ${c.why}: should ${c.fires ? 'FIRE' : 'pass'}, but did not.`);
  // #2443: the size scopes against literals (owner Q170 B, Q174 B), so widening or narrowing either constant fails
  // here by name rather than passing on the def's size axis, which only checks their union.
  if (FLUSH_SIZES.join() !== 'medium,large')
    failures.push(`FLUSH_SIZES is [${FLUSH_SIZES.join(', ')}], but the 44×44 flush hit area is owed at medium and large only (owner Q170 B).`);
  if (FLUSH_SMALL_SIZES.join() !== 'small')
    failures.push(`FLUSH_SMALL_SIZES is [${FLUSH_SMALL_SIZES.join(', ')}], but the 24×24 flush hit area is owed at small only (owner Q174 B).`);
  // #2457: the round circle's at-floor scope against a literal too (owner Q287 A: 36 / 44 / 56), so narrowing it
  // cannot let the medium circle drop below 44 with every gate green.
  for (const id of ['flush-icon-button']) {
    const roundSizes = CODE_SIDE_TARGETS[id]?.atFloor?.sizes ?? [];
    if (roundSizes.join() !== 'medium,large')
      failures.push(`${id} atFloor.sizes is [${roundSizes.join(', ')}], but the round circle is held to the 44px floor at medium and large (owner Q287 A).`);
  }
}
for (const def of componentDefs) {
  if (!(def.id in INTERACTIVE)) continue;
  const flushes = Object.values(def.anatomy?.parts ?? {}).some((p) => p.flush);
  if (flushes && !FLUSH_MEMBERS.has(def.id))
    failures.push(`${def.id}: has a flush part, which drops its width floor, and FLUSH_MEMBERS does not list it — its hit target is measured on height alone. Add it, and state the 44×44 code-side hit area in its codeOnly.`);
  if (!flushes && FLUSH_MEMBERS.has(def.id))
    failures.push(`FLUSH_MEMBERS names '${def.id}', which has no flush part — a stale entry.`);
}
// The hosts of a nested flush Button (FLUSH_BUTTON_HOSTS; FLUSH_NESTS below is the Counter's different rule), both ways, and each states the code-side rule in its own codeOnly.
for (const def of componentDefs) {
  if (!(def.id in INTERACTIVE)) continue;
  const nestsFlush = Object.values(def.anatomy?.parts ?? {}).some((p) => p.kind === 'nest' && !!p.nests && p.nests in INTERACTIVE
    && (p.nesting as { variant?: Record<string, string> } | undefined)?.variant?.inset === 'flush');
  if (nestsFlush && !FLUSH_BUTTON_HOSTS.has(def.id))
    failures.push(`${def.id}: nests a flush Button, whose width floor is code-side, and FLUSH_BUTTON_HOSTS does not list it — state the 44×44 code-side hit area in its codeOnly and list it.`);
  if (!nestsFlush && FLUSH_BUTTON_HOSTS.has(def.id))
    failures.push(`FLUSH_BUTTON_HOSTS names '${def.id}', which nests no flush Button — a stale entry.`);
  if (nestsFlush) {
    const gap = flushRuleGap(codeOnlyText(def.anatomy?.codeOnly));
    rows.push(`${def.id} → a nested flush Button; hit area ≥ 44×44 in code at ${FLUSH_SIZES.join(' and ')}, ≥ 24×24 at ${FLUSH_SMALL_SIZES.join(', ')} (codeOnly) [code-side rule, #2317]${gap.length ? '  ✗' : ''}`);
    if (gap.length) failures.push(`${def.id}: nests a flush Button, and no codeOnly entry states its code-side hit area, 44×44 at medium and large and 24×24 at small (missing or over-scoped: ${gap.join(', ')}).`);
  }
}
for (const id of FLUSH_MEMBERS) {
  const def = componentDefs.find((d) => d.id === id);
  if (!def || !(id in INTERACTIVE)) { failures.push(`FLUSH_MEMBERS names '${id}', which is not an INTERACTIVE def.`); continue; }
  const sizes = [...((def.variants?.size as string[] | undefined) ?? [])].sort();
  const scoped = [...FLUSH_SIZES, ...FLUSH_SMALL_SIZES].sort();
  if (sizes.join() !== scoped.join())
    failures.push(`${id}: size axis is [${sizes.join(', ')}], but the flush rule scopes 44×44 to [${FLUSH_SIZES.join(', ')}] and 24×24 to [${FLUSH_SMALL_SIZES.join(', ')}] — decide the new size's hit area with the owner (Q170, Q174), then list it here.`);
  const gap = flushRuleGap(codeOnlyText(def.anatomy?.codeOnly));
  rows.push(`${id}/inset=flush → width floor dropped; hit area ≥ 44×44 in code at ${FLUSH_SIZES.join(' and ')}, ≥ 24×24 at ${FLUSH_SMALL_SIZES.join(', ')} (codeOnly) [code-side rule, #2408, Q170 B, Q174 B]${gap.length ? '  ✗' : ''}`);
  if (gap.length) failures.push(`${id}/inset=flush: no codeOnly entry states the code-side hit area, 44×44 at medium and large and 24×24 at small (missing or over-scoped: ${gap.join(', ')}) — a flush member has no width floor, so the height measured above does not cover it. State that its hit area is at least 44×44 at medium and large sizes and at least 24×24 at small in code through a ::before extension (owner Q154 A, Q170 B, Q174 B, #2408).`);
  // THE FLOOR AS A SPACING TOKEN (owner Q141 revised, Q-HT1 A on #3408). The code-side floor above is prose; code
  // reads it as a token, `size.<size>.hit-target`, a `space.*` step at every size (no dedicated hit-target tokens,
  // no mixing token types). EXPECTED is CODE_FLOOR_PX, literals here; ACTUAL is the emitted px of the token the def
  // binds, read through `def.tokens` on every density's build. Re-pointing medium at `space.500` (40px), or binding
  // a `size.*` rung, fails here by name.
  for (const s of sizes) {
    const key = `size.${s}.hit-target`;
    const ref = def.tokens?.[key];
    const want = CODE_FLOOR_PX[s];
    if (want === undefined) { failures.push(`${id}/${s}: CODE_FLOOR_PX states no floor for this size — decide its code-side hit area with the owner, then add it.`); continue; }
    if (ref === undefined) { failures.push(`${id}/${s}: binds no code-side hit-target floor at tokens['${key}'] — the ${want}px floor must be stated as a spacing token (owner Q141, Q-HT1 A).`); continue; }
    if (!/^space\.[0-9]+$/.test(ref)) { failures.push(`${id}/${s}: tokens['${key}'] is '${ref}', not a space.* step — hit-target floors bind spacing tokens at every size (owner Q141 revised).`); continue; }
    const got = [...floorBuilds, compactBuild].map((b) => ({ density: b.density, px: resolvePx(b.tree, b.root, ref) }));
    const off = got.filter((g) => g.px !== want);
    rows.push(`${id}/${s} → code-side hit-target floor ${ref} = ${got.map((g) => g.px).join('/')}px (want ${want}) [Q141, Q-HT1 A]${off.length ? '  ✗' : ''}`);
    if (off.length) failures.push(`${id}/${s}: tokens['${key}'] → ${ref} resolves to ${off.map((g) => `${g.px === undefined ? 'nothing' : `${g.px}px`} on ${g.density}`).join(', ')}, but the code-side hit-target floor at ${s} is ${want}px (owner Q141, Q-HT1 A).`);
  }
}

const comfortable = floorBuilds.find((b) => b.density === 'comfortable')!;
// ── CODE-SIDE TARGETS (#2457): below the floor at every size, and the 44×44 code-side rule stated twice ──
{
  const CASES: Array<{ why: string; entries: string[]; rule: RegExp[]; fires: boolean }> = [
    { why: 'the rule stated in one codeOnly entry', entries: ['the hit area is at least 44×44px at every size in code: a transparent ::before inset outward and centered on the glyph'], rule: CODE_SIDE_RULE, fires: false },
    { why: 'THE MUTATION: the size scope dropped', entries: ['the hit area is at least 44×44px in code: a transparent ::before inset outward and centered on the glyph'], rule: CODE_SIDE_RULE, fires: true },
    { why: 'the phrases split across two entries', entries: ['at least 44×44px at every size', 'a ::before inset outward and centered on the glyph'], rule: CODE_SIDE_RULE, fires: true },
    { why: 'the shipped instruction stated', entries: ['Extend its hit area in code to at least 44×44px at every size, with a transparent `::before` inset outward'], rule: CODE_SIDE_DOC, fires: false },
    { why: 'THE MUTATION: the shipped instruction deleted', entries: ['Always give it an accessible name (a verb)'], rule: CODE_SIDE_DOC, fires: true },
    { why: 'an empty list', entries: [], rule: CODE_SIDE_DOC, fires: true },
  ];
  for (const c of CASES)
    if ((ruleGap(c.entries, c.rule).length > 0) !== c.fires) failures.push(`ruleGap, ${c.why}: should ${c.fires ? 'FIRE' : 'pass'}, but did not.`);
}
for (const [id, target] of Object.entries(CODE_SIDE_TARGETS)) {
  const def = componentDefs.find((d) => d.id === id);
  if (!def) continue;   // reported as stale above
  const declared = def.variants?.size as string[] | undefined;
  if (target.single && declared) { failures.push(`${id}: CODE_SIDE_TARGETS lists it single-size, and it declares variants.size [${declared.join(', ')}] — measure each size instead.`); continue; }
  const sizes = target.single ? ['single'] : declared ?? [];
  if (!sizes.length) { failures.push(`${id}: CODE_SIDE_TARGETS measures each size, and the def declares no size axis.`); continue; }
  for (const size of sizes) {
    const path = (def.tokens as Record<string, string> | undefined)?.[target.key(size)];
    const px = path ? resolvePx(comfortable.tree, comfortable.root, path) : undefined;
    if (px === undefined) { failures.push(`${id}/${size}: tokens['${target.key(size)}'] does not resolve to a px on the comfortable build (${target.why}) — the box binding moved. Re-point CODE_SIDE_TARGETS['${id}'].key.`); continue; }
    const bad = violation(px, 'exception');
    rows.push(`${id}/${size} → ${path} = ${px}px (comfortable) [code-side hit area ≥ 44×44 at every size, #2457, Q283.3 A]${bad ? '  ✗' : ''}`);
    if (bad) failures.push(`${id}/${size} (${target.why}) ${bad} — a box at the floor is an INTERACTIVE control, measured on its own box; move it there.`);
  }
  if (target.atFloor) {
    const at = target.atFloor;
    for (const size of at.sizes) {
      const path = (def.tokens as Record<string, string> | undefined)?.[at.key(size)];
      const measured = floorBuilds.map((b) => ({ density: b.density, px: path ? resolvePx(b.tree, b.root, path) : undefined }));
      if (!path || measured.some((m) => m.px === undefined)) { failures.push(`${id}/${size}: tokens['${at.key(size)}'] does not resolve to a px on every floor density (${at.why}) — the box binding moved. Re-point CODE_SIDE_TARGETS['${id}'].atFloor.key.`); continue; }
      const minPx = Math.min(...measured.map((m) => m.px!));
      floorCount++;
      const bad = violation(minPx, 'floor');
      rows.push(`${id}/${size} → ${path} = ${minPx}px (min over ${FLOOR_DENSITIES.join('+')}) [floor, ${at.why}, #2457 Q287 A]${bad ? '  ✗' : ''}`);
      if (bad) failures.push(`${id}/${size} (${at.why}, ${path}) ${bad} on a ${measured.find((m) => m.px === minPx)!.density} brand — the round circle at this size is its own target and must meet the floor.`);
    }
  }
  const ruleMiss = ruleGap(codeOnlyText(def.anatomy?.codeOnly), CODE_SIDE_RULE);
  if (ruleMiss.length) failures.push(`${id}: no codeOnly entry states the code-side hit area (missing: ${ruleMiss.join(', ')}) — its box is below the floor by design, so the rule is the only target it has. State that the hit area is at least 44×44px at every size in code, through a ::before inset outward and centered on the glyph (owner Q283.3 A, #2457).`);
  const docMiss = ruleGap(def.docs?.implementation ?? [], CODE_SIDE_DOC);
  if (docMiss.length) failures.push(`${id}: the shipped docs.implementation does not tell the implementer to extend the hit area (missing: ${docMiss.join(', ')}) — codeOnly never ships, so without this the code docs lose the only 44×44 target the control has. Keep a docs.implementation entry: "Extend its hit area in code to at least 44×44px at every size, with a transparent ::before inset outward…" (owner Q283.3 A, #2457).`);
}

// ── FLUSH NESTS (#2427): every code-side nest listed, and each listed pair 44px apart center to center ──────────
{
  const defOf = (id: string, parts: Record<string, unknown>) => ({ id, anatomy: { root: 'row', parts: { row: { kind: 'box' }, ...parts } } }) as unknown as ComponentDef;
  const nest = (to: string) => ({ kind: 'nest', nests: to });
  const CASES: Array<{ why: string; defs: ComponentDef[]; listed: Record<string, { parts: string[] }>; want: RegExp | null }> = [
    { why: 'a code-side nest FLUSH_NESTS does not list', defs: [defOf('h', { a: nest('c') })], listed: {}, want: /FLUSH_NESTS does not list it/ },
    { why: 'a listed part that nests no code-side target', defs: [defOf('h', { a: nest('other') })], listed: { h: { parts: ['a'] } }, want: /a stale entry measures nothing/ },
    { why: 'a listed host that is not a def', defs: [], listed: { h: { parts: [] } }, want: /is not a def/ },
    { why: 'every code-side nest listed (clean)', defs: [defOf('h', { a: nest('c'), b: nest('c') })], listed: { h: { parts: ['a', 'b'] } }, want: null },
  ];
  for (const c of CASES) {
    const got = flushNestFailures(c.defs, new Set(['c']), c.listed);
    if (c.want ? !got.some((f) => c.want!.test(f)) : got.length) failures.push(`flushNestFailures, ${c.why}: ${c.want ? 'should FIRE' : 'should pass'}, got ${got.length ? got.join(' | ') : 'nothing'}.`);
  }
}
failures.push(...flushNestFailures(componentDefs, new Set(Object.keys(CODE_SIDE_TARGETS)), FLUSH_NESTS));
{
  // ACTUAL, off the PROJECTED plans on the comfortable build: half of each nested box (the nested def's own root
  // `size` key, filled from the instance's coordinate), plus every frame between the two (its minimum width and
  // inline padding — a hugging value can only be wider), plus the row's gap on each side. A lower bound on the
  // real spacing, held to 44.
  const pxOf = (name: string | undefined): number => (name ? resolvePx(comfortable.tree, comfortable.root, name.replace(/\//g, '.')) ?? NaN : 0);
  type PlanNode = { name: string; type?: string; visible?: boolean; layoutMode?: string; primaryAxisAlignItems?: string; counterAxisAlignItems?: string; absoluteInset?: string; nestTarget?: string; nestVariant?: Record<string, string>; minWidth?: number; bound?: Record<string, string>; children?: PlanNode[] };
  const sideOf = (n: PlanNode): number => {
    const nested = componentDefs.find((d) => d.id === n.nestTarget);
    const key = nested?.anatomy ? nested.anatomy.parts[nested.anatomy.root]?.size : undefined;
    const filled = key?.replace(/\{([a-zA-Z]+)\}/g, (m, a: string) => n.nestVariant?.[a] ?? m);
    const path = filled ? (nested!.tokens as Record<string, string>)[filled] : undefined;
    return path ? resolvePx(comfortable.tree, comfortable.root, path) ?? NaN : NaN;
  };
  // Where a named node's CENTER sits along x inside `n`, from `n`'s own layout: padding, gaps, and each child placed by the
  // frame's alignment, so a button centered in a narrower cell (#2606) reaches past it evenly, as on the host. Text counts
  // 0 and a hugging frame its minimum, so the distance between two centers is a lower bound on the real one.
  const widthOf = (n: PlanNode): number => {
    if (n.nestTarget) return sideOf(n);
    if (n.bound?.width) return pxOf(n.bound.width);
    if (n.type === 'TEXT') return 0;
    const kids = (n.children ?? []).filter((c) => c.visible !== false && c.absoluteInset === undefined);
    const inner = n.layoutMode === 'VERTICAL' ? Math.max(0, ...kids.map(widthOf)) : kids.reduce((t, c) => t + widthOf(c), 0) + Math.max(0, kids.length - 1) * pxOf(n.bound?.itemSpacing);
    return Math.max(n.minWidth ?? 0, inner + pxOf(n.bound?.paddingLeft) + pxOf(n.bound?.paddingRight));
  };
  const centerOf = (n: PlanNode, name: string): number | undefined => {
    const kids = (n.children ?? []).filter((c) => c.name === name || (c.visible !== false && c.absoluteInset === undefined));
    const gap = pxOf(n.bound?.itemSpacing), left = pxOf(n.bound?.paddingLeft);
    const room = widthOf(n) - left - pxOf(n.bound?.paddingRight);
    const row = n.layoutMode !== 'VERTICAL';
    const align = row ? n.primaryAxisAlignItems : n.counterAxisAlignItems;
    const shift = (w: number): number => (align === 'CENTER' ? (room - w) / 2 : align === 'MAX' ? room - w : 0);
    let x = left + (row ? shift(kids.reduce((t, c) => t + widthOf(c), 0) + Math.max(0, kids.length - 1) * gap) : 0);
    for (const c of kids) {
      const w = widthOf(c), at = row ? x : left + shift(w);
      if (c.name === name) return at + w / 2;
      const inside = centerOf(c, name);
      if (inside !== undefined) return at + inside;
      if (row) x += w + gap;
    }
    return undefined;
  };
  let measuredPairs = 0;
  const paired = Object.entries(FLUSH_NESTS).flatMap(([id, fn]) => (fn.pair ? [[id, { ...fn, pair: fn.pair }] as const] : []));
  for (const [id, fn] of paired) {
    const def = componentDefs.find((d) => d.id === id);
    if (!def) continue;   // reported as stale above
    let closest = Infinity;
    let at = '';
    for (const plan of figmaAnatomySet(def)) {
      const centers = fn.pair.map((name) => centerOf(plan.root as unknown as PlanNode, name));
      if (centers[0] === undefined || centers[1] === undefined) {
        // A pair the state leaves out whole (Number input's read-only, #2606) has no two areas to space; half a pair does.
        if (centers[0] === centers[1] && fn.area) continue;
        failures.push(`${id} @ ${planComponentName(plan)}: FLUSH_NESTS pair [${fn.pair.join(', ')}] is not in the member — the spacing between them cannot be measured.`); continue;
      }
      const d = centers[1] - centers[0];
      if (!Number.isFinite(d)) { failures.push(`${id} @ ${planComponentName(plan)}: the spacing between ${fn.pair.join(' and ')} does not resolve to px on the comfortable build — a nested box key or a bound padding moved.`); continue; }
      if (d < closest) { closest = d; at = planComponentName(plan); }
    }
    if (closest === Infinity) continue;
    measuredPairs++;
    const bad = closest < FLUSH_NEST_SPACING_PX;
    rows.push(`${id}: ${fn.pair.join(' ↔ ')} at least ${closest}px apart center to center (closest at ${at}, comfortable) [code-side hit areas, ≥ ${FLUSH_NEST_SPACING_PX}px, Q296 A, #2427]${bad ? '  ✗' : ''}`);
    if (bad) failures.push(`${id}: ${fn.pair.join(' and ')} (${fn.why}) are ${closest}px apart center to center at ${at} — below ${FLUSH_NEST_SPACING_PX}px, so their 44×44 code-side hit areas overlap (owner Q296 A). Widen what sits between them.`);
  }
  for (const [id, fn] of paired) {
    const def = componentDefs.find((d) => d.id === id);
    if (!def || !fn.area) continue;
    const sizes = (def.variants?.size ?? []) as string[];
    if ([...sizes].sort().join() !== Object.keys(fn.area.px).sort().join()) failures.push(`${id}: its size axis is [${sizes.join(', ')}] and FLUSH_NESTS states a hit area for [${Object.keys(fn.area.px).join(', ')}] — decide the new size's area.`);
    for (const [size, [w, h]] of Object.entries(fn.area.px)) {
      const box = pxOf((def.tokens as Record<string, string>)[fn.area.height(size)]);
      rows.push(`${id}/${size} → each button's hit area ${w}×${h}px in a ${box}px field (comfortable, codeOnly) [#2606]`);
      if (box !== h) failures.push(`${id}/${size}: the stated hit area is ${h}px tall and the field is ${box}px — the area stops at the field's edge, so the two are one number.`);
      if (w > FLUSH_NEST_SPACING_PX) failures.push(`${id}/${size}: a ${w}px wide hit area is wider than the ${FLUSH_NEST_SPACING_PX}px between the two centers, so the areas overlap.`);
      const floor = size === 'small' ? AREA_MIN_PX : FLOOR_PX;
      if (Math.min(w, h) < floor) failures.push(`${id}/${size}: a ${w}×${h}px hit area is under ${floor}px${size === 'small' ? ' (WCAG 2.5.8)' : ''}.`);
    }
    for (const [where, text] of [['codeOnly', codeOnlyText(def.anatomy?.codeOnly)], ['accessibility.wcag', def.accessibility?.wcag ?? []]] as const)
      if (!text.some((t) => fn.area!.phrase.test(t))) failures.push(`${id}: ${where} does not state its buttons' hit areas (missing: ${fn.area.phrase.source}) — the drawn button is a 20 or 24px glyph, so the statement is the only target it has.`);
    if (!(def.docs?.implementation ?? []).some((t) => fn.area!.doc.test(t))) failures.push(`${id}: the shipped docs.implementation does not tell the implementer the buttons' hit area (missing: ${fn.area.doc.source}).`);
  }
  if (measuredPairs !== paired.length && !failures.length)
    failures.push(`FLUSH_NESTS lists ${paired.length} host(s) with a pair and ${measuredPairs} pair(s) were measured — a host measured nowhere asserts nothing.`);
}

// ── NESTED ACTION HOSTS (owner decision C1, #5047): the room a host leaves its nested small action and its close ─────
// A small text Button nested in a Toast or Banner is 36px tall (28 at compact), so its own box is below the floor. Its
// hit area is code-side: at least 44×44 where the host leaves room, stopping at the MIDPOINT of the gap to a
// neighboring target, inside the host's box, and never less than 24 (WCAG 2.5.8). The close (a 20px flush glyph, a
// CODE_SIDE_TARGETS member) keeps its 44 width by leaning OUTWARD past the host's end edge, since its inward reach stops
// at the midpoint too. Before C1 a 44 centered on Toast's close reached 8px into the action's box.
//
// EXPECTED is authored here per density, by hand from the design pass (#5047 batch 3) and re-done on the tokens the
// three densities emit, never computed by this file's own arithmetic (docs/34):
//   toast  action height = min(44, card) with card = max(min-height, pad-y + small Button + pad-y):
//            comfortable max(44, 8+36+8) = 52 → 44; compact max(36, 6+28+6) = 40 → 40; spacious max(56, 12+44+12) → 44.
//          close past the end edge = 44 − 20 glyph − 2 (half the 4px controls gap) − pad-end: 14 / 16 / 10.
//   banner action height = box + 2 × min((44 − box)/2, actions-gap above, pad below): 36+2×4 = 44; 28+2×8 = 44; 44.
//          close past the end edge = 44 − 20 − gap/2 − pad: 44−20−6−16 = 2; 44−20−4−12 = 8; 44−20−8−20 < 0 → 0.
// The design pass's own Toast numbers (44×36 and 18px at compact) assumed a 4px compact padding; the emitted step is 6px.
// ACTUAL is computed below from the emitted tokens, through each def's own keys after its density step, so a moved
// gap, padding or floor fails by name. `binds` holds, as literals, which key each measured part binds, so a part pointed
// at another key fails by name too: without it the arm would go on measuring a key the part no longer uses.
//   banner full-bleed (owner answer A, 2026-12-21): the end edge is the page's edge, so the close stops there and its width
//          is min(44, 20 glyph + gap/2 + pad): 20+6+16 = 42; 20+4+12 = 36; 20+8+20 = 48 → 44. Contained is unchanged.
// The nest list is compared both ways against the anatomy, so a second action
// fails by name, and the phrases of the rule are literals here, never read off the def.
type NestedRoom = { action: number; closePast: number; closeInside: number };
type NestedDensity = 'comfortable' | 'compact' | 'spacious';
type NestedHost = {
  action: string; close: string;
  /** The Button inset the action nests, and for a flush one the phrases that say where its hit area's width comes from. */
  inset: 'default' | 'flush'; insetRule?: readonly RegExp[];
  // How the action's vertical room is bounded: 'card' (inside the host's box, floored by its min-height) or 'gaps'
  // (the gap above and the padding below, a lower bound that ignores the non-target text above).
  room: { kind: 'card'; padY: string; minHeight: string } | { kind: 'gaps'; above: string; below: string };
  closeGap: string; closePad: string;
  /** `<part>.<field>` → the key that part binds there. `null`: the field is unset, since setting it would override a measured one. */
  binds: Record<string, string | null>;
  expected: Record<NestedDensity, Omit<NestedRoom, 'closeInside'>>;
  /** The action's OTHER place, for a host whose action moves (Banner, #5047): in the row beside the close. `block` pads it
   *  above and below, `gap` parts it from the close, and `reach` is how far past its end edge its area goes. */
  atEnd?: { block: string; gap: string; action: number; reach: Record<NestedDensity, number>; rule: readonly RegExp[] };
  /** The close's width where it stops at the host's end edge, for a host with such a member. */
  clipped?: { axis: string; value: string; width: Record<NestedDensity, number>; rule: readonly RegExp[] };
  why: string;
};
const NESTED_ACTION_HOSTS: Record<string, NestedHost> = {
  toast: {
    action: 'action', close: 'close', inset: 'default', room: { kind: 'card', padY: 'pad-y', minHeight: 'min-height' }, closeGap: 'controls-gap', closePad: 'pad-end',
    binds: { 'container.minHeight': 'min-height', 'container.padding.block': 'pad-y', 'container.padding.blockEnd': null, 'container.padding.inlineEnd': 'pad-end', 'controls.gap': 'controls-gap' },
    expected: { comfortable: { action: 44, closePast: 14 }, compact: { action: 40, closePast: 16 }, spacious: { action: 44, closePast: 10 } },
    why: "the Toast's action beside its close, 4px apart, inside a card one small Button plus its padding tall",
  },
  banner: {
    action: 'action', close: 'close', room: { kind: 'gaps', above: 'actions-gap', below: 'pad' }, closeGap: 'gap', closePad: 'pad',
    binds: { 'container.padding.block': 'pad', 'container.padding.blockEnd': null, 'container.padding.inlineLabel': 'pad', 'container.padding.inlineEnd': null, 'container.gap': 'gap', 'content.gap': 'gap', 'content.rowGap': 'actions-gap', 'actions.paddingTop': null },
    expected: { comfortable: { action: 44, closePast: 2 }, compact: { action: 44, closePast: 8 }, spacious: { action: 44, closePast: 0 } },
    // Flush (Q-BN5 A, #5047): the box is only as wide as its label, so the note says where the rest of the 44 goes.
    inset: 'flush', insetRule: [/The button is flush/, /needs more width as well as more height/, /the rest of its width goes toward the text/, /Under the text it is centered on the label/],
    // The end place (#5047): half the 12/8/16 gap to the close, by hand; 44 tall inside the 16/12/20 padding.
    atEnd: {
      block: 'pad', gap: 'gap', action: 44, reach: { comfortable: 6, compact: 4, spacious: 8 },
      rule: [/At the end of the row that neighbor is the close button/, /6px past the button's end edge at comfortable, 4 at compact and 8 at spacious/],
    },
    clipped: {
      axis: 'edge', value: 'full-bleed', width: { comfortable: 42, compact: 36, spacious: 44 },
      rule: [/leans outward/, /On a full-bleed banner/, /stops at the banner's end edge/, /42×44px at comfortable, 36×44px at compact and 44×44px at spacious/],
    },
    why: "the Banner's action under the text or at the end of its row, and its close one gap from the content",
  },
};
/** The hit-area target, the WCAG 2.5.5 number, and the 2.5.8 minimum: literals, not FLOOR_PX or MIN_TARGET_PX's source. */
const NESTED_TARGET_PX = 44;
const NESTED_MIN_PX = 24;
const NESTED_BUTTONS = new Set(['button', 'button-neutral', 'button-destructive']);
// The rule's phrases, each required in ONE codeOnly entry of the host (the action's entry), and the close's.
const NESTED_ACTION_RULE = [/the nested small text Button is extended in code to at least 44×44px where the (toast|banner) leaves room/, /stops at the midpoint of the gap between them/, /never less than 24/, /owner decision C1/];
const NESTED_CLOSE_RULE = [/stops at the midpoint of the/, /leans outward/, /past the (card|banner)'s end edge/];
/** ACTUAL: the room one host leaves at one density, from a px resolver and the host's density-stepped tokens. Pure. */
const nestedRoom = (h: NestedHost, tokens: Record<string, string>, px: (path: string | undefined) => number, button: number, glyph: number, target: number): NestedRoom => {
  const t = (k: string) => px(tokens[k]);
  let action: number;
  if (h.room.kind === 'card') action = Math.min(target, Math.max(t(h.room.minHeight), 2 * t(h.room.padY) + button));
  else action = button + 2 * Math.max(0, Math.min((target - button) / 2, t(h.room.above), t(h.room.below)));
  const toEdge = glyph + t(h.closeGap) / 2 + t(h.closePad);
  return { action, closePast: Math.max(0, target - toEdge), closeInside: Math.min(target, toEdge) };
};
/** The bindings of `binds` the parts do not hold, as `<site> binds <got>, not <want>`. Pure, so the self-check can drive it. */
const bindGaps = (parts: Record<string, unknown>, binds: NestedHost['binds']): string[] =>
  Object.entries(binds).flatMap(([site, want]) => {
    const got = site.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], parts) ?? null;
    return got === want ? [] : [`${site} binds ${got === null ? 'nothing' : `'${String(got)}'`}, not ${want === null ? 'nothing' : `'${want}'`}`];
  });
{
  // SELF-CHECK (docs/34): the arithmetic moves with each input it reads.
  const toks = { a: 'A', b: 'B', g: 'G', p: 'P' };
  const vals: Record<string, number> = { A: 8, B: 16, G: 12, P: 16 };
  const host = (room: NestedHost['room']): NestedHost => ({ ...NESTED_ACTION_HOSTS.banner, room, closeGap: 'g', closePad: 'p' });
  const px = (v: Record<string, number>) => (p: string | undefined) => (p ? v[p] ?? NaN : NaN);
  const CASES: Array<{ why: string; got: NestedRoom; want: NestedRoom }> = [
    { why: 'gaps with room', got: nestedRoom(host({ kind: 'gaps', above: 'a', below: 'b' }), toks, px(vals), 28, 20, 44), want: { action: 44, closePast: 2, closeInside: 42 } },
    { why: 'THE MUTATION: the gap above to 0', got: nestedRoom(host({ kind: 'gaps', above: 'a', below: 'b' }), toks, px({ ...vals, A: 0 }), 28, 20, 44), want: { action: 28, closePast: 2, closeInside: 42 } },
    { why: 'a card shorter than 44', got: nestedRoom(host({ kind: 'card', padY: 'a', minHeight: 'b' }), toks, px({ ...vals, A: 4 }), 28, 20, 44), want: { action: 36, closePast: 2, closeInside: 42 } },
    { why: 'a close with padding to spare', got: nestedRoom(host({ kind: 'card', padY: 'a', minHeight: 'b' }), toks, px({ ...vals, P: 30 }), 36, 20, 44), want: { action: 44, closePast: 0, closeInside: 44 } },
  ];
  for (const c of CASES)
    if (c.got.action !== c.want.action || c.got.closePast !== c.want.closePast || c.got.closeInside !== c.want.closeInside) failures.push(`nestedRoom, ${c.why}: want ${JSON.stringify(c.want)}, got ${JSON.stringify(c.got)}.`);
  const parts = { box: { gap: 'g', padding: { block: 'p' } } };
  const BINDS: Array<{ why: string; binds: NestedHost['binds']; want: string }> = [
    { why: 'every binding held, one unset', binds: { 'box.gap': 'g', 'box.padding.block': 'p', 'box.padding.blockEnd': null }, want: '' },
    { why: 'THE MUTATION: a part on another key', binds: { 'box.gap': 'x' }, want: "box.gap binds 'g', not 'x'" },
    { why: 'a field set that must be unset', binds: { 'box.padding.block': null }, want: "box.padding.block binds 'p', not nothing" },
    { why: 'a part that is gone', binds: { 'gone.padding.block': 'p' }, want: "gone.padding.block binds nothing, not 'p'" },
  ];
  for (const c of BINDS) {
    const got = bindGaps(parts, c.binds).join('; ');
    if (got !== c.want) failures.push(`bindGaps, ${c.why}: want '${c.want}', got '${got}'.`);
  }
}
{
  const buildsByDensity = { comfortable: comfortable, compact: compactBuild, spacious: floorBuilds.find((b) => b.density === 'spacious')! };
  let measured = 0;
  for (const [id, h] of Object.entries(NESTED_ACTION_HOSTS)) {
    const def = componentDefs.find((d) => d.id === id);
    if (!def) { failures.push(`NESTED_ACTION_HOSTS names '${id}', which is not a def — a stale entry.`); continue; }
    const parts = def.anatomy?.parts ?? {};
    // The nest list, both ways: every nested Button of the host is the listed action, and the listed parts exist.
    const nestedButtons = Object.entries(parts).filter(([, p]) => p.kind === 'nest' && !!p.nests && NESTED_BUTTONS.has(p.nests)).map(([n]) => n);
    for (const n of nestedButtons.filter((x) => x !== h.action))
      failures.push(`${id}.${n}: nests a Button ('${parts[n]!.nests}') that NESTED_ACTION_HOSTS['${id}'] does not list as its action — a second nested action has no measured hit area, and each host holds one action at most (Banner Q533.1, Toast's own def).`);
    if (!nestedButtons.includes(h.action)) failures.push(`NESTED_ACTION_HOSTS['${id}'].action is '${h.action}', which is not a nested Button of '${id}' — a stale entry measures nothing.`);
    const closePart = parts[h.close];
    if (closePart?.kind !== 'nest' || !closePart.nests || !(closePart.nests in CODE_SIDE_TARGETS)) { failures.push(`NESTED_ACTION_HOSTS['${id}'].close is '${h.close}', which is not a nest of a code-side target in '${id}' — a stale entry.`); continue; }
    const size = (parts[h.action] as { nesting?: { variant?: Record<string, string> } }).nesting?.variant?.size;
    if (size !== 'small') failures.push(`${id}.${h.action}: nests the Button at size '${size}', and NESTED_ACTION_HOSTS measures a small one — re-measure the room before changing the size.`);
    const inset = (parts[h.action] as { nesting?: { variant?: Record<string, string> } }).nesting?.variant?.inset;
    if (inset !== h.inset) failures.push(`${id}.${h.action}: nests the Button at inset '${inset}', and NESTED_ACTION_HOSTS measures '${h.inset}' — the button's side padding moved, so restate the width of its hit area.`);
    for (const g of bindGaps(parts, h.binds))
      failures.push(`${id}: ${g} — NESTED_ACTION_HOSTS measures the nested hit areas through that binding, so its numbers no longer describe the part. Restore the binding, or re-measure and restate the codeOnly numbers.`);
    // Every key the room is measured through is one `binds` holds, so the two lists cannot part.
    const measuredKeys = [...(h.atEnd ? [h.atEnd.block, h.atEnd.gap] : []), ...(h.room.kind === 'card' ? [h.room.padY, h.room.minHeight] : [h.room.above, h.room.below]), h.closeGap, h.closePad];
    for (const k of measuredKeys.filter((x) => !Object.values(h.binds).includes(x)))
      failures.push(`NESTED_ACTION_HOSTS['${id}'] measures '${k}', and its binds hold no part to that key.`);
    if (h.clipped && !def.variants?.[h.clipped.axis]?.includes(h.clipped.value))
      failures.push(`NESTED_ACTION_HOSTS['${id}'].clipped names ${h.clipped.axis}=${h.clipped.value}, which '${id}' does not have — a stale entry.`);
    const button = componentDefs.find((d) => d.id === 'button')!;
    const closeDef = componentDefs.find((d) => d.id === closePart.nests)!;
    for (const [density, b] of Object.entries(buildsByDensity) as Array<[keyof NestedHost['expected'], typeof comfortable]>) {
      const px = (path: string | undefined): number => (path ? resolvePx(b.tree, b.root, path) ?? NaN : NaN);
      const tokens = applySpacingDensity(def, density).tokens as Record<string, string>;
      const target = px(tokens['action-hit-target']);
      if (target !== NESTED_TARGET_PX) failures.push(`${id}: tokens['action-hit-target'] → ${tokens['action-hit-target']} resolves to ${target}px on ${density}, and the nested action's code-side hit area is ${NESTED_TARGET_PX}px (owner decision C1, #5047).`);
      const got = nestedRoom(h, tokens, px, px((button.tokens as Record<string, string>)['size.small.height']), px((closeDef.tokens as Record<string, string>)['size.small.flush']), NESTED_TARGET_PX);
      const want = h.expected[density];
      measured++;
      const bad = got.action !== want.action || got.closePast !== want.closePast || got.action < NESTED_MIN_PX;
      rows.push(`${id}/${density}: action hit area ${NESTED_TARGET_PX}×${got.action}, close ${got.closePast}px past the end edge (want ${NESTED_TARGET_PX}×${want.action}, ${want.closePast}) [nested hit areas, C1 #5047]${bad ? '  ✗' : ''}`);
      if (got.action !== want.action) failures.push(`${id}/${density}: the room ${id} leaves its nested action (${h.why}) is ${got.action}px tall, and NESTED_ACTION_HOSTS expects ${want.action}px — a gap, padding or floor moved. Re-measure and restate the codeOnly numbers, or restore the spacing.`);
      if (got.action < NESTED_MIN_PX) failures.push(`${id}/${density}: the nested action's hit area is ${got.action}px tall, below the ${NESTED_MIN_PX}px minimum (WCAG 2.5.8).`);
      if (got.closePast !== want.closePast) failures.push(`${id}/${density}: the close's hit area reaches ${got.closePast}px past ${id}'s end edge, and NESTED_ACTION_HOSTS expects ${want.closePast}px — the gap to its neighbor or the end padding moved.`);
      if (h.atEnd) {
        const box = px((button.tokens as Record<string, string>)['size.small.height']);
        const tall = nestedRoom({ ...h, room: { kind: 'gaps', above: h.atEnd.block, below: h.atEnd.block } }, tokens, px, box, 0, NESTED_TARGET_PX).action;
        const reach = px(tokens[h.atEnd.gap]) / 2;
        const off = tall !== h.atEnd.action || reach !== h.atEnd.reach[density];
        rows.push(`${id}/${density}, at the end of the row: action hit area ${tall}px tall, ${reach}px past its end edge (want ${h.atEnd.action}, ${h.atEnd.reach[density]}) [nested hit areas, #5047]${off ? '  ✗' : ''}`);
        if (off) failures.push(`${id}/${density}: at the end of the row the nested action's hit area is ${tall}px tall and reaches ${reach}px toward the close, and NESTED_ACTION_HOSTS expects ${h.atEnd.action}px and ${h.atEnd.reach[density]}px — the padding or the gap to the close moved.`);
      }
      if (h.clipped) {
        const width = h.clipped.width[density];
        const off = got.closeInside !== width;
        rows.push(`${id}/${density}, ${h.clipped.value}: close hit area ${got.closeInside}×${NESTED_TARGET_PX}, stopped at the end edge (want ${width}) [nested hit areas, #5047]${off ? '  ✗' : ''}`);
        if (off) failures.push(`${id}/${density}: on a ${h.clipped.value} ${id} the close's hit area is ${got.closeInside}px wide inside the end edge, and NESTED_ACTION_HOSTS expects ${width}px — the gap to its neighbor or the end padding moved.`);
      }
    }
    const codeOnly = codeOnlyText(def.anatomy?.codeOnly);
    const clipMiss = h.clipped ? ruleGap(codeOnly, h.clipped.rule) : [];
    if (clipMiss.length) failures.push(`${id}: the close's codeOnly entry does not state that its hit area stops at the end edge on a ${h.clipped!.value} ${id}, with its widths (missing: ${clipMiss.join(', ')}) — owner answer A (2026-12-21, #5047).`);
    const endMiss = h.atEnd ? ruleGap(codeOnly, h.atEnd.rule) : [];
    if (endMiss.length) failures.push(`${id}: the action's codeOnly entry does not state its hit area at the end of the row, beside the close (missing: ${endMiss.join(', ')}) — #5047.`);
    const insetMiss = h.insetRule ? ruleGap(codeOnly, h.insetRule) : [];
    if (insetMiss.length) failures.push(`${id}: the action's codeOnly entry does not state where a flush button's hit area takes its width from (missing: ${insetMiss.join(', ')}) — Q-BN5 A (#5047).`);
    const actionMiss = ruleGap(codeOnly, NESTED_ACTION_RULE);
    if (actionMiss.length) failures.push(`${id}: no codeOnly entry states the nested action's code-side hit area (missing: ${actionMiss.join(', ')}) — owner decision C1 (#5047): at least 44×44 where the host leaves room, stopping at the midpoint of the gap to a neighbor, never less than 24.`);
    const closeMiss = ruleGap(codeOnly, NESTED_CLOSE_RULE);
    if (closeMiss.length) failures.push(`${id}: no codeOnly entry states that the close's hit area stops at the midpoint and leans outward (missing: ${closeMiss.join(', ')}) — owner decision C1 (#5047).`);
  }
  if (measured !== Object.keys(NESTED_ACTION_HOSTS).length * 3 && !failures.length) failures.push(`NESTED_ACTION_HOSTS measured ${measured} host × density cells — a host measured nowhere asserts nothing.`);
}

// ── EXCEPTION 1: small size — asserted ACTUALLY below the floor on comfortable (self-justified) ──
for (const id of SMALL_SIZE) {
  const def = componentDefs.find((d) => d.id === id)!;
  const key = INTERACTIVE[id]!.key('small');
  const path = (def.tokens as Record<string, string>)[key];
  const px = path ? resolvePx(comfortable.tree, comfortable.root, path) : undefined;
  if (px === undefined) { failures.push(`${id}/small: cannot measure ${key} on the comfortable build — the small-size exception is unverifiable.`); continue; }
  const bad = violation(px, 'exception');
  rows.push(`${id}/small → ${path} = ${px}px (comfortable) [PERMANENT exception: small size]${bad ? '  ✗' : ''}`);
  if (bad) failures.push(`${id}/small (small size) ${bad} — the small-size exception exists because it is BELOW the floor; if it now meets it, drop the exception.`);
}

// ── EXCEPTION 2: compact density — exempt from the floor, and self-justified as genuinely below it ──
// The default control on compact (size.md at 36) must be below the floor, or the compact exception is
// exempting something that already meets it. `button` is the representative control here; the fields are
// held to its height, and to their tap area in code, by FIELD_TAP_AREA below.
const compactMdPath = (componentDefs.find((d) => d.id === 'button')!.tokens as Record<string, string>)['size.medium.height'];
const compactMdPx = resolvePx(compactBuild.tree, compactBuild.root, compactMdPath);
if (compactMdPx === undefined) {
  failures.push(`cannot measure the default button height on the compact build — the compact exception is unverifiable.`);
} else {
  const bad = violation(compactMdPx, 'exception');
  rows.push(`compact density → ${compactMdPath} = ${compactMdPx}px [PERMANENT exception: compact density, exempt from the floor]${bad ? '  ✗' : ''}`);
  if (bad) failures.push(`compact density: the default button measures ${compactMdPx}px >= ${FLOOR_PX} — compact no longer runs below the floor, so the compact-density exception is stale and should be reconsidered.`);
}

// ── THE FIELDS' TAP AREA (#5976, owner Q-BL3.2 A, 2026-12-23): at compact a medium field is drawn as tall as the medium Button,
// under the floor, and keeps the 44px as a tap area in code. No emitted token can carry that, so two things are held here for
// every field: it DRAWS the button's height at every size and density (measured through both defs' own tokens), and it STATES
// the tap area, in `codeOnly` and in the shipped `docs.implementation`, by phrases that are literals here (docs/34). The list
// is compared with every measured def that has a status, a size and a message, so a new field can't arrive without the rule.
const FIELD_TAP_AREA = ['text-field', 'password-field', 'search-field', 'card-number-field', 'number-input', 'select'];
const FIELD_TAP_RULE = [/at least 44px tall at every density/, /`size\.md\.min-height`/, /transparent and centered on the box/, /4px past the box's top and bottom/];
const FIELD_TAP_DOC = [/tap area at least 44px tall at every density/, /`size\.md\.min-height`/, /transparent and centered on the box/];
for (const id of FIELD_TAP_AREA) {
  const def = componentDefs.find((d) => d.id === id);
  if (!def || !INTERACTIVE[id]) { failures.push(`FIELD_TAP_AREA names '${id}', which is not a measured def — a stale entry.`); continue; }
  for (const { density, tree, root } of [compactBuild, ...floorBuilds]) for (const size of ['small', 'medium', 'large']) {
    const own = resolvePx(tree, root, (def.tokens as Record<string, string>)[INTERACTIVE[id]!.key(size)]!), want = resolvePx(tree, root, (componentDefs.find((d) => d.id === 'button')!.tokens as Record<string, string>)[`size.${size}.height`]!);
    if (own === undefined || own !== want) failures.push(`${id}/${size} (field height) is ${own}px at ${density}, and the ${size} Button beside it is ${want}px — a field is drawn as tall as the button of its size (#4017, #5976).`);
  }
  const drawn = resolvePx(compactBuild.tree, compactBuild.root, (def.tokens as Record<string, string>)[INTERACTIVE[id]!.key('medium')]!);
  if (drawn === undefined || drawn >= FLOOR_PX) failures.push(`${id}/medium (field tap area) is drawn ${drawn}px at compact, which clears ${FLOOR_PX} — its code-side tap area is stale; drop it from FIELD_TAP_AREA.`);
  for (const [where, entries, rule] of [['codeOnly', codeOnlyText(def.anatomy!.codeOnly), FIELD_TAP_RULE], ['docs.implementation', def.docs?.implementation ?? [], FIELD_TAP_DOC]] as const) {
    const gap = ruleGap(entries, rule);
    if (gap.length) failures.push(`${id} (field tap area): a medium field is drawn ${drawn}px at compact and \`${where}\` does not state its 44px tap area in one entry (missing: ${gap.join(' · ')}).`);
  }
  rows.push(`${id.padEnd(18)} medium → drawn ${drawn}px at compact, a ${FLOOR_PX}px tap area in code`);
}
{
  const fields = componentDefs.filter((d) => INTERACTIVE[d.id] && d.variants?.status && d.variants?.size && d.anatomy?.parts.message).map((d) => d.id);
  for (const id of fields.filter((x) => !FIELD_TAP_AREA.includes(x))) failures.push(`${id} (field tap area) is a measured field and FIELD_TAP_AREA does not list it.`);
}

// ── THE UNDERLINE TAG (#2947): the box the brand-level `tagStyle: underline` builds, against the 24px minimum ──
// Every arm above reads a def as authored, which for Tag is the pill. `applyTagStyle(def, 'underline')` builds a tag
// that hugs its content (owner Q585 A, #2945): 20 / 24 / 29px tall, its × slot only as wide as its glyph and no longer
// `innerTarget`, the 24px target moved to code as Link's is. So this arm materializes the underline tag at each
// density, walks each member's plan to the height it draws (and the × slot's width and height), and holds each size
// to WCAG 2.5.8's 24px either AS DRAWN or through a named code-side entry, both ways: a size under 24px that
// UNDERLINE_CODE_SIDE does not name fails, and a named size that now clears 24px is a stale entry. A named size's
// `codeOnly` must state it in one entry, by the phrases below. EXPECTED is literals here: the 24px floor and the
// sizes the owner's decision puts in code (Q585 A, `tag.ts` codeOnly "The hit-target expansion, Underline"), never
// read off the def or the materializer (docs/34 shape 1). ACTUAL is the plan walk below, a second derivation of the
// hug height from the bound tokens: it shares nothing with `applyTagStyle` but the plan it reads.
const MIN_TARGET_PX = 24;
const UNDERLINE_SIZES = ['small', 'medium', 'large'];
/** The sizes whose underline box is below 24px by decision, each with the code-side phrases its `codeOnly` states. */
const UNDERLINE_CODE_SIDE: Record<'tag' | 'slot', { sizes: string[]; rule: RegExp[] }> = {
  // The tag body: a small tag (20px) only. Medium (24) and large (29) reach 24px as drawn.
  tag: { sizes: ['small'], rule: [/hit-target expansion, Underline/, /a small tag, 20px/, /reaches 24px/] },
  // The × slot, as wide as its glyph: 16, 18 and 20px at small, medium and large, all below 24px.
  // Large joined with #4017: the × is 20px there, where it was 24.
  slot: { sizes: ['small', 'medium', 'large'], rule: [/hit-target expansion, Underline/, /× slot is only as wide as its glyph/, /reaches 24px on both axes/] },
};
type PlanBox = { name: string; type?: string; layoutMode?: string; textStyle?: string; strokeInLayout?: boolean; paddingPx?: Record<string, number>; bound?: Record<string, string>; children?: PlanBox[] };
/** The height a plan node draws, in px: a bound height, else the hug of its children on its own layout axis plus its
 *  block padding and floor. A TEXT node is its text style's line box. Pure over a px lookup, so the self-check can drive it. */
const drawnHeight = (n: PlanBox, px: (name: string) => number): number => {
  const b = n.bound ?? {};
  if (b.height) return px(b.height);
  if (n.type === 'TEXT') { const [group, rung] = (n.textStyle ?? '').split('/'); return group && rung ? px(`type/${group}/${rung}/line-box`) : NaN; }
  const kids = (n.children ?? []).map((c) => drawnHeight(c, px));
  const along = n.layoutMode === 'VERTICAL'
    ? kids.reduce((a, h) => a + h, 0) + (n.paddingPx?.itemSpacing ?? (b.itemSpacing ? px(b.itemSpacing) : 0)) * Math.max(kids.length - 1, 0)
    : Math.max(0, ...kids);
  // As Figma lays it out (#5906): a literal padding stands for the bound one, and a border in layout adds its weight.
  const side = (p: 'paddingTop' | 'paddingBottom') => n.paddingPx?.[p] ?? (b[p] ? px(b[p]!) : 0);
  const edge = (w: 'strokeTopWeight' | 'strokeBottomWeight') => { const v = b[w] ?? b.strokeWeight; return n.strokeInLayout && v ? px(v) : 0; };
  const pad = side('paddingTop') + side('paddingBottom') + edge('strokeTopWeight') + edge('strokeBottomWeight');
  return Math.max(along + pad, b.minHeight ? px(b.minHeight) : 0);
};
{
  const SELF: Array<{ why: string; node: PlanBox; want: number }> = [
    { why: 'a bound height wins', node: { name: 'a', bound: { height: 'h/20' }, children: [{ name: 'b', bound: { height: 'h/40' } }] }, want: 20 },
    { why: 'a horizontal row hugs its tallest child plus its block padding', node: { name: 'a', layoutMode: 'HORIZONTAL', bound: { paddingBottom: 'h/4' }, children: [{ name: 'b', bound: { height: 'h/16' } }, { name: 't', type: 'TEXT', textStyle: 'label/sm/x' }] }, want: 22 },
    { why: 'a floor above the content wins', node: { name: 'a', layoutMode: 'HORIZONTAL', bound: { minHeight: 'h/30' }, children: [{ name: 'b', bound: { height: 'h/16' } }] }, want: 30 },
    { why: 'a border in layout adds its weight, and a literal padding stands', node: { name: 'a', layoutMode: 'HORIZONTAL', strokeInLayout: true, paddingPx: { paddingTop: 3 }, bound: { strokeBottomWeight: 'h/1' }, children: [{ name: 'b', bound: { height: 'h/16' } }] }, want: 20 },
    { why: 'a stroke out of layout adds nothing', node: { name: 'a', layoutMode: 'HORIZONTAL', bound: { strokeBottomWeight: 'h/2' }, children: [{ name: 'b', bound: { height: 'h/16' } }] }, want: 16 },
  ];
  const fake = (name: string): number => (name === 'type/label/sm/line-box' ? 18 : Number(name.split('/').pop()));
  for (const c of SELF) if (drawnHeight(c.node, fake) !== c.want) failures.push(`drawnHeight self-check, ${c.why}: got ${drawnHeight(c.node, fake)}, want ${c.want}.`);
  for (const [what, cs] of Object.entries(UNDERLINE_CODE_SIDE)) {
    if (ruleGap([], cs.rule).length === 0) failures.push(`UNDERLINE_CODE_SIDE.${what}: an empty codeOnly states the rule — the phrase check cannot fail.`);
  }
}
{
  const tag = componentDefs.find((d) => d.id === 'tag');
  const sizes = tag?.variants?.size as string[] | undefined;
  if (!tag || !sizes) failures.push(`the underline Tag arm (#2947) found no tag def with a size axis — it measures nothing.`);
  else {
    if ([...sizes].sort().join() !== [...UNDERLINE_SIZES].sort().join()) failures.push(`tag: its size axis is [${sizes.join(', ')}], and the underline arm (#2947) holds [${UNDERLINE_SIZES.join(', ')}] — a size arrived or left unscoped.`);
    const under = applyTagStyle(tag, 'underline');
    if (under === tag) failures.push(`tag: applyTagStyle(tag, 'underline') returns the pill unchanged, so the underline arm (#2947) measures the pill.`);
    const members = [['select', 'unselected'], ['select', 'selected'], ['dismissible', 'unselected']];
    const minAt: Record<'tag' | 'slot', Record<string, { px: number; at: string }>> = { tag: {}, slot: {} };
    for (const b of [...floorBuilds, compactBuild]) {
      const px = (name: string): number => resolvePx(b.tree, b.root, name.replace(/\//g, '.')) ?? NaN;
      const def = applySpacingDensity(under, b.density);
      for (const size of UNDERLINE_SIZES) for (const [type, selection] of members) {
        const plan = figmaAnatomyPlan(def, size, { type, selection, state: 'rest' } as never);
        const at = `${b.density} ${type} ${selection}`;
        const root = plan.root as unknown as PlanBox;
        const keep = (what: 'tag' | 'slot', v: number) => { if (!(minAt[what][size]?.px <= v)) minAt[what][size] = { px: v, at }; };
        keep('tag', drawnHeight(root, px));
        const slot = type === 'dismissible' ? (root.children ?? []).find((c) => c.name === 'dismiss') : undefined;
        if (type === 'dismissible' && !slot) failures.push(`tag/underline/${size} @ ${at}: no 'dismiss' slot in the plan — the × slot cannot be measured.`);
        if (slot) keep('slot', Math.min(slot.bound?.width ? px(slot.bound.width) : NaN, drawnHeight(slot, px)));
      }
    }
    const codeOnly = codeOnlyText(tag.anatomy?.codeOnly);
    for (const what of ['tag', 'slot'] as const) {
      const cs = UNDERLINE_CODE_SIDE[what];
      for (const size of UNDERLINE_SIZES) {
        const m = minAt[what][size];
        const label = `tag/underline/${size} ${what === 'tag' ? 'box' : '× slot'}`;
        if (!m || !Number.isFinite(m.px)) { failures.push(`${label}: does not resolve to px — a bound token moved, so the underline arm (#2947) measures nothing.`); continue; }
        const named = cs.sizes.includes(size);
        rows.push(`${label} = ${m.px}px (min over every density, at ${m.at}) [${named ? `below ${MIN_TARGET_PX}px; code-side hit area, Q585 A` : `≥ ${MIN_TARGET_PX}px as drawn`}]`);
        if (!named && m.px < MIN_TARGET_PX) failures.push(`${label} is ${m.px}px at ${m.at}, below the ${MIN_TARGET_PX}px minimum (WCAG 2.5.8), and UNDERLINE_CODE_SIDE.${what} does not name ${size} — a sub-24px underline box with no code-side target is a target nobody owns. Name it and state it in codeOnly, or grow the box.`);
        if (named && m.px >= MIN_TARGET_PX) failures.push(`${label} is ${m.px}px at ${m.at}, which clears ${MIN_TARGET_PX}px as drawn, and UNDERLINE_CODE_SIDE.${what} still names ${size} — a stale code-side entry. Drop it.`);
      }
      const gap = ruleGap(codeOnly, cs.rule);
      if (cs.sizes.length && gap.length) failures.push(`tag: no codeOnly entry states the underline ${what === 'tag' ? 'box' : '× slot'}'s code-side 24px hit area at ${cs.sizes.join(' and ')} (missing: ${gap.join(', ')}) — under Tag style Underline that is the only 24px target it has (owner Q585 A, #2947).`);
    }
  }
}

// ── THE STANDALONE LINK (#3179, owner decision D-A5 A): each size's line box against the 24px minimum ──────────
// Link is in EXCLUDED for the 44px floor: its box is one text line by decision (Q289.4 A), not a control height. That
// left its WCAG 2.5.8 target unmeasured, and an x-small link (12px text, an 18px line) sits well under 24px. So this arm
// walks each size's standalone member at every density to the height its plan draws, and holds each size to 24px
// either AS DRAWN or through a size LINK_CODE_SIDE names, both ways: a size under 24px that it does not name fails, and
// a named size that now clears 24px is stale. A named size's `codeOnly` must state the code-side hit area in one entry,
// by the phrases below. EXPECTED is literals here: the 24px minimum, the four sizes, and the sizes whose line the owner's
// decisions put below it (x-small at 18px, small at 21px), never read off `link.ts` (docs/34 shape 1). ACTUAL is
// `drawnHeight` over the real plan, from the emitted line boxes. An inline link in a sentence is exempt (2.5.8's inline
// exception), so the arm measures the standalone style, where the target is owed.
const LINK_SIZES = ['medium', 'x-small', 'small', 'large'];
const LINK_CODE_SIDE = { sizes: ['x-small', 'small'], rule: [/^The hit-target expansion/, /\bx-small, 18px/, /\bsmall, 21px/, /reaches 24px on both axes/, /standalone link meets the 24px target/] };
{
  if (ruleGap([], LINK_CODE_SIDE.rule).length === 0) failures.push(`LINK_CODE_SIDE: an empty codeOnly states the rule — the phrase check cannot fail.`);
  const link = componentDefs.find((d) => d.id === 'link');
  const sizes = link?.variants?.size as string[] | undefined;
  if (!link || !sizes) failures.push(`the standalone Link arm (#3179) found no link def with a size axis — it measures nothing.`);
  else {
    if (sizes.join() !== LINK_SIZES.join()) failures.push(`link: its size axis is [${sizes.join(', ')}], and the standalone Link arm (#3179) holds [${LINK_SIZES.join(', ')}] — a size arrived, left or moved unscoped.`);
    const minAt: Record<string, { px: number; at: string }> = {};
    for (const b of [...floorBuilds, compactBuild]) {
      const px = (name: string): number => resolvePx(b.tree, b.root, name.replace(/\//g, '.')) ?? NaN;
      const def = applySpacingDensity(link, b.density);
      for (const size of LINK_SIZES) for (const weight of ['emphasis', 'default']) {
        const plan = figmaAnatomyPlan(def, size, { style: 'standalone', weight, surface: 'default', selection: 'unselected', state: 'rest' } as never);
        const h = drawnHeight(plan.root as unknown as PlanBox, px);
        if (!(minAt[size]?.px <= h)) minAt[size] = { px: h, at: `${b.density} ${weight}` };
      }
    }
    for (const size of LINK_SIZES) {
      const m = minAt[size];
      const label = `link/standalone/${size} line box`;
      if (!m || !Number.isFinite(m.px)) { failures.push(`${label}: does not resolve to px — a bound token moved, so the standalone Link arm (#3179) measures nothing.`); continue; }
      const named = LINK_CODE_SIDE.sizes.includes(size);
      rows.push(`${label} = ${m.px}px (min over every density, at ${m.at}) [${named ? `below ${MIN_TARGET_PX}px; code-side hit area, Q289.4 A` : `≥ ${MIN_TARGET_PX}px as drawn`}]`);
      if (!named && m.px < MIN_TARGET_PX) failures.push(`${label} is ${m.px}px at ${m.at}, below the ${MIN_TARGET_PX}px minimum (WCAG 2.5.8), and LINK_CODE_SIDE does not name ${size} — a standalone link below 24px with no code-side target is a target nobody owns. Name it and state it in codeOnly, or grow the line.`);
      if (named && m.px >= MIN_TARGET_PX) failures.push(`${label} is ${m.px}px at ${m.at}, which clears ${MIN_TARGET_PX}px as drawn, and LINK_CODE_SIDE still names ${size} — a stale code-side entry. Drop it.`);
    }
    const gap = ruleGap(codeOnlyText(link.anatomy?.codeOnly), LINK_CODE_SIDE.rule);
    if (gap.length) failures.push(`link: no codeOnly entry states the standalone link's code-side 24px hit area at ${LINK_CODE_SIDE.sizes.join(' and ')} (missing: ${gap.join(', ')}) — one text line tall, that is the only 24px target a standalone x-small or small link has (#3179, Q289.4 A).`);
  }
}

// ── NON-EMPTY FLOOR: the gate must be holding at least one control TO the floor (docs/34) ──────────
if (floorCount === 0 && !failures.length)
  failures.push(`no interactive control was measured against the floor — the gate asserts nothing.`);

// ── REPORT ────────────────────────────────────────────────────────────────────────────────────────
console.log(`Hit-target floor — floor ${FLOOR_PX}px (WCAG 2.5.5) at each control's DEFAULT size over the ${FLOOR_DENSITIES.join(' + ')} densities; ${floorCount} control(s) held to the floor, 2 permanent exceptions (small button or tag; compact density), ${Object.keys(CODE_SIDE_TARGETS).length} code-side target(s), ${Object.keys(EXCLUDED).length} def(s) excluded.`);
for (const r of rows) console.log(`    ${r}`);
if (failures.length) {
  console.error(`\n❌ ${failures.length} hit-target failure(s):`);
  for (const f of failures) console.error(`  · ${f}`);
  console.error(`\nInteractive controls adopt a ${FLOOR_PX}px hit-target floor (WCAG 2.2 SC 2.5.5) on comfortable and`);
  console.error(`spacious densities — the TOUCH area, not the visual size. Two permanent exceptions: small button, tag, field or Select,`);
  console.error(`and compact density (a deliberate dense mode). See docs/28 and docs/34.`);
  process.exit(1);
}
console.log(`  ✓ every interactive control meets the ${FLOOR_PX}px floor at its default size on comfortable and`);
console.log(`    spacious, both permanent exceptions are actually below the floor (so a lift fails by name), and`);
console.log(`    every def is represented (measured or excluded with a reason) — a new sub-44 control cannot arrive unseen.`);
