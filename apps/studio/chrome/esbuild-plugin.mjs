/**
 * `chromeCss()`: the esbuild plugin behind the virtual import `p3:chrome-css` (UI redesign S1.1,
 * `docs/superpowers/ui-redesign/implementation-plan.md` §3.1 and §3.2).
 *
 * At bundle time it resolves the default theme's light and dark trees (`tokens.mjs`), writes the
 * `--p3-*` blocks for the variables SHELL_VARS names (`spec.mjs`), embeds the two chrome faces as
 * `data:` URIs under chrome-only names, and appends `apps/studio/src/chrome.css`. The module's default
 * export is that text, and `src/entry.ts` hands it to `installStyles` with `styles.css`.
 *
 * IT FAILS THE BUILD, naming each failure, on the five checks from `build-v6.mjs` that concern the CSS
 * it produces, plus the inputs they need, plus one rule of the product's own, [hover]:
 *
 *   [raw]       `chrome.css` carries a raw hex, color function, length, duration or shadow (v6 check 4), but a
 *               sanctioned shadow (T5), a SANCTIONED_SHADOWS rule (`spec.mjs`, #3113) word for word and whole, from a
 *               rule start through its `}` (#4898), its value only chrome variables and its color the scrim
 *               (SHADOW_CANARIES: the recorded rule alone passes, and at the end of a longer selector list fails;
 *               SHADOW_SHAPE_CANARIES: the value shape still refuses a raw length or color, #4880);
 *               a named color, `currentColor`, a `var()` fallback, or a `url()` or `image-set()`
 *               source that is not a `data:` URI (`scanRawStrict`); or reads a variable that is not
 *               `--p3-*`.
 *   [hover]     a `:hover` selector in `chrome.css` lacks the Q28 limit HOVER_LIMIT on the element it hovers, and is
 *               not one HOVER_EXEMPT names word for word, with a reason (#2247); a HOVER_EXEMPT entry no selector is;
 *               a `:hover` the parser read in no rule's selector; or a HOVER_CANARIES case the scan no longer reads.
 *   [variables] `chrome.css` reads a `--p3-*` the map does not define, or the map defines one
 *               `chrome.css` never reads (v6 check 6). The map grows with the rules, never ahead. A
 *               runtime variable (RUNTIME_VARS, a literal list) is defined by the shell instead; it must be
 *               read too, and the map may not define it as well (#2176).
 *   [brand]     a chrome color resolves through the brand palette or a brand, link or focus role, in
 *               either theme (v6 check 7), except the four exceptions BRAND_ALLOW names, each on its path per
 *               theme: `--p3-focus-ring` on `color.border.focus` (#2144), `--p3-tool-accent` on
 *               `core.palette.accent.600` / `.300` (#4810), and the rail's selected tile (#5135 R1), `--p3-rail-sel-fill`
 *               on `core.palette.primary.100` / `.950` and `--p3-rail-sel-ink` on
 *               `color.icon.brand`; BRAND_ALLOW itself not exactly those four entries (BRAND_ALLOW_IS, #2156); or
 *               BRAND_CANARIES, which hold each entry to its one name and its paths.
 *   [scoped]    a SCOPED_ALLOW variable (#4846: `--p3-tool-accent`, #4810, `--p3-held-fill`, #4803, and
 *               `--p3-rail-sel-fill` and `--p3-rail-sel-ink`, #5135) is read by a
 *               declaration in `chrome.css` that is not one of its typed [selector, property] reads, word for word with
 *               its enclosing at-rules and nesting (so it cannot spread to a second rule unnoticed); a typed read does
 *               not read it exactly once; a read the walk cannot place in a declaration; its map row reads other paths
 *               than the light and dark ones typed there; another mapped color variable resolves to either typed
 *               palette step in its theme (the step its typed path resolves to), by the same path or through an alias,
 *               but a variable the entry names as sharing it; or a
 *               SCOPED_CANARIES or SCOPED_PATH_CANARIES case the check no longer reads.
 *   [scan]      a SCAN_COLORS value (`tokens.mjs`, Q5484.8 A) is under 3:1 on the card it sits on, in either theme.
 *   [offline]   the output would make a network request: a remote `url()`, an `@import`, or an
 *               `@font-face` that is not a `data:` URI (v6 check 10).
 *   [pairs]     a PAIRS entry (`spec.mjs`) whose two variables are both mapped measures under its
 *               literal floor in either theme (v6 check 8); a mapped color variable takes part in
 *               no such pair and is not listed in DECORATIVE or INACTIVE; a PAIRS, DECORATIVE or INACTIVE
 *               entry names a variable no row defines (#1927); or an INACTIVE variable reads a token that is
 *               not a `color.disabled.*` role (INACTIVE_ROLE, typed here) in either theme (F1 A).
 *   [fonts]     a chrome face's woff2 file is missing, or holds weights under CHROME_MIN_WEIGHT; or `chrome.css`,
 *               `styles.css` or a `--p3-fw-*` variable asks for one (#5787).
 *   [license]   a chrome face's OFL file is missing, has no copyright line, or no longer carries the
 *               face's LICENSE_COPYRIGHT literal; or the output lacks, for a face in CHROME_FONTS, a
 *               comment line carrying that literal and the OFL URL (#1927).
 *               Likewise the icon set (#3083): its MIT license file is missing, or the output's Icons
 *               comment lacks ICON_COPYRIGHT or the permission notice.
 *   [glyphs]    the chrome can be handed a code point the embedded UI face does not carry: in an engine
 *               decision note, a host verdict or the shell's own copy (`glyphs.mjs`, #1924).
 *   [map]       SHELL_VARS names a variable no mockup row maps.
 *   [minify]    esbuild warns while minifying the generated sheet (`minify-css.mjs`, #4869). The sheet ships minified,
 *               whitespace only, its comments kept; [offline] and [license] read that shipped text.
 *
 * WHY THE CHECKS ARE INDEPENDENT OF WHAT THEY CHECK (docs/34). The subject is the hand-written
 * `chrome.css` and the generated text. The oracles are the scan patterns in `tokens.mjs` (RAW, BRAND_RE),
 * the alias chain the engine's own tree resolves to, and the literal map in `spec.mjs`; none is
 * derived from `chrome.css`. The unused check reads the map and asks the stylesheet, and the undefined
 * check reads the stylesheet and asks the map, so neither side can widen the other.
 *
 * A BUNDLER THAT DROPS THIS PLUGIN FAILS LOUDLY: nothing else resolves `p3:chrome-css`, so esbuild stops
 * with `Could not resolve "p3:chrome-css"`. No fallback is provided on purpose.
 *
 * Node only; it never reaches a bundle. Only the CSS it returns ships.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import {
  ROOT, FONTS_DIR, CHROME_FONTS, CHROME_MIN_WEIGHT, C, P, loadModes, resolve, fontFaceCss, fontVarsCss, themeBlock, brandLeaks, BRAND_ALLOW,
  scanRawStrict, ratio, fmtRatio, SCAN_COLORS, scanBlock,
} from './tokens.mjs';
import { chromeTexts, glyphGaps, glyphWatchFiles, woff2MinWeight } from './glyphs.mjs';
import { minifyCss, minifyCssKeepingComments } from './minify-css.mjs';
import { VARS_FOR, PRODUCT_FOR, ALIAS, SHELL_VARS, PAIRS as MOCKUP_PAIRS, PRODUCT_PAIRS, DECORATIVE, INACTIVE, SANCTIONED_SHADOWS } from './spec.mjs';

const PAIRS = [...MOCKUP_PAIRS, ...PRODUCT_PAIRS];

/** RUNTIME VARIABLES (#2176): the `--p3-*` names `chrome.css` may read that no token defines, because the shell sets
 *  them on an element while it runs, from what the person did, never from a design value. Typed here, one by one, each
 *  with where it is set. They are custom properties, so `test:chrome`'s inline-value check lets them through, as it
 *  does every custom property; the [variables] check still fails one `chrome.css` never reads, and one the map
 *  defines too.
 *   `dock-h` (#5484): the height of what docks under a small window, set by `shell/message-cards.ts`, for the room and the
 *   scroll stop under it where the frame scrolls as one. */
export const RUNTIME_VARS = ['dock-h'];

/** The only roles an INACTIVE variable may read (F1 A): the engine's cross-cutting disabled family. Typed here, not
 *  read from `spec.mjs`, so the list that grants the exemption cannot also set what qualifies for it. */
export const INACTIVE_ROLE = /^color\.disabled\.[a-z-]+$/;

// Each chrome face's license file, beside the woff2 in `fonts/`. The copyright line the bundle's
// notice carries is read from this file, never typed here, so the notice cannot drift from the
// license that came with the font. The URL is the OFL 1.1's own home. The owner decided on
// 2026-10-01 that the bundle carries a notice (copyright line and license URL), not the full text.
export const FONT_LICENSES = { Inter: 'OFL-Inter.txt', 'JetBrains Mono': 'OFL-JetBrains-Mono.txt' };
export const OFL_URL = 'https://openfontlicense.org';
const COPYRIGHT_RE = /Copyright \d{4}[^()\n]*\([^)\n]*\)/;
// THE CHECKER'S OWN EXPECTATION (#1927): each face's copyright line, typed here. The notice WRITER reads its
// line out of the OFL file with COPYRIGHT_RE; the [license] CHECKER must not, or the two share one
// definition and a loosened pattern weakens both at once (a notice reading only "Inter: Copyright." would
// pass). The OFL file is held to these literals too, so a swapped font fails here and asks for an update.
export const LICENSE_COPYRIGHT = {
  Inter: 'Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)',
  'JetBrains Mono': 'Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)',
};

// The chrome's icon set (#3083, Q813 A): Tabler Icons, MIT, vendored as path data in `src/shell/icons/tabler.ts` with
// its license beside it. The MIT terms ask for the copyright and permission notice in every copy, so the bundled CSS
// carries the license text whole, read from that file (never typed here), with the version `tabler.ts` records.
export const ICONS_DIR = join(ROOT, 'apps', 'studio', 'src', 'shell', 'icons');
export const ICON_LICENSE = 'LICENSE-Tabler.txt';
// THE CHECKER'S OWN EXPECTATION, as LICENSE_COPYRIGHT is for the faces: the license's copyright line and the opening
// of its permission notice, typed here, so a notice that lost either fails [license] by name.
export const ICON_COPYRIGHT = 'Copyright (c) 2020-2026 Paweł Kuna';
const ICON_PERMISSION = 'Permission is hereby granted, free of charge, to any person obtaining a copy';

/**
 * THE STRICT SCAN'S OWN CANARIES (#1927), run on every build before `chrome.css` is scanned. `chrome.css`
 * alone cannot show the scan still bites: on `main` it carries no nested declaration and no `hwb()`, so a
 * scan that lost either reach would pass it unchanged. Each canary is a literal: `flag` is the text a
 * finding must contain, or null for CSS the scan must pass. A canary that stops flagging, or a must-pass
 * one that starts failing, fails [raw] by name.
 */
/**
 * T5'S SANCTIONED SHADOWS (#3113): the strict scan runs over `chrome.css` with each SANCTIONED_SHADOWS rule taken out, word
 * for word, where it stands as a whole rule (#4898). Each recorded value must be the shape the owner sanctioned, typed here, not read from the rule: offsets and
 * blur from chrome variables (`0`, `var(--p3-*)`, `calc(-1 * var(--p3-*))`), and the scrim as its color. Returns the text
 * to scan and what is wrong with a recorded rule, if anything.
 */
// #4880: each length is one of the three forms named above (the tip's shadow casts down, so its y offset is a bare
// variable), and the blur is never negated.
const SHADOW_LEN = String.raw`(?:0|var\(--p3-[a-z0-9-]+\)|calc\(-1 \* var\(--p3-[a-z0-9-]+\)\))`;
const SHADOW_VALUE = new RegExp(String.raw`^${SHADOW_LEN} ${SHADOW_LEN} (?:0|var\(--p3-[a-z0-9-]+\)) ${SHADOW_LEN} var\(--p3-scrim\)$`);
export const withoutSanctionedShadows = (css, list = SANCTIONED_SHADOWS) => {
  let text = css.replace(/\/\*[\s\S]*?\*\//g, (c) => ' '.repeat(c.length));
  const problems = [];
  for (const { rule } of list) {
    const value = /\{\s*box-shadow:\s*([^;]+);\s*\}$/.exec(rule)?.[1] ?? null;
    if (!value || !SHADOW_VALUE.test(value)) problems.push(`a SANCTIONED_SHADOWS value is not chrome spacing variables and the scrim: ${JSON.stringify(value)}`);
    // #4898: the rule is taken out only where it is a whole rule, from a rule start (the start of the text, or a `}`, then
    // whitespace; a comment is blanked to whitespace above) through its own closing `}`. A selector list that ends in a
    // recorded rule's text (`.p3-bar, <rule>`) keeps its box-shadow in the scanned text, so [raw] refuses it.
    else text = text.replace(new RegExp(String.raw`(?<=^|\})(\s*)` + rule.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '$1');
  }
  return { text, problems };
};
/** The sanctioned shadows' own canaries: [what, css, must be flagged]. The recorded rule alone passes [raw], and so does
 *  the rule after whitespace, a comment or another rule's `}`; the rule's text at the end of a longer selector list, inside
 *  another rule, or with a declaration added is refused (#4898). Every recorded rule is held to each case. */
export const SHADOW_CANARIES = SANCTIONED_SHADOWS.flatMap(({ rule }, i) => {
  const n = `sanctioned shadow ${i + 1}`;
  const close = rule.lastIndexOf('}');
  const open = rule.indexOf('{') + 1;
  return [
    [`${n} alone`, rule, false],
    [`${n} after whitespace`, `\n\t  ${rule}`, false],
    [`${n} after a comment`, `/* recorded */ ${rule}`, false],
    [`${n} after another rule`, `.a { gap: var(--p3-x); }\n${rule}`, false],
    [`${n} directly after another rule`, `.a { gap: var(--p3-x); }${rule}`, false],
    [`${n} at the end of a selector list`, `.p3-bar, ${rule}`, true],
    [`${n} at the end of a selector list across lines`, `.p3-bar,\n${rule}`, true],
    [`${n} at the end of a selector list, after a comment`, `.p3-bar, /* recorded */ ${rule}`, true],
    [`${n} at the end of a selector list, after another rule`, `.a { gap: var(--p3-x); }\n.p3-bar, ${rule}`, true],
    [`${n} nested in another rule`, `.a { ${rule} }`, true],
    [`${n} with a declaration before its shadow`, `${rule.slice(0, open)} gap: var(--p3-x);${rule.slice(open)}`, true],
    [`${n} with a declaration after its shadow`, `${rule.slice(0, close)}gap: var(--p3-x); }`, true],
  ];
});
/** The recorded-value shape's own canaries (#4880, when it took a downward offset): [what, value, must be refused]. A
 *  shape that let a raw length, a raw color, a second layer or a negated blur through fails [raw] by name. */
export const SHADOW_SHAPE_CANARIES = [
  ['a raw length', '0 6px var(--p3-space-250) 0 var(--p3-scrim)', true],
  ['a raw color', '0 var(--p3-space-075) var(--p3-space-250) 0 rgba(0, 0, 0, .28)', true],
  ['a chrome color that is not the scrim', '0 var(--p3-space-075) var(--p3-space-250) 0 var(--p3-text)', true],
  ['a second layer', '0 var(--p3-space-075) var(--p3-space-250) 0 var(--p3-scrim), 0 0 0 var(--p3-space-025) var(--p3-scrim)', true],
  ['a negated blur', '0 var(--p3-space-075) calc(-1 * var(--p3-space-250)) 0 var(--p3-scrim)', true],
  ['an inset shadow', 'inset 0 var(--p3-space-075) var(--p3-space-250) 0 var(--p3-scrim)', true],
  ['a downward offset in variables and the scrim passes', '0 var(--p3-space-075) var(--p3-space-250) 0 var(--p3-scrim)', false],
];

export const RAW_CANARIES = [
  ['a named color in a nested rule', '.a { gap: var(--p3-x); & .b { color: red } }', 'named color "red"'],
  ['a named color beside a nested rule', '.a { color: red; & .b { gap: var(--p3-x) } }', 'named color "red"'],
  ['an hwb() color', '.a { color: hwb(0 0% 0%) }', 'raw color function "hwb("'],
  ['identifier-valued properties that spell a color, nested', '.a { grid-area: tan; animation-name: gold; & .b { grid-area: tan; animation: gold var(--p3-d) } }', null],
];

/**
 * THE BRAND EXCEPTIONS' OWN CANARIES (#2144, #4810, #5135), run on every build before the map is scanned. The real map
 * has exactly four variables on a brand path, the allowed ones, so it cannot show the exceptions are still narrow: an
 * allowlist widened to a pattern, to every variable reading `border.focus` or the accent palette, or to one path for
 * both themes, would pass it unchanged. Each canary is a literal row, [what, row, must fail]; a row's path is one
 * string for both themes or `{ light, dark }`, and each theme is measured with its own. A row that should fail and
 * passes, or an allowed row failing, fails [brand] by name.
 */
/**
 * WHAT BRAND_ALLOW HOLDS, typed here (#2156). The canaries test how `brandLeaks` reads the allowlist, not what the
 * allowlist holds: a third entry (`['edge-bar', …]`, with `edge-bar` pointed there) passes every canary, since none
 * of them names it. So the build compares BRAND_ALLOW with this literal, and any widening fails [brand] by name until
 * this literal changes with it, in the same diff, where review sees it.
 */
export const BRAND_ALLOW_IS = [
  ['focus-ring', { light: 'color.border.focus', dark: 'color.border.focus' }],
  ['tool-accent', { light: 'core.palette.accent.600', dark: 'core.palette.accent.300' }],
  ['rail-sel-fill', { light: 'core.palette.primary.100', dark: 'core.palette.primary.950' }],
  ['rail-sel-ink', { light: 'color.icon.brand', dark: 'color.icon.brand' }],
];
const ACCENT = { light: 'core.palette.accent.600', dark: 'core.palette.accent.300' };
const RAIL_FILL = { light: 'core.palette.primary.100', dark: 'core.palette.primary.950' };
export const BRAND_CANARIES = [
  ['the focus ring on Prism3\'s focus color (an exception)', ['focus-ring', 'color.border.focus', C], false],
  ['a sibling name on the focus color', ['focus-ring-hover', 'color.border.focus', C], true],
  ['a non-focus variable on the focus color', ['ctl-edge', 'color.border.focus', C], true],
  ['the focus ring pointed at the primary palette', ['focus-ring', 'core.palette.primary.600', C], true],
  // #4810: the tool accent, on its two steps and nowhere else.
  ['the tool accent on Prism3\'s accent, 600 in light and 300 in dark (an exception)', ['tool-accent', ACCENT, C], false],
  ['the tool accent with its two steps swapped', ['tool-accent', { light: ACCENT.dark, dark: ACCENT.light }, C], true],
  ['the tool accent on its light step in both themes', ['tool-accent', ACCENT.light, C], true],
  ['the tool accent pointed at the primary palette', ['tool-accent', { light: 'core.palette.primary.600', dark: 'core.palette.primary.300' }, C], true],
  ['the tool accent on the focus color', ['tool-accent', 'color.border.focus', C], true],
  ['a sibling name on the tool accent\'s steps (a second color)', ['tool-accent-hover', ACCENT, C], true],
  ['a non-accent variable on the tool accent\'s steps', ['ctl-edge', ACCENT, C], true],
  ['the focus ring on the tool accent\'s steps', ['focus-ring', ACCENT, C], true],
  // #5135 R1: the rail's selected tint and icon, each on its paths and nowhere else.
  ['the rail tint on primary 100 in light and primary 950 in dark (an exception)', ['rail-sel-fill', RAIL_FILL, C], false],
  ['the rail tint on the role in dark too (primary 900, the step the owner found heavy)', ['rail-sel-fill', 'color.foreground.brand-subtle', C], true],
  ['the rail tint with its two paths swapped', ['rail-sel-fill', { light: RAIL_FILL.dark, dark: RAIL_FILL.light }, C], true],
  ['a non-rail variable on the rail tint\'s paths', ['fill-1', RAIL_FILL, C], true],
  ['the rail icon on the brand icon role (an exception)', ['rail-sel-ink', 'color.icon.brand', C], false],
  ['the rail icon on the brand text role', ['rail-sel-ink', 'color.text.brand', C], true],
  ['a sibling name on the brand icon role (a hover blue)', ['rail-sel-ink-hover', 'color.icon.brand', C], true],
  ['a non-rail variable on the brand icon role', ['icon', 'color.icon.brand', C], true],
  ['the rail icon on the tool accent\'s steps', ['rail-sel-ink', ACCENT, C], true],
];
/** One canary row's findings, each theme measured with its own path. */
const canaryLeaks = (modes, [name, path, kind]) => ['light', 'dark'].flatMap((mode) =>
  brandLeaks({ [mode]: modes[mode] }, [[name, typeof path === 'string' ? path : path[mode], kind]]));

/**
 * SCOPED VARIABLES (#4846, which folds #4810's TOOL_ACCENT_READS and #4803's SCOPED_ALLOW into one check): a chrome
 * value made for one place, typed here with the path it must read in each theme and the declarations that may read it,
 * each as [selector, property], the selector word for word with its enclosing preludes joined by " » " (so a rule
 * inside `@media`, `@supports` or a nesting block is a different place from the same rule at the top level). Typed
 * here, never read from `chrome.css` or `spec.mjs`, so neither can widen what it is held to. [scoped] fails:
 *   · a declaration in `chrome.css` that reads the variable and is not one of its typed reads (a second rule, a
 *     second property, another custom property carrying it, the same rule inside an at-rule);
 *   · a typed read that does not read it exactly once;
 *   · a read the walk cannot place in a declaration of a rule (at the top level, or inside a selector);
 *   · the variable's map row (`spec.mjs`) on another path than the typed one in either theme, or missing;
 *   · another mapped color variable whose path resolves, in that theme's tree, to either typed palette step: a copy
 *     spelled with the same `core.palette` path, or one through a semantic alias that lands on that step (a row on
 *     `color.foreground.tertiary` resolves to `neutral.150` / `.750`, the held fill's two steps), so the value cannot be
 *     copied under a second name through the token tree (#4830's review nit; the alias case is #4857's review);
 *   · a SCOPED_CANARIES or SCOPED_PATH_CANARIES case the check no longer reads.
 * Widening an entry changes this literal in the same diff, where review sees it, and needs the owner's decision.
 * NOT COVERED, on purpose: a value-only copy. A raw color literal in `chrome.css` is `[raw]`'s to refuse, not this
 * check's; a different palette step, or another palette, whose hex happens to equal a typed step's passes here, since
 * the binding is to the step, not the value.
 * BRAND_ALLOW (`tokens.mjs`) separately lets `tool-accent` through the brand scan; this keeps it on its typed rules.
 *
 * Entries: [name, { light, dark } path, [[selector, property], ...], what the owner decided, shares]. `shares` names the
 * variables, if any, that may resolve to the same step by an earlier decision of their own, each typed here: the rail's
 * blue icon (#5135) draws the steps the focus ring (#2144) draws, Prism3's primary 600 and 450, by the owner's R1; and the held
 * fill (#4803) and Prism3's own disabled fill (#6025) are both neutral 750 in dark.
 */
export const HELD_SELECTED = '.p3-seg-tab:is([aria-checked="true"], [aria-selected="true"], [aria-pressed="true"]):is(:disabled, [aria-disabled="true"]):not([aria-busy="true"])';
const SEL_TAB = '.p3-tab[aria-selected="true"]';
/** #5825 (owner decision, 2026-12-22): the progress fills, a bar's in each engine's pseudo-element and the run ring's arc. */
const PROGRESS_FILLS = [['.p3-op-prog::-webkit-progress-value', 'background'], ['.p3-op-prog::-moz-progress-bar', 'background'], ['.p3-upd-ringfill', 'stroke'],
  // #5844: the piece that moves along a bar with no count, the same fill.
  ['.p3-op-prog:indeterminate', 'background'],
  // #5867 (approved as drawn, 2026-12-22): the ring on the row an update is writing.
  ['.p3-upd-lead-mark > .p3-spin::before', 'border-top-color']];
export const RAIL_SEL_MARK = '.p3-frame[data-shell="rail"] .p3-rail .p3-btn.p3-tile[aria-current="page"] > .p3-tile-mark';
const RAIL_SEL_ICO = `${RAIL_SEL_MARK} > .p3-ico`;
/** #5484 (Q-CT13 to Q-CT15 A, the owner, 2026-12-24): the blue on the one choice picked among several, its edge and its filled
 *  check (a chip has the edge alone, twice as thick, #3117). Not a checkbox, a switch or a slider. */
const CHOICE_READS = [['.p3-btn.p3-chip.p3-chip-one[aria-pressed="true"]:where(:not(:disabled, [aria-disabled="true"]))', 'border-color'], ['.p3-btn.p3-chip.p3-chip-one[aria-pressed="true"]:where(:not(:disabled, [aria-disabled="true"])):not(:focus-visible)', 'outline'], ['.p3-ico.p3-picked', 'background'],
  ['.p3-step[aria-pressed="true"]', 'border'], ['.p3-vpick[aria-pressed="true"]', 'border'],
  ['.p3-mo-tile[aria-pressed="true"]', 'border-color'], ['.p3-mo-tile[aria-pressed="true"]', 'outline'],
  ['.p3-btn.p3-scope-opt[aria-checked="true"]', 'border'], ['.p3-scope-opt[aria-checked="true"] .p3-scope-dot', 'border'],
  ['.p3-review-control .p3-btn[aria-pressed="true"]', 'border']];
/** #5484: the dot before a value or a choice a person changed. */
const CHANGED_DOT = '.p3-pick:is([data-changed="true"], [data-set="true"]) > .p3-btn-label::before, :is(.p3-lever-name, .p3-lsec-title)[data-changed="true"]::before, .p3-titalic[data-changed="true"] .p3-fill-label::before';
export const SCOPED_ALLOW = [
  ['tool-accent', { light: 'core.palette.accent.600', dark: 'core.palette.accent.300' }, [[SEL_TAB, 'border-bottom-color'], ...PROGRESS_FILLS],
    '#4810, the owner\'s option B, 2026-12-03: a tab row\'s selected underline; Q5484.4 A, the owner, 2026-12-23: every page\'s tabs in that row; #5484, Q-CT15 A, the owner, 2026-12-24: Updates\' tabs too; #5825, the owner, 2026-12-22: the progress fills'],
  ['held-fill', { light: 'core.palette.neutral.150', dark: 'core.palette.neutral.750' }, [[HELD_SELECTED, 'background-color']],
    '#4803, the owner, 2026-12-03, comment 7368325758: the held segmented control\'s selected segment (dark one step lighter with its track, #5792); Prism3\'s disabled fill is neutral 750 in dark by a decision of its own (#6025, owner Q6025.1 A, 2026-12-26)', ['disabled-fill']],
  ['rail-sel-fill', { light: 'core.palette.primary.100', dark: 'core.palette.primary.950' }, [[RAIL_SEL_MARK, 'background-color']],
    '#5135, the owner\'s R1, 2026-12-07: the rail\'s current tile\'s tint (dark owner-approved 2026-12-07; light on primary 100 since #3928, item 8 on #5205)'],
  ['rail-sel-ink', { light: 'color.icon.brand', dark: 'color.icon.brand' }, [[RAIL_SEL_ICO, 'color'], [CHANGED_DOT, 'background'], ...CHOICE_READS],
    '#5135, the owner\'s R1, 2026-12-07: the rail\'s current tile\'s icon; #5484, the owner\'s Q-CT21 A, 2026-12-26: the "changed" dot; Q-CT13 to Q-CT15 A, 2026-12-24: the one choice picked among several', ['focus-ring']],
];

/**
 * Every `var(--p3-<name>)` read in `css`. `reads` holds each one in a declaration, as { at: the enclosing preludes,
 * whitespace folded, joined by " » "; prop: the property, lowercased; line }; a value that reads it twice is two reads.
 * `unplaced` holds the line of each read outside a declaration of a rule: at the top level, in a selector or at-rule
 * prelude (a declaration beside a nested rule, its ";" missing, lands there), or after the last "}". Comments and
 * strings are blanked first, newlines kept, so neither can hide a brace or a read, and the lines hold. The walk keeps a
 * stack of preludes, so `@supports` and nesting are read where they sit, not as the innermost rule alone.
 */
export function scopedReads(css, name) {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
    .replace(/(["'])(?:(?!\1)[^\\\n]|\\.)*\1/g, (m) => m.replace(/[{};:]/g, ' '));
  const read = new RegExp(`var\\(\\s*--p3-${name}(?![a-z0-9-])`, 'g');
  const lineAt = (i) => code.slice(0, i).split('\n').length;
  const reads = [];
  const unplaced = [];
  const stack = [];
  let buf = '';
  let start = 0;
  const hits = () => [...buf.matchAll(read)].map((m) => ({ off: m.index, line: lineAt(start + m.index) }));
  const decl = () => {
    const i = buf.indexOf(':');
    for (const h of hits()) {
      if (stack.length && i > 0 && h.off > i) reads.push({ at: stack.join(' » '), prop: buf.slice(0, i).trim().toLowerCase(), line: h.line });
      else unplaced.push(h.line);
    }
  };
  for (let k = 0; k < code.length; k++) {
    const ch = code[k];
    if (ch !== '{' && ch !== '}' && ch !== ';') { buf += ch; continue; }
    if (ch === '{') { for (const h of hits()) unplaced.push(h.line); stack.push(buf.trim().replace(/\s+/g, ' ')); }
    else { decl(); if (ch === '}') stack.pop(); }
    buf = '';
    start = k + 1;
  }
  for (const h of hits()) unplaced.push(h.line);
  return { reads, unplaced };
}
/** The [scoped] findings for one SCOPED_ALLOW entry over `css`, as { at, msg }: `at` names the place the finding is
 *  about (a read's enclosing preludes, a typed selector that misses, or null for an unplaced read). */
export function scopedFindings(css, where, [name, , allowed, why]) {
  const { reads, unplaced } = scopedReads(css, name);
  const lets = `SCOPED_ALLOW (esbuild-plugin.mjs) lets only ${allowed.map(([s, p]) => `"${s}" ${p}`).join(', ')} read it (${why})`;
  const out = [];
  for (const line of unplaced) out.push({ at: null, msg: `${where}:${line}: a read of --p3-${name} outside a declaration of a rule (at the top level, or in a selector: a declaration beside a nested rule, its ";" missing?); ${lets}` });
  for (const r of reads) {
    if (!allowed.some(([s, p]) => s === r.at && p === r.prop)) out.push({ at: r.at, msg: `${where}:${r.line}: "${r.at}" reads --p3-${name} on ${r.prop}; ${lets}; give this rule its own value, or add it there, with the owner's decision` });
  }
  for (const [s, p] of allowed) {
    const n = reads.filter((r) => r.at === s && r.prop === p).length;
    if (n !== 1) out.push({ at: s, msg: `${where}: "${s}" reads --p3-${name} on ${p} ${n} times, want once; ${lets}` });
  }
  return out;
}
/** The palette step a map path resolves to in one theme's tree: the last token on its alias chain, below `pds3.`. */
export const stepOf = (tree, path) => resolve(tree, P(path)).chain.at(-1).slice(P('').length);
/** The [scoped] findings for one SCOPED_ALLOW entry over the map's rows ({ light, dark }, as `shellRows` gives them)
 *  and the trees they resolve in ({ light, dark }): its row on another path than the typed one, or missing; another
 *  color row, not one the entry says `shares` it, whose path resolves, in that theme, to the step the typed path
 *  resolves to (the typed path itself, for a palette step; #5135's rows type a role, so it is that role's step). */
export function scopedPathFindings(rows, trees, [name, paths, , , shares = []]) {
  const out = [];
  for (const mode of ['light', 'dark']) {
    const row = rows[mode].find((r) => Array.isArray(r) && r[0] === name);
    if (!row) out.push(`SCOPED_ALLOW (esbuild-plugin.mjs) names --p3-${name}, which no ${mode} row maps`);
    else if (row[1] !== paths[mode]) out.push(`--p3-${name} reads ${row[1]} in ${mode}, not ${paths[mode]}, the path SCOPED_ALLOW (esbuild-plugin.mjs) binds it to; moving it changes that literal too`);
    const target = stepOf(trees[mode], paths[mode]);
    for (const r of rows[mode]) {
      if (!Array.isArray(r) || r[0] === name || r[2] !== C || shares.includes(r[0])) continue;
      const step = stepOf(trees[mode], r[1]);
      const via = step === r[1] ? '' : `, which resolves to ${step},`;
      if (step === target) out.push(`--p3-${r[0]} reads ${r[1]}${via} in ${mode}, the step SCOPED_ALLOW (esbuild-plugin.mjs) binds to --p3-${name} alone; a second variable on it is --p3-${name}'s value under another name`);
    }
  }
  return out;
}

/**
 * THE SCOPED CHECK'S OWN CANARIES, run on every build before `chrome.css` is scanned. The real stylesheet reads each
 * variable in its one place, so it cannot show the walk still bites on a second one. Each is hand-typed CSS, never
 * read from `chrome.css`: [what, variable, css, flag], `flag` the place a finding must name (null for an unplaced
 * read), or undefined for CSS that must pass. Each is a whole stylesheet, so the "exactly once" half runs too.
 */
const ACCENT_BARS = '.p3-op-prog::-webkit-progress-value { background: var(--p3-tool-accent); } .p3-op-prog::-moz-progress-bar { background: var(--p3-tool-accent); } .p3-op-prog:indeterminate { background: linear-gradient(var(--p3-tool-accent) 0 100%) no-repeat; }';
const ACCENT_RING = '.p3-upd-ringfill { stroke: var(--p3-tool-accent); }';
const ACCENT_ROW = '.p3-upd-lead-mark > .p3-spin::before { border-top-color: var(--p3-tool-accent); }';
const ACCENT_ONE = `${SEL_TAB} { border-bottom-color: var(--p3-tool-accent); } ${ACCENT_BARS} ${ACCENT_RING} ${ACCENT_ROW}`;
const HELD_ONE = `${HELD_SELECTED} { background-color: var(--p3-held-fill); }`;
const RAIL_FILL_ONE = `${RAIL_SEL_MARK} { background-color: var(--p3-rail-sel-fill); }`;
const RAIL_ICO_RULE = `${RAIL_SEL_ICO} { color: var(--p3-rail-sel-ink); }`;
const RAIL_DOT_RULE = `${CHANGED_DOT} { background: var(--p3-rail-sel-ink); }`;
const CHOICE_RULES = CHOICE_READS.map(([sel, prop]) => `${sel} { ${prop}: var(--p3-rail-sel-ink); }`).join(' ');
const RAIL_INK_ONE = `${RAIL_ICO_RULE}\n${RAIL_DOT_RULE}\n${CHOICE_RULES}`;
const RAIL_HOVER = '.p3-frame[data-shell="rail"] .p3-rail .p3-btn.p3-tile:hover > .p3-tile-mark';
export const SCOPED_CANARIES = [
  // #4810's cases, on the tool accent.
  ['the selected tab\'s underline and the progress fills', 'tool-accent', ACCENT_ONE, undefined],
  ['the underline beside unrelated rules and a comment naming the variable', 'tool-accent', `.a { color: var(--p3-text) } /* var(--p3-tool-accent) */ ${ACCENT_ONE}`, undefined],
  ['the accent on a second rule', 'tool-accent', `${ACCENT_ONE} .p3-seg-tab[aria-pressed="true"] { border-color: var(--p3-tool-accent); }`, '.p3-seg-tab[aria-pressed="true"]'],
  ['a tab that is not selected taking the underline', 'tool-accent', '.p3-tab { border-bottom-color: var(--p3-tool-accent); }', '.p3-tab'],
  ['the top row and another tab row both reading the accent', 'tool-accent', `${ACCENT_ONE} .p3-docs-tabs .p3-tab[aria-selected="true"] { border-bottom-color: var(--p3-tool-accent); }`, '.p3-docs-tabs .p3-tab[aria-selected="true"]'],
  ['the selected tab reading the accent on a second property', 'tool-accent', `${SEL_TAB} { border-bottom-color: var(--p3-tool-accent); color: var(--p3-tool-accent); }`, SEL_TAB],
  ['a nested rule reading the accent', 'tool-accent', `${ACCENT_ONE} .p3-nav { & .p3-tab { color: var(--p3-tool-accent) } }`, '.p3-nav » & .p3-tab'],
  ['the accent\'s selector inside an at-rule', 'tool-accent', `${ACCENT_ONE} @media (min-width: 1px) { ${ACCENT_ONE} }`, `@media (min-width: 1px) » ${SEL_TAB}`],
  ['another custom property carrying the accent', 'tool-accent', `${ACCENT_ONE} .p3-frame { --p3-x: var(--p3-tool-accent); }`, '.p3-frame'],
  ['a selector list that includes the tab', 'tool-accent', `${SEL_TAB}, .p3-step { border-bottom-color: var(--p3-tool-accent); }`, `${SEL_TAB}, .p3-step`],
  ['the underline dropped', 'tool-accent', `${SEL_TAB} { border-bottom-color: var(--p3-text); }`, SEL_TAB],
  ['the accent read twice in its one declaration', 'tool-accent', `${SEL_TAB} { border-bottom-color: var(--p3-tool-accent, var(--p3-tool-accent)); }`, SEL_TAB],
  ['the accent at the top level', 'tool-accent', `${ACCENT_ONE} --p3-x: var(--p3-tool-accent);`, null],
  // #5825's cases, on the progress fills.
  ['the ring\'s arc back in another ink', 'tool-accent', ACCENT_ONE.replace(ACCENT_RING, '.p3-upd-ringfill { stroke: var(--p3-icon); }'), '.p3-upd-ringfill'],
  ['the running row\'s ring back in another ink (#5867)', 'tool-accent', ACCENT_ONE.replace(ACCENT_ROW, '.p3-upd-lead-mark > .p3-spin::before { border-top-color: var(--p3-text); }'), '.p3-upd-lead-mark > .p3-spin::before'],
  ['the bars\' fill back in another ink', 'tool-accent', ACCENT_ONE.replace(ACCENT_BARS, ''), '.p3-op-prog::-webkit-progress-value'],
  ['the ring\'s track in the accent too', 'tool-accent', `${ACCENT_ONE} .p3-upd-ringtrack { stroke: var(--p3-tool-accent); }`, '.p3-upd-ringtrack'],
  // #4803's cases, on the held fill.
  ['the held fill\'s one rule', 'held-fill', HELD_ONE, undefined],
  ['a second rule beside the held fill\'s', 'held-fill', `${HELD_ONE}\n.p3-chip { background: var(--p3-held-fill); }`, '.p3-chip'],
  ['the held fill\'s selector widened by a list', 'held-fill', `${HELD_SELECTED}, .p3-chip { background-color: var(--p3-held-fill); }`, `${HELD_SELECTED}, .p3-chip`],
  ['a second held-fill rule inside @media', 'held-fill', `${HELD_ONE}\n@media (min-width: 1px) { .p3-mode { background: var(--p3-held-fill) } }`, '@media (min-width: 1px) » .p3-mode'],
  ['the held fill through a custom property inside @supports', 'held-fill', `${HELD_ONE}\n@supports (color: red) { .x { --p3-tmp: var(--p3-held-fill) } }`, '@supports (color: red) » .x'],
  ['the held fill\'s rule with the selector cut short', 'held-fill', '.p3-seg-tab:is(:disabled, [aria-disabled="true"]) { background-color: var(--p3-held-fill); }', '.p3-seg-tab:is(:disabled, [aria-disabled="true"])'],
  ['the held fill\'s rule reading it on its edge too', 'held-fill', `${HELD_SELECTED} { background-color: var(--p3-held-fill); border-color: var(--p3-held-fill); }`, HELD_SELECTED],
  ['a held-fill read beside a nested rule', 'held-fill', `${HELD_ONE}\n.a { color: var(--p3-held-fill); & .b { gap: 0 } }`, '.a'],
  ['a held-fill read beside a nested rule, its ";" missing', 'held-fill', `${HELD_ONE}\n.a { color: var(--p3-held-fill) & .b { gap: 0 } }`, null],
  ['a sibling name of the held fill passes', 'held-fill', `${HELD_ONE}\n.a { color: var(--p3-held-fill-2); }`, undefined],
  // #5135's cases, on the rail's selected tint and icon.
  ['the rail tint\'s one rule', 'rail-sel-fill', RAIL_FILL_ONE, undefined],
  ['the rail tint on the hover rule too', 'rail-sel-fill', `${RAIL_FILL_ONE}\n${RAIL_HOVER} { background: var(--p3-rail-sel-fill); }`, RAIL_HOVER],
  ['the rail tint on every rail tile', 'rail-sel-fill', '.p3-rail .p3-tile-mark { background-color: var(--p3-rail-sel-fill); }', '.p3-rail .p3-tile-mark'],
  ['the rail tint read as the mark\'s edge too', 'rail-sel-fill', `${RAIL_SEL_MARK} { background-color: var(--p3-rail-sel-fill); border-color: var(--p3-rail-sel-fill); }`, RAIL_SEL_MARK],
  ['the rail icon\'s rule and the changed dot\'s', 'rail-sel-ink', RAIL_INK_ONE, undefined],
  ['the rail icon\'s blue on the label too', 'rail-sel-ink', `${RAIL_INK_ONE}\n${RAIL_SEL_MARK.replace('.p3-tile-mark', '.p3-tile-label')} { color: var(--p3-rail-sel-ink); }`, RAIL_SEL_MARK.replace('.p3-tile-mark', '.p3-tile-label')],
  ['the rail icon\'s blue on a tab', 'rail-sel-ink', `${RAIL_INK_ONE}\n.p3-nav .p3-tab[aria-selected="true"] { color: var(--p3-rail-sel-ink); }`, '.p3-nav .p3-tab[aria-selected="true"]'],
  ['the rail icon\'s rule dropped', 'rail-sel-ink', `${RAIL_DOT_RULE}\n${CHOICE_RULES}\n${RAIL_SEL_ICO} { color: var(--p3-icon-2); }`, RAIL_SEL_ICO],
  // #5484 (Q-CT21 A): the changed dot, and not the count beside it.
  ['the changed dot back in ink', 'rail-sel-ink', `${RAIL_ICO_RULE}\n${CHOICE_RULES}\n${CHANGED_DOT} { background: var(--p3-text); }`, CHANGED_DOT],
  ['the rail blue on a section\'s count too', 'rail-sel-ink', `${RAIL_INK_ONE}\n.p3-changed-n { color: var(--p3-rail-sel-ink); }`, '.p3-changed-n'],
  // #5484 (Q-CT14 A): a checkbox, a switch and a slider keep ink, and so does a word that is on or off (several at once).
  ['the choice\'s blue on every pressed chip', 'rail-sel-ink', `${RAIL_INK_ONE}\n.p3-btn.p3-chip[aria-pressed="true"] { border-color: var(--p3-rail-sel-ink); }`, '.p3-btn.p3-chip[aria-pressed="true"]'],
  ['the choice\'s blue on a checked box', 'rail-sel-ink', `${RAIL_INK_ONE}\n.p3-check[aria-checked="true"] .p3-check-box { background: var(--p3-rail-sel-ink); }`, '.p3-check[aria-checked="true"] .p3-check-box'],
];
/**
 * THE PATH BINDING'S OWN CANARIES: literal map rows ({ light, dark }), resolved in the hand-typed trees below and
 * measured against every SCOPED_ALLOW entry at once. The real map holds each variable on its paths and nothing else
 * there, so it cannot show the binding still bites. [what, rows, flag]: `flag` text a finding must carry, or
 * undefined for rows that must pass. The trees are typed here, never read from `packages/engine/out`: an alias in
 * them is the shape the check must see through, not the engine's current mapping.
 */
const leaf = (v) => ({ $type: 'color', $value: v });
const canaryTree = (tertiary, text, blue, subtle) => ({ pds3: {
  core: { palette: {
    accent: Object.fromEntries(['300', '400', '600'].map((s) => [s, leaf(`#a${s}`)])),
    neutral: Object.fromEntries(['150', '200', '750', '800', '850'].map((s) => [s, leaf(`#e${s}`)])),
    primary: Object.fromEntries(['100', '450', '600', '900', '950'].map((s) => [s, leaf(`#b${s}`)])),
  } },
  color: { foreground: { tertiary: leaf(`{pds3.core.palette.${tertiary}}`), 'brand-subtle': leaf(`{pds3.core.palette.${subtle}}`) },
    text: { primary: leaf(`{pds3.core.palette.${text}}`) },
    icon: { brand: leaf(`{pds3.core.palette.${blue}}`) }, border: { focus: leaf(`{pds3.core.palette.${blue}}`) } },
} });
const PATH_TREES = { light: canaryTree('neutral.150', 'neutral.850', 'primary.600', 'primary.100'), dark: canaryTree('neutral.750', 'neutral.200', 'primary.450', 'primary.900') };
const pathRows = (over = {}) => {
  const base = { 'tool-accent': ['core.palette.accent.600', 'core.palette.accent.300'], 'held-fill': ['core.palette.neutral.150', 'core.palette.neutral.750'], text: ['color.text.primary', 'color.text.primary'],
    'rail-sel-fill': ['core.palette.primary.100', 'core.palette.primary.950'], 'rail-sel-ink': ['color.icon.brand', 'color.icon.brand'], 'focus-ring': ['color.border.focus', 'color.border.focus'], ...over };
  const rowsOf = (i) => Object.entries(base).filter(([, p]) => p).map(([n, p]) => [n, p[i], C]);
  return { light: rowsOf(0), dark: rowsOf(1) };
};
export const SCOPED_PATH_CANARIES = [
  ['each variable on its own paths', pathRows(), undefined],
  ['the held fill\'s dark path moved one ramp step', pathRows({ 'held-fill': ['core.palette.neutral.150', 'core.palette.neutral.850'] }), '--p3-held-fill reads core.palette.neutral.850 in dark'],
  ['the held fill\'s light path moved one ramp step', pathRows({ 'held-fill': ['core.palette.neutral.200', 'core.palette.neutral.750'] }), '--p3-held-fill reads core.palette.neutral.200 in light'],
  ['the tool accent\'s dark path moved one ramp step', pathRows({ 'tool-accent': ['core.palette.accent.600', 'core.palette.accent.400'] }), '--p3-tool-accent reads core.palette.accent.400 in dark'],
  ['the tool accent\'s two steps swapped', pathRows({ 'tool-accent': ['core.palette.accent.300', 'core.palette.accent.600'] }), '--p3-tool-accent reads core.palette.accent.300 in light'],
  ['the held fill missing from the map', pathRows({ 'held-fill': null }), 'names --p3-held-fill, which no light row maps'],
  ['a second variable on the held fill\'s two steps', pathRows({ 'chip-gray': ['core.palette.neutral.150', 'core.palette.neutral.750'] }), '--p3-chip-gray reads core.palette.neutral.150 in light'],
  ['a second variable on the held fill\'s dark step only', pathRows({ 'chip-gray': ['core.palette.neutral.200', 'core.palette.neutral.750'] }), '--p3-chip-gray reads core.palette.neutral.750 in dark'],
  ['a second variable on the tool accent\'s two steps', pathRows({ 'tab-mark': ['core.palette.accent.600', 'core.palette.accent.300'] }), '--p3-tab-mark reads core.palette.accent.600 in light'],
  ['a second variable on a semantic alias that resolves to the held fill\'s steps', pathRows({ 'seg-gray': ['color.foreground.tertiary', 'color.foreground.tertiary'] }), '--p3-seg-gray reads color.foreground.tertiary, which resolves to core.palette.neutral.150, in light'],
  ['Prism3\'s disabled fill on the held fill\'s dark step, which it shares by name (#6025)', pathRows({ 'disabled-fill': ['core.palette.neutral.200', 'core.palette.neutral.750'] }), undefined],
  ['a semantic alias on another step passes', pathRows({ 'seg-ink': ['color.text.primary', 'color.text.primary'] }), undefined],
  // #5135: the rail's rows type a role, so the binding is to the step the role resolves to; the focus ring shares the
  // icon's steps by name (`shares`), and nothing else does.
  ['the rail tint\'s dark path back on the role (primary 900)', pathRows({ 'rail-sel-fill': ['core.palette.primary.100', 'color.foreground.brand-subtle'] }), '--p3-rail-sel-fill reads color.foreground.brand-subtle in dark'],
  ['a second variable on the rail tint\'s dark step', pathRows({ 'x-navy': ['color.text.primary', 'core.palette.primary.950'] }), '--p3-x-navy reads core.palette.primary.950 in dark'],
  ['a second variable on the rail tint\'s light step', pathRows({ 'x-wash': ['core.palette.primary.100', 'color.text.primary'] }), '--p3-x-wash reads core.palette.primary.100 in light'],
  ['a second variable on the rail icon\'s role', pathRows({ 'tab-blue': ['color.icon.brand', 'color.icon.brand'] }), '--p3-tab-blue reads color.icon.brand, which resolves to core.palette.primary.600, in light'],
  ['a second variable on the rail icon\'s dark step, by its palette path', pathRows({ 'x-blue': ['color.text.primary', 'core.palette.primary.450'] }), '--p3-x-blue reads core.palette.primary.450 in dark'],
  ['a sibling of the focus ring on the rail icon\'s steps (only the focus ring shares them)', pathRows({ 'focus-ring-2': ['color.border.focus', 'color.border.focus'] }), '--p3-focus-ring-2 reads color.border.focus, which resolves to core.palette.primary.600, in light'],
];

/**
 * THE Q28 HOVER LIMIT (owner decision Q28 a, 2026-10-05; #2247): a control that is `:disabled` or `aria-disabled="true"`
 * changes nothing under the pointer, so every `:hover` in `chrome.css` sits in a compound that also carries this
 * selector, on the same element. Typed here, never read from `chrome.css`, so a rule cannot lower the bar it is held
 * to. `test:chrome`'s Q28 a arm measures the kinds it hovers at run time; this check reads every rule, those kinds
 * included, and fails the build on any one that lacks the limit.
 */
export const HOVER_LIMIT = ':where(:not(:disabled, [aria-disabled="true"]))';
/**
 * THE SELECTORS THAT MAY USE `:hover` WITHOUT THE LIMIT, each typed in full, with its reason. An entry exempts that
 * exact selector text and nothing else, so an exempted rule that changes is no longer exempt. An entry that matches no
 * selector in `chrome.css` fails too, so the list cannot outlive its rules.
 */
export const HOVER_EXEMPT = [
  ['.p3-tile:is(:hover, :focus-visible):not([aria-expanded="true"]) > .p3-tile-tip',
    'a reveal, not a control state: the tooltip repeats the tile\'s name, on hover and on keyboard focus alike, and paints the tip, never the tile'],
  ['.p3-colorfield:where(:not(:has(:disabled, [aria-disabled="true"]))):hover',
    'a wrapper, not the control: what switches off is the input inside it, so it carries the limit in its :has() form; test:chrome\'s "color field" kind (form inner) measures it'],
];
/**
 * THE HOVER SCAN'S OWN CANARIES, run on every build before `chrome.css` is scanned. `chrome.css` alone cannot show the
 * parser still reaches every place a selector can sit: today it has no nested rule and no hover inside `@media`, so a
 * parser that lost either would pass it unchanged. Each canary is a literal: `flag` is the selector a finding must
 * name, or null for CSS the scan must pass. A canary that stops flagging, or a must-pass one that starts failing,
 * fails [hover] by name.
 */
export const HOVER_CANARIES = [
  ['a limited hover', `.a${HOVER_LIMIT}:hover { gap: 0 }`, null],
  ['a limited hover inside :is()', `.a${HOVER_LIMIT}:is(:hover, :focus) { gap: 0 }`, null],
  ['a bare hover', '.a:hover { gap: 0 }', '.a:hover'],
  ['a hover limited for :disabled only', '.a:hover:not(:disabled) { gap: 0 }', '.a:hover:not(:disabled)'],
  ['a hover inside :is()', '.a:is(:hover, :focus-visible) > .b { gap: 0 }', '.a:is(:hover, :focus-visible) > .b'],
  ['a limit on the ancestor, not the hovered element', `.a${HOVER_LIMIT} .b:hover { gap: 0 }`, `.a${HOVER_LIMIT} .b:hover`],
  ['the second selector of a list', `.a${HOVER_LIMIT}:hover, .b:hover { gap: 0 }`, '.b:hover'],
  ['a hover in a nested rule', '.a { gap: 0; & .b:hover { gap: 0 } }', '& .b:hover'],
  ['a hover inside @media', '@media (min-width: 1px) { .a:hover { gap: 0 } }', '.a:hover'],
  ['a selector across lines', '.a,\n.b:hover\n{ gap: 0 }', '.b:hover'],
  // :has() names another element (#2290): its hovered element carries the limit itself, and the subject's does not count.
  ['a limited hover inside :has()', `.a:has(.b${HOVER_LIMIT}:hover) { gap: 0 }`, null],
  ['a limited hover inside :has(), after a combinator', `.a:has(> .b${HOVER_LIMIT}:hover) { gap: 0 }`, null],
  ['a limit on the :has() subject only', `.a${HOVER_LIMIT}:has(.b:hover) { gap: 0 }`, `.a${HOVER_LIMIT}:has(.b:hover)`],
  ['a :has() inside :is(), its hover unlimited', `.a${HOVER_LIMIT}:is(.c, :has(> .b:hover)) { gap: 0 }`, `.a${HOVER_LIMIT}:is(.c, :has(> .b:hover))`],
];

/** Splits `s` at each top-level match of `at` (a regex anchored with ^), outside (), [] and strings. */
const splitTop = (s, at) => {
  const out = [];
  let depth = 0, quote = null, from = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === '\'') quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (depth === 0) {
      const m = at.exec(s.slice(i));
      if (m && m[0].length) { out.push(s.slice(from, i)); from = i + m[0].length; i = from - 1; }
    }
  }
  out.push(s.slice(from));
  return out.map((x) => x.trim()).filter(Boolean);
};
/** A compound selector's simple selectors: each starts at a top-level `.`, `#`, `[` or `:` (a `::` stays whole). */
const simples = (compound) => {
  const out = [];
  let depth = 0, quote = null, from = 0;
  for (let i = 0; i < compound.length; i++) {
    const ch = compound[i];
    if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === '\'') { quote = ch; continue; }
    if (depth === 0 && /[.#[:]/.test(ch) && i > from && !(ch === ':' && compound[i - 1] === ':')) { out.push(compound.slice(from, i)); from = i; }
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
  }
  out.push(compound.slice(from));
  return out.map((x) => x.replace(/\s+/g, ' ')).filter(Boolean);
};
const HOVER_RE = /:hover(?![\w-])/;
/** Every `:has(…)` argument in `compound`, at any depth (inside `:is()` or `:not()` too), and the compound with each
 *  argument taken out (`:has()` left empty), so what remains is the compound's own element. */
const hasArgs = (compound) => {
  const args = [];
  let own = '', i = 0;
  for (;;) {
    const k = compound.indexOf(':has(', i);
    if (k < 0) { own += compound.slice(i); break; }
    let depth = 0, j = k + 4, quote = null;
    for (; j < compound.length; j++) {
      const ch = compound[j];
      if (quote) { if (ch === '\\') j++; else if (ch === quote) quote = null; continue; }
      if (ch === '"' || ch === '\'') quote = ch;
      else if (ch === '(') depth++;
      else if (ch === ')' && --depth === 0) break;
    }
    args.push(compound.slice(k + 5, j));
    own += `${compound.slice(i, k)}:has()`;
    i = j + 1;
  }
  return { args, own };
};
/** The compounds of a selector, or of a `:has()` argument's relative selector, that hover without the limit. A `:hover`
 *  inside `:is()`, `:where()` or `:not()` is the compound's own element, so the compound carries the limit; one inside
 *  `:has()` is another element, so that argument is read as a selector of its own (#2290). */
const bareHovers = (sel) => {
  const out = [];
  for (const c of splitTop(sel.replace(/^\s*[>+~]\s*/, ''), /^\s*[>+~]\s*|^\s+/)) {
    const { args, own } = hasArgs(c);
    if (HOVER_RE.test(own) && !simples(own).includes(HOVER_LIMIT)) out.push(c);
    for (const a of args) for (const r of splitTop(a, /^,/)) out.push(...bareHovers(r));
  }
  return out;
};
/**
 * Every [hover] finding in `css`, each naming its selector and line. The selectors are parsed: a rule's prelude is
 * split into its selector list at top-level commas, each selector into compounds at its combinators, and each compound
 * into simple selectors; a compound that hovers must hold HOVER_LIMIT as one of its own simple selectors. A `:hover`
 * inside `:has()` is the hovered element's, not the subject's, so the limit goes on it (`bareHovers`, #2290). Then, by position, every `:hover` in the code must sit inside a prelude the parser read, so a selector
 * the walk missed fails rather than going unchecked. `exempt` is a list of [selector, reason]; one that matches no
 * selector is a finding too.
 */
export function hoverFindings(css, where, exempt = []) {
  const findings = [];
  const code = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  // The walk runs on a copy with every string's inside blanked, so a brace or a `;` in a string is inert. Offsets match.
  const mask = code.replace(/(["'])((?:(?!\1)[^\\\n]|\\.)*)\1/g, (_, q, body) => `${q}${'_'.repeat(body.length)}${q}`);
  const lineAt = (i) => code.slice(0, i).split('\n').length;
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const preludes = [];
  let from = 0;
  for (let i = 0; i < mask.length; i++) {
    const ch = mask[i];
    if (ch === '{') {
      const text = code.slice(from, i);
      if (!text.trim().startsWith('@')) preludes.push({ start: from, end: i, text });
      from = i + 1;
    } else if (ch === '}' || ch === ';') from = i + 1;
  }
  const seen = new Set();
  for (const p of preludes) {
    for (const sel of splitTop(p.text, /^,/)) {
      if (!/:hover(?![\w-])/.test(sel)) continue;
      const s = norm(sel);
      if (exempt.some(([x]) => x === s)) { seen.add(s); continue; }
      const bare = bareHovers(sel);
      const on = bare.length === 1 && norm(bare[0]) === s ? '' : ` (on ${bare.map((c) => `"${norm(c)}"`).join(', ')})`;
      if (bare.length) findings.push({ selector: s, msg: `${where}:${lineAt(p.start + p.text.indexOf(sel))}: "${s}" hovers without the Q28 limit ${HOVER_LIMIT} on the element it hovers${on}; add it there, or name the selector in HOVER_EXEMPT (esbuild-plugin.mjs) with a reason` });
    }
  }
  for (const m of code.matchAll(/:hover(?![\w-])/g)) {
    if (!preludes.some((p) => m.index >= p.start && m.index < p.end)) findings.push({ selector: null, msg: `${where}:${lineAt(m.index)}: a :hover the selector parser did not read as part of any rule's selector` });
  }
  for (const [x, why] of exempt) {
    if (!why || !why.trim()) findings.push({ selector: x, msg: `HOVER_EXEMPT (esbuild-plugin.mjs) names "${x}" with no reason` });
    if (!seen.has(x)) findings.push({ selector: x, msg: `HOVER_EXEMPT (esbuild-plugin.mjs) names "${x}", which no selector in ${where} is, word for word; drop the entry, or retype it with the rule` });
  }
  return findings;
}

export const CHROME_CSS_MODULE = 'p3:chrome-css';
export const CHROME_CSS_FILE = join(ROOT, 'apps', 'studio', 'src', 'chrome.css');
const NAMESPACE = 'p3-chrome';
const rel = (p) => relative(ROOT, p).split('\\').join('/');

/** The product's rows for one theme: each SHELL_VARS name, with the mockup's token path for that theme,
 *  or the product's own row (PRODUCT_VARS) for a name the mockup never mapped. */
export function shellRows(mode, names = SHELL_VARS) {
  const rows = [...VARS_FOR(mode), ...PRODUCT_FOR(mode)];
  return names.map((n) => rows.find((r) => r[0] === n) ?? n);
}

/** Every input the CSS is built from, so `dev` rebuilds when any of them changes. */
const watchFiles = () => [
  CHROME_CSS_FILE,
  join(ROOT, 'packages', 'engine', 'out', 'prism3.tokens.json'),
  join(ROOT, 'packages', 'engine', 'out', 'prism3.dark.overlay.tokens.json'),
  ...CHROME_FONTS.map(([, , file]) => join(FONTS_DIR, file)),
  ...Object.values(FONT_LICENSES).map((file) => join(FONTS_DIR, file)),
  join(ICONS_DIR, ICON_LICENSE),
  ...glyphWatchFiles(),
];

/**
 * Builds the chrome CSS and runs every check. Returns `{ css, errors }`; `css` is null when anything
 * failed. Exported so a Node test can call it without esbuild. `names` defaults to SHELL_VARS. `outDir` is the
 * emission directory, given only by a test (#3914); the build reads `packages/engine/out`. `minify: false` returns the
 * sheet as written, given only by `test-shipped-css.mjs`, which compares it with the minified one (#4869).
 */
export function buildChromeCss({ names = SHELL_VARS, chromeCssFile = CHROME_CSS_FILE, outDir, minify = true } = {}) {
  const errors = [];
  const fail = (check, msg) => errors.push(`[${check}] ${msg}`);

  // [map] every name must have a row, in both themes.
  const rows = { light: shellRows('light', names), dark: shellRows('dark', names) };
  for (const r of rows.light) if (typeof r === 'string') fail('map', `SHELL_VARS names --p3-${r}, which no row in TILE_VARS (tokens.mjs), V6_VARS or PRODUCT_VARS (spec.mjs) maps`);

  // [fonts] each face's file must exist before anything reads it.
  for (const [, family, file] of CHROME_FONTS) {
    const p = join(FONTS_DIR, file);
    if (!existsSync(p)) { fail('fonts', `chrome font missing: ${rel(p)} (${family})`); continue; }
    const min = woff2MinWeight(readFileSync(p));
    if (min !== CHROME_MIN_WEIGHT) fail('fonts', `${rel(p)} starts at weight ${min}, not ${CHROME_MIN_WEIGHT}: the chrome draws nothing lighter, so those weights are bytes no one sees (the recipe is beside CHROME_FONTS, tokens.mjs)`);
  }

  // [glyphs] every code point the chrome can be handed is in the embedded UI face (oracle: its cmap).
  if (!errors.length) for (const msg of glyphGaps({ source: chromeTexts(outDir) })) fail('glyphs', msg);

  // [license] each face's OFL file must exist and carry a copyright line; the notice is built from it.
  const notices = [];
  for (const [, family] of CHROME_FONTS) {
    const file = FONT_LICENSES[family];
    if (!file) { fail('license', `no license file declared for ${family} (FONT_LICENSES in esbuild-plugin.mjs)`); continue; }
    const p = join(FONTS_DIR, file);
    if (!existsSync(p)) { fail('license', `font license missing: ${rel(p)} (${family})`); continue; }
    const text = readFileSync(p, 'utf8');
    if (LICENSE_COPYRIGHT[family] && !text.includes(LICENSE_COPYRIGHT[family])) fail('license', `${rel(p)} no longer carries "${LICENSE_COPYRIGHT[family]}" (${family}); if the font changed, update LICENSE_COPYRIGHT in esbuild-plugin.mjs`);
    const line = text.match(COPYRIGHT_RE)?.[0];
    if (!line) { fail('license', `no copyright line in ${rel(p)} (${family})`); continue; }
    notices.push([family, line]);
  }

  // [license] the icon set's license file must exist and name its copyright holder; the notice carries it whole.
  let iconNotice = null;
  {
    const p = join(ICONS_DIR, ICON_LICENSE);
    const ts = join(ICONS_DIR, 'tabler.ts');
    const version = existsSync(ts) ? readFileSync(ts, 'utf8').match(/TABLER_VERSION = '([^']+)'/)?.[1] : undefined;
    if (!existsSync(p)) fail('license', `icon license missing: ${rel(p)} (Tabler Icons)`);
    else if (!version) fail('license', `no TABLER_VERSION in ${rel(ts)}`);
    else iconNotice = `Tabler Icons ${version} (https://tabler.io/icons), outline set, vendored as path data.\n${readFileSync(p, 'utf8').trim()}`;
  }

  let src = null;
  try { src = readFileSync(chromeCssFile, 'utf8'); } catch { fail('raw', `cannot read ${rel(chromeCssFile)}`); }
  if (errors.length) return { css: null, errors };

  let modes;
  try { modes = loadModes(outDir); } catch (e) {
    fail('map', `cannot load the default theme from packages/engine/out: ${e.message}`);
    return { css: null, errors };
  }

  // [brand] the exception's canaries first (BRAND_CANARIES), then no chrome color through the brand palette or
  // a brand, link or focus role, in either theme, but for the one exception.
  const allowed = JSON.stringify([...BRAND_ALLOW]);
  if (allowed !== JSON.stringify(BRAND_ALLOW_IS)) fail('brand', `self-check: BRAND_ALLOW (tokens.mjs) is ${allowed}, not the one exception ${JSON.stringify(BRAND_ALLOW_IS)} (#2144); widening it changes BRAND_ALLOW_IS (esbuild-plugin.mjs) too`);
  for (const [label, row, mustFail] of BRAND_CANARIES) {
    const got = canaryLeaks(modes, row);
    if (mustFail && !got.length) fail('brand', `self-check: brandLeaks no longer refuses ${label} (--p3-${row[0]} on ${JSON.stringify(row[1])}); BRAND_ALLOW (tokens.mjs) allows four variables, by name, each on its path per theme: focus-ring on color.border.focus, tool-accent on core.palette.accent.600 (light) and core.palette.accent.300 (dark), rail-sel-fill on color.foreground.brand-subtle (light) and core.palette.primary.950 (dark), rail-sel-ink on color.icon.brand`);
    if (!mustFail && got.length) fail('brand', `self-check: brandLeaks now refuses ${label}: ${got.join('; ')}`);
  }
  for (const mode of ['light', 'dark']) {
    for (const msg of brandLeaks({ [mode]: modes[mode] }, rows[mode])) fail('brand', msg);
  }
  // [raw] the scan itself first: its canaries (RAW_CANARIES).
  for (const [label, css, flag] of RAW_CANARIES) {
    const got = [];
    scanRawStrict(css, 'canary', got);
    if (flag && !got.some((g) => g.includes(flag))) fail('raw', `self-check: the strict scan no longer flags ${label} (want "${flag}", got ${JSON.stringify(got)})`);
    if (!flag && got.length) fail('raw', `self-check: the strict scan now refuses ${label}: ${got.join('; ')}`);
  }
  // [raw] T5's sanctioned shadows (#3113): their canaries first (SHADOW_CANARIES).
  for (const [label, css, mustFail] of SHADOW_CANARIES) {
    const { text, problems } = withoutSanctionedShadows(css);
    const got = [...problems];
    scanRawStrict(text, 'canary', got);
    if (mustFail && !got.length) fail('raw', `self-check: the sanctioned shadows no longer refuse ${label}`);
    if (!mustFail && got.length) fail('raw', `self-check: the sanctioned shadows now refuse ${label}: ${got.join('; ')}`);
  }
  for (const [label, value, mustRefuse] of SHADOW_SHAPE_CANARIES) {
    const { problems } = withoutSanctionedShadows('', [{ rule: `.canary { box-shadow: ${value}; }` }]);
    if (mustRefuse && !problems.length) fail('raw', `self-check: the sanctioned shadows' value shape no longer refuses ${label}`);
    if (!mustRefuse && problems.length) fail('raw', `self-check: the sanctioned shadows' value shape now refuses ${label}: ${problems.join('; ')}`);
  }
  // [raw] the hand-written rules carry no raw value and read only chrome variables, but the sanctioned shadows' rules.
  const where = rel(chromeCssFile);
  const raw = [];
  const scanned = withoutSanctionedShadows(src);
  for (const msg of scanned.problems) fail('raw', `${where}: ${msg}`);
  scanRawStrict(scanned.text, where, raw);
  for (const msg of raw) fail('raw', msg);
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of code.matchAll(/var\(\s*--([a-z0-9-]+)/gi)) {
    if (!m[1].startsWith('p3-')) fail('raw', `${where}: reads --${m[1]}, which is not a chrome variable (only var(--p3-*) is allowed)`);
  }

  // [hover] the scan itself first: its canaries (HOVER_CANARIES). Then every :hover rule carries the Q28 limit, but the
  // selectors HOVER_EXEMPT names.
  for (const [label, css, flag] of HOVER_CANARIES) {
    const got = hoverFindings(css, 'canary');
    if (flag && !got.some((g) => g.selector === flag)) fail('hover', `self-check: the hover scan no longer flags ${label} (want "${flag}", got ${JSON.stringify(got.map((g) => g.msg))})`);
    if (!flag && got.length) fail('hover', `self-check: the hover scan now refuses ${label}: ${got.map((g) => g.msg).join('; ')}`);
  }
  for (const { msg } of hoverFindings(src, where, HOVER_EXEMPT)) fail('hover', msg);

  // [scoped] the check itself first: its canaries (SCOPED_CANARIES on the walk, SCOPED_PATH_CANARIES on the binding).
  // Then each SCOPED_ALLOW variable's row reads its typed paths, alone, and only its typed declarations read it (#4846).
  for (const [label, name, css, flag] of SCOPED_CANARIES) {
    const entry = SCOPED_ALLOW.find(([n]) => n === name);
    if (!entry) { fail('scoped', `self-check: the canary "${label}" names --p3-${name}, which SCOPED_ALLOW does not`); continue; }
    const got = scopedFindings(css, 'canary', entry);
    if (flag !== undefined && !got.some((g) => g.at === flag)) fail('scoped', `self-check: the scoped check no longer flags ${label} on --p3-${name} (want ${JSON.stringify(flag)}, got ${JSON.stringify(got.map((g) => g.msg))})`);
    if (flag === undefined && got.length) fail('scoped', `self-check: the scoped check now refuses ${label} on --p3-${name}: ${got.map((g) => g.msg).join('; ')}`);
  }
  for (const [label, canaryRows, flag] of SCOPED_PATH_CANARIES) {
    const got = SCOPED_ALLOW.flatMap((entry) => scopedPathFindings(canaryRows, PATH_TREES, entry));
    if (flag !== undefined && !got.some((g) => g.includes(flag))) fail('scoped', `self-check: the path binding no longer refuses ${label} (want "${flag}", got ${JSON.stringify(got)})`);
    if (flag === undefined && got.length) fail('scoped', `self-check: the path binding now refuses ${label}: ${got.join('; ')}`);
  }
  for (const entry of SCOPED_ALLOW) {
    for (const msg of scopedPathFindings(rows, modes, entry)) fail('scoped', msg);
    for (const { msg } of scopedFindings(src, where, entry)) fail('scoped', msg);
  }

  // [variables] used against defined, both ways. A runtime variable (RUNTIME_VARS) counts as defined: the shell sets
  // it, so the map must not define it too, and like every other it must be read.
  for (const n of RUNTIME_VARS) if (names.includes(n)) fail('variables', `--p3-${n} is a runtime variable (RUNTIME_VARS, esbuild-plugin.mjs) and a mapped one (SHELL_VARS); it is one or the other`);
  const defined = new Set([...names, ...CHROME_FONTS.map(([n]) => n), ...RUNTIME_VARS, ...Object.keys(SCAN_COLORS).map((k) => `scan-${k}`)]);
  const used = new Set([...code.matchAll(/var\(\s*--p3-([a-z0-9-]+)/g)].map((m) => m[1]));
  for (const u of used) if (!defined.has(u)) fail('variables', `${where}: undefined variable --p3-${u}`);
  for (const d of defined) if (!used.has(d)) fail('variables', `mapped but unused variable --p3-${d} (${where} never reads it)`);

  // [pairs] every declared pair whose two variables the product maps, in both themes, at its floor.
  // The floors are literals in PAIRS; the colors are the engine's emitted tokens, resolved per theme.
  const mapped = new Set(names);
  const colorOf = (mode, name) => {
    const row = rows[mode].find((r) => Array.isArray(r) && r[0] === name);
    return row && row[2] === C ? resolve(modes[mode], P(row[1])).value : null;
  };
  const paired = new Set();
  // A NAME THAT NAMES NOTHING FAILS (#1927). "Not mapped yet" (a row exists, SHELL_VARS does not list it) is
  // skipped below, legitimately; a name with no row at all is a typo, and skipping it too let a misspelt
  // `bg-pgae` drop the body-text pair while the build stayed green. The rows are every row the shell reads.
  const rowNames = new Set(['light', 'dark'].flatMap((m) => [...VARS_FOR(m), ...PRODUCT_FOR(m)].map((r) => r[0])));
  for (const [fg, bg, , what] of PAIRS) {
    for (const n of [fg, bg]) if (!rowNames.has(n)) fail('pairs', `PAIRS names --p3-${n}, which no row in TILE_VARS (tokens.mjs), V6_VARS or PRODUCT_VARS (spec.mjs) defines (${fg} on ${bg}, ${what})`);
  }
  for (const n of DECORATIVE) if (!rowNames.has(n)) fail('pairs', `DECORATIVE names --p3-${n}, which no row in TILE_VARS (tokens.mjs), V6_VARS or PRODUCT_VARS (spec.mjs) defines`);
  for (const n of INACTIVE) if (!rowNames.has(n)) fail('pairs', `INACTIVE names --p3-${n}, which no row in TILE_VARS (tokens.mjs), V6_VARS or PRODUCT_VARS (spec.mjs) defines`);
  // An INACTIVE variable is exempt from contrast because it paints only a disabled control (WCAG 2.2 SC 1.4.3 and
  // 1.4.11, owner decision F1 A). It must read a disabled role, in both themes, or the exemption would hide a live color.
  for (const mode of ['light', 'dark']) {
    for (const r of rows[mode]) {
      if (!Array.isArray(r) || !INACTIVE.includes(r[0])) continue;
      if (r[2] !== C || !INACTIVE_ROLE.test(r[1])) fail('pairs', `--p3-${r[0]} is listed in INACTIVE but reads ${r[1]} in ${mode}, which is not a color.disabled.* role`);
    }
  }
  for (const [fg, bg, floor, what] of PAIRS) {
    if (!mapped.has(fg) || !mapped.has(bg)) continue;
    paired.add(fg); paired.add(bg);
    for (const mode of ['light', 'dark']) {
      const r = ratio(colorOf(mode, fg), colorOf(mode, bg));
      if (typeof r !== 'number') fail('pairs', `${fg} on ${bg} in ${mode}: refused, ${r.refused} (${what})`);
      else if (!(r >= floor)) fail('pairs', `${fg} on ${bg} in ${mode}: ${fmtRatio(r)} < ${floor}:1 (${what})`);
    }
  }
  // [scan] a category's color is a graphic (WCAG 1.4.11), on the card it sits on, in both themes.
  for (const [k, both] of Object.entries(SCAN_COLORS)) for (const [i, mode] of ['light', 'dark'].entries()) {
    const on = ratio(both[i], colorOf(mode, 'bg-page'));
    if (!(on >= 3)) fail('scan', `--p3-scan-${k} on --p3-bg-page in ${mode}: ${fmtRatio(on)} < 3:1 (SCAN_COLORS, tokens.mjs)`);
  }
  // Represented, not counted: every mapped color variable takes part in an evaluated pair, or is
  // listed in DECORATIVE (spec.mjs) as carrying no contrast duty.
  for (const r of rows.light) {
    if (!Array.isArray(r) || r[2] !== C || paired.has(r[0]) || DECORATIVE.includes(r[0]) || INACTIVE.includes(r[0])) continue;
    fail('pairs', `--p3-${r[0]} is a mapped color in no declared pair whose other side is mapped; declare one in PAIRS or list it in DECORATIVE or INACTIVE (spec.mjs)`);
  }

  if (errors.length) return { css: null, errors };

  const written = `/* Prism3 chrome variables, generated at build time from the default theme by
   apps/studio/chrome/esbuild-plugin.mjs. Edit apps/studio/chrome/spec.mjs or chrome.css, not this. */
:root {
${fontVarsCss(ALIAS)}
}
/* Embedded fonts.
${notices.map(([family, line]) => `   ${family}: ${line}. Licensed under the SIL Open Font License, Version 1.1: ${OFL_URL}`).join('\n')} */
${fontFaceCss(ALIAS)}
/* Icons.
${iconNotice.replace(/\*\//g, '* /').split('\n').map((l) => `   ${l}`.trimEnd()).join('\n')} */
:root, [data-theme="light"] {
  color-scheme: light;
${themeBlock(modes.light, rows.light)}
${scanBlock('light')}
}
[data-theme="dark"] {
  color-scheme: dark;
${themeBlock(modes.dark, rows.dark)}
${scanBlock('dark')}
}
@media (prefers-color-scheme: dark) {
  [data-theme="system"] {
    color-scheme: dark;
${`${themeBlock(modes.dark, rows.dark)}
${scanBlock('dark')}`.replace(/^/gm, '  ')}
  }
}
${shippedRules(src)}`;

  // [fonts] nothing asks for a weight the embedded faces no longer hold: it would draw at CHROME_MIN_WEIGHT, silently.
  for (const [where, text] of [['the generated chrome stylesheet', written], [rel(STYLES_CSS_FILE), readFileSync(STYLES_CSS_FILE, 'utf8')]]) {
    for (const [decl, value] of text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:font-weight|--p3-fw-[\w-]+)\s*:\s*(\d+|lighter)\b/g)) {
      if (!(Number(value) >= CHROME_MIN_WEIGHT)) fail('fonts', `${where} has "${decl}", and the embedded faces start at ${CHROME_MIN_WEIGHT}`);
    }
  }

  // [minify] the sheet as it ships (#4869): whitespace only, every comment kept word for word, and any esbuild warning
  // a failure. After every check that reads `src`; the [offline] and [license] checks below read the shipped text.
  let css = written;
  if (minify) {
    const m = minifyCssKeepingComments(written, 'the generated chrome stylesheet');
    for (const w of m.warnings) fail('minify', w);
    css = m.code;
  }

  // [offline] nothing in the output may make a request. The chrome faces are data: URIs.
  const out = css.replace(/\/\*[\s\S]*?\*\//g, '');
  if (/url\(\s*["']?(?!data:)/i.test(out)) fail('offline', 'a url() that is not a data: URI');
  if (/@import\b/i.test(out)) fail('offline', 'an @import');
  for (const ff of out.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    if (!/src:\s*url\(data:font\/woff2;base64,/.test(ff[1])) fail('offline', '@font-face that is not a data: URI');
  }

  // [license] the output carries, on one comment line, each embedded face's copyright line and the OFL URL.
  // Checked against CHROME_FONTS, every face the CSS embeds, and the literal LICENSE_COPYRIGHT (#1927). It
  // used to loop over `notices`, the list the writer fills, so a face the writer skipped was a face the
  // checker never asked about: deleting `notices.push` shipped a bundle with no OFL notice and exit 0.
  const commentLines = (css.match(/\/\*[\s\S]*?\*\//g) ?? []).join('\n').split('\n');
  for (const [, family] of CHROME_FONTS) {
    const want = LICENSE_COPYRIGHT[family];
    if (!want) { fail('license', `no expected copyright line declared for ${family} (LICENSE_COPYRIGHT in esbuild-plugin.mjs)`); continue; }
    if (!commentLines.some((l) => l.includes(`${family}: ${want}`) && l.includes(OFL_URL))) {
      fail('license', `the bundled CSS carries no license notice for ${family} (want "${family}: ${want}" and ${OFL_URL} on one comment line)`);
    }
  }
  // [license] the icon set's notice, held to the literal copyright line and permission opening, never to the file
  // the writer read: a notice the writer dropped or cut short fails here by name.
  const iconComment = (css.match(/\/\*[\s\S]*?\*\//g) ?? []).find((c) => c.startsWith('/* Icons.')) ?? '';
  for (const want of [ICON_COPYRIGHT, ICON_PERMISSION, 'Tabler Icons']) {
    if (!iconComment.includes(want)) fail('license', `the bundled CSS carries no Tabler Icons license notice with "${want}" (the Icons comment, from ${rel(join(ICONS_DIR, ICON_LICENSE))})`);
  }
  return errors.length ? { css: null, errors } : { css, errors };
}

/** `chrome.css` as it ships (#4231): its comments removed, about 72 KB of the 213 KB file, and the blank lines they
 *  leave folded to one. Every check above reads the file as written; only the output loses them. A comment inside a
 *  JS string survives JS minification, so the bundles' minifiers never reached these. The generated comments around
 *  it (the header, and the font and icon license notices the [license] checks hold) are not part of `src` and stay.
 *  `chrome.css` carries no string or `url()` holding a slash-star, so the plain pattern is exact for it. */
export const shippedRules = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n');

/** The class families only the plugin draws: the Updates drawer, its runs and pending list, History, the style guide builder,
 *  the scan's choices, Remap, Documentation's page, the Agent link and the plugin's own dialogs. #5589 left those
 *  views out of the web page, and the web build leaves their rules out too (#5565, Q5565.3 A). `test-shipped-css.mjs`
 *  holds every class dropped here to one the web's own code never names, so a view that starts using one fails there. */
export const PLUGIN_ONLY = /^p3-(?:upd-(?!body$|sub$)|op-|ops$|hist-|pend(?:-|$)|dialog|pill|scrim$|drawer-|scope|remap|resize-|strip|agent-(?!slot$)|home-agent|start-step|docs-(?!card)|docs-cardrow|sg$|sg-(?!ground$|h1$|note$|tag$|textarea$|warn))/;

/** The class family of what a development build alone draws: Remap, and the rail step its seventh area needs, until it can
 *  match and apply (`REMAP_AREA`, `src/shell/pages.ts`, #5563). A release leaves its rules out, and so does the web. When Remap ships in a release, its
 *  prefix moves to PLUGIN_ONLY. */
export const DEV_ONLY = /^p3-remap(?:-|$)/;

/** The shipped sheet without the rules only a class in `family` can match: a top-level rule goes when every selector in its
 *  list needs such a class outside a `:not()` or `:is()`. A rule inside an at-rule stays. */
export const withoutRules = (css, ...family) => css.split('\n').filter((line) => {
  const at = line.indexOf('{');
  if (at < 1 || !/^[.:]/.test(line) || !line.endsWith('}') || line.indexOf('{', at + 1) >= 0) return true;
  let bare = line.slice(0, at);
  for (let was = ''; was !== bare;) { was = bare; bare = bare.replace(/:[\w-]+\([^()]*\)/g, ''); }
  return !bare.split(',').every((sel) => [...sel.matchAll(/\.([\w-]+)/g)].some(([, c]) => family.some((f) => f.test(c))));
}).join('\n');

/** `styles.css`, the one stylesheet `src/entry.ts` imports as text beside the chrome's (#769). */
export const STYLES_CSS_FILE = join(ROOT, 'apps', 'studio', 'src', 'styles.css');

/** The esbuild plugin. Add it to every entry that bundles `apps/studio/src`. Since #4869 it also loads `styles.css`
 *  minified (`minify-css.mjs`), since every such entry carries it: a warning fails the build, by name. Every gate that
 *  reads `styles.css` (lint:contrast, lint:live-css) still reads the file as written. */
export const chromeCss = () => ({
  name: 'p3-chrome-css',
  setup(build) {
    build.onLoad({ filter: /[\\/]styles\.css$/ }, ({ path }) => {
      if (path !== STYLES_CSS_FILE) return undefined;
      const { code, warnings } = minifyCss(readFileSync(path, 'utf8'), rel(path));
      if (warnings.length) return { errors: warnings.map((w) => ({ text: `[minify] ${w}` })) };
      return { contents: code, loader: 'text' };
    });
    build.onResolve({ filter: /^p3:chrome-css$/ }, () => ({ path: 'chrome-css', namespace: NAMESPACE }));
    build.onLoad({ filter: /.*/, namespace: NAMESPACE }, () => {
      const { css, errors } = buildChromeCss();
      if (errors.length) return { errors: errors.map((text) => ({ text: `${CHROME_CSS_MODULE} ${text}` })), watchFiles: watchFiles() };
      const { PRISM3_HOST: host, PRISM3_DEV: dev } = build.initialOptions.define ?? {};
      return { contents: host === "'web'" ? withoutRules(css, PLUGIN_ONLY, DEV_ONLY) : dev === 'false' ? withoutRules(css, DEV_ONLY) : css, loader: 'text', watchFiles: watchFiles() };
    });
  },
});
