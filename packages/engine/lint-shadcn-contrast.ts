/**
 * Prism3 — THE SHADCN THEME HOLDS ITS CONTRAST, MEASURED ON THE EMITTED CSS (#2997 gate 1).
 *
 *   npx tsx packages/engine/lint-shadcn-contrast.ts
 *
 * Every ink-on-ground pair stock shadcn/ui draws from the theme must clear its floor in every brand and both modes,
 * measured on the CSS the projector emits, not assumed from the role map (#2997 Q3, CLAUDE.md principle 4).
 *
 * HOW IT MEASURES. The projector (`emit-shadcn.ts`) renders a fresh copy into a temp dir. Each brand's CSS is loaded
 * into headless Chromium; the ground is drawn opaque on a canvas and the ink composited over it, so `oklch()`, alpha and
 * the `.dark` switch are all the browser's work (`shadcn-browser.ts`). The ratio is WCAG 2's, written in that file.
 *
 * WHERE THE EXPECTATION COMES FROM (docs/34). `PAIRS` is typed here from shadcn's own usage (#2997 §5), never derived
 * from the map. The floor of each pair is the higher of its authored WCAG floor (4.5 text, 3 non-text) and the engine's
 * own `min` for the ink's mapped role in that mode, read from `<brand>.tokens.json`'s `$extensions.prism3`. So a remap to
 * a role with a stronger promise raises the bar, and a remap to a weaker role is still held to WCAG.
 *
 * TEXT IN A FILL'S COLOR (#5876, #5992; owner decisions Q5792.11 and Q5792.12 A, 2026-12-22). shadcn uses `destructive` and
 * `primary` both as a fill and as text, and in dark no one fill clears 4.5 against both a white label and the page (#4279).
 * Q2997.8 A recorded those pairs as known failures. Both web themes now point Tailwind's `text-primary` and
 * `text-destructive` at Prism3's own text roles instead, so `textUses` draws each stock use from its compiled classes, on
 * every ground it sits on, and nothing is excused.
 *
 * KNOWN FAILURES. `KNOWN` lists a pair the owner accepted, with the decision and the ratio accepted: reported, not failed,
 * while it holds that ratio. One is left, a legacy fixture's placeholder. `KNOWN_PENDING` holds the regression fixture's pair the owner accepted on #4289 (owner decision 2026-11-19
 * A: a legacy fixture, not engine-derived). It is held the same way: to the ratio accepted, printed on every run, STALE
 * once it passes. Each floor is held from both sides (#4587; owner decision 2026-11-27): a pair below it fails as BELOW
 * ACCEPTED, and the floor itself is compared with the same entry's floor in the base's copy of this file, read from git
 * at the merge base (`baseFloors`, the ladder `shadcn-vars.ts` uses). A floor edited down fails as FLOOR LOWERED; a new
 * entry more than 0.01 below its measured ratio fails as SLACK; a pair that improved under an unchanged floor passes
 * with a WARNING line to record the new ratio as its floor. No base, or a base copy it cannot read, CANNOT RUN.
 *
 * MUTATION: map `muted-foreground` → `color.icon.tertiary` and this fails `prism3 light: muted-foreground on muted 3.17 <
 * 4.5` by name. Drop `text-color-primary` from `TAILWIND_TEXT_COLORS` (`projections/tailwind.ts`) and it fails `prism3 dark:
 * link button on background 3.93 < 4.5` by name, and `vivid light: link button on background 4.39 < 4.5`; drop
 * `text-color-destructive` and it fails `prism3 dark: base-nova menu Delete, highlighted on popover 2.88 < 4.5` by name.
 * Give a light-only theme no `.dark` text colors (`LIGHT_ONLY_DARK`) and it fails `light-only theme in a project's own dark:
 * error text painted …, not the project's …`; let its Button rule reach `.dark` and the destructive button fails there too.
 * Drop the `SHADCN_TINTED_DESTRUCTIVE` rule from `shadcnBaseCss` (`web-themes.ts`) and it fails `prism3 light: base-nova
 * destructive button, fill at rest painted rgb(…), not fill.rest` by name; drop its `SHADCN_RADIO` rule and it fails
 * `prism3 dark: new-york-v4 radio, the dot's edge painted rgb(…), not its fill`; drop `.focus-visible:ring-destructive/20` from
 * `SHADCN_RING_FORMS` and it fails `prism3 light: ring/50 destructive on background 1.31 < 3`. Change nova's `h-8` in the
 * README's size table and it fails `README SIZES base-nova: "Button height, default size" …` by name.
 * Darken ref-legacy's light `muted` and it fails `ref-legacy light: muted-foreground on muted … — BELOW ACCEPTED 3.77` by name.
 * Delete the ring rule from `shadcnBaseCss` (`web-themes.ts`) and it fails `<brand> <mode>: ring/50 <form> on
 * background … < 3` by name, for every form in every brand; drop one form from `SHADCN_RING_FORMS` and it fails that
 * form's rows alone (`prism3 light: ring/50 slider on background 2.81 < 3`). Delete the primary hover rule and it fails
 * `prism3 light: base-nova default button, label hovered 3.38 < 4.5` by name; delete the invalid ring rule and it fails `prism3
 * light: invalid field, focus ring on background 1.31 < 3`, or its dark twin and it fails `prism3 dark: invalid field, focus ring
 * against its resting ring on background 2.49 < 3`. Lower `KNOWN`'s floor in a commit (4.22 → 4.00) and its `lowered.from` to a number the base never held, and it fails `ref-legacy dark: muted-foreground on input/30 over background … —
 * FLOOR LOWERED KNOWN: floor 4, the base's floor …` by name (#4587); `test.ts` holds `judgeBelowFloor`'s other arms. Run it with no base ref (`GITHUB_BASE_REF`
 * naming a branch that does not exist) and it fails `no base ref — the floor-against-base arm CANNOT RUN …`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emitShadcn, handoffBrands, parseEmittedColor, shadcnCss, shadcnRegistryItem } from './emit-shadcn.ts';
import { brandTheme } from './theme.ts';
import { buildTree } from './tree.ts';
import { webThemeHandoff } from './web-themes.ts';
import { SHADCN_COLOR_VARS } from './projections/shadcn.ts';
import { readClasses, type ShadcnClasses } from './shadcn-classes.ts';
import { floor2, openShadcnPage, wcagRatio, type RingProbe, type Rgba } from './shadcn-browser.ts';
import { isEntry } from './entry-point';
import { comparisonBase, mergeGroupBase } from './comparison-base.ts';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(here, 'out');

/** A pinned style of the current family, against the older `new-york-v4`. */
const NOVA = /-nova$/;

type Kind = 'text' | 'non-text';
/** [ink, ground, kind], typed from shadcn's usage (#2997 §5), never derived from the map. */
export const PAIRS: ReadonlyArray<readonly [string, string, Kind]> = [
  ['foreground', 'background', 'text'],
  ['card-foreground', 'card', 'text'],
  ['popover-foreground', 'popover', 'text'],
  ['muted-foreground', 'popover', 'text'], // the Select label and a menu item's shortcut
  ['ring', 'popover', 'non-text'],
  ['input', 'popover', 'non-text'], // a field inside a popover
  ['primary-foreground', 'primary', 'text'],
  ['secondary-foreground', 'secondary', 'text'],
  ['muted-foreground', 'muted', 'text'],
  ['muted-foreground', 'background', 'text'],
  ['muted-foreground', 'card', 'text'],
  ['accent-foreground', 'accent', 'text'],
  ['destructive-foreground', 'destructive', 'text'],
  ['sidebar-foreground', 'sidebar', 'text'],
  ['sidebar-primary-foreground', 'sidebar-primary', 'text'],
  ['sidebar-accent-foreground', 'sidebar-accent', 'text'],
  ['ring', 'background', 'non-text'],
  ['ring', 'card', 'non-text'],
  ['ring', 'muted', 'non-text'],
  ['ring', 'sidebar', 'non-text'],
  ['input', 'background', 'non-text'],
  ['input', 'card', 'non-text'],
  ...[1, 2, 3, 4, 5].flatMap((n): Array<readonly [string, string, Kind]> => [[`chart-${n}`, 'background', 'non-text'], [`chart-${n}`, 'card', 'non-text']]),
];
const WCAG: Record<Kind, number> = { 'text': 4.5, 'non-text': 3 };

/**
 * FADED PAIRS (#4386, #4387, #4388; owner decision 2026-11-24 on #4386, A for the ring, C for the rest). Stock
 * classes draw a theme color at an alpha, so `PAIRS` alone measures them at a strength no component renders. Each is
 * measured here at its class's alpha:
 *   · `ring/50 <form>` — the box-shadow focus ring, in each `ring-ring/50` form stock shadcn/ui uses (`RING_PROBES`):
 *     `focus-visible:` (Button, Input, Select and most controls), the Slider thumb, the Calendar's `has-focus:` and its
 *     focused day, the Input OTP's active slot, `focus-within:` (Combobox, Attachment), the Input Group and Bubble.
 *     Its ink is not typed here: it is the `--tw-ring-color` Chromium computes on the probe in its focused or active
 *     state, under `STOCK_UTILITIES` plus the emitted registry item's own `css`. So each row measures whatever the
 *     registry item's rule (`emit-shadcn.ts`, decision A, extended to every form on #4575) actually does to that form,
 *     and dropping a form from the rule fails that form's rows here. An invalid field has rows of its own (`INVALID_PROBES`).
 *     The forms are the ones pinned per style in `schema/shadcn-classes.json` (#5989), and `uncoveredRings` fails by name
 *     on a pinned form no probe carries. The destructive Button and Badge fade `ring-destructive` instead (#5988).
 *   · `muted-foreground` on `input/30` over `background` — the dark field's placeholder over `dark:bg-input/30`, so dark
 *     only (decision C, `KNOWN`).
 * The ink's floor is read for the role of the variable named in `role`, as for `PAIRS`.
 */
type Mode = 'light' | 'dark';
export type Faded = { ink: string; ground: string; kind: Kind; role: string; modes: readonly Mode[];
  inkCss: string; groundCss: string; under?: string };
/** One probe per stock form of a faded focus ring: markup carrying the component's own focus classes, what to focus, and
 *  where the ring is read. Both styles' forms are here; `uncoveredRings` holds them against the pinned classes. */
export const RING_PROBES: Readonly<Record<string, RingProbe>> = {
  'focus-visible': { html: '<button id="p" class="focus-visible:ring-ring/50 focus-visible:ring-[3px]">x</button>', focus: '#p', read: '#p' },
  'slider': { html: '<span id="p" tabindex="0" class="ring-ring/50 hover:ring-4 focus-visible:ring-4"></span>', focus: '#p', read: '#p' },
  'calendar': { html: '<div id="p" class="has-focus:ring-[3px] has-focus:ring-ring/50"><input id="f"></div>', focus: '#f', read: '#p' },
  'calendar-day': { html: '<div class="group/day" data-focused="true"><button id="p" class="group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-ring/50">5</button></div>', read: '#p' },
  'otp-slot': { html: '<div id="p" data-active="true" class="data-[active=true]:ring-[3px] data-[active=true]:ring-ring/50">1</div>', read: '#p' },
  'focus-within': { html: '<div id="p" class="focus-within:ring-[3px] focus-within:ring-ring/50"><input id="f"></div>', focus: '#f', read: '#p' },
  'input-group': { html: '<div id="p" class="has-[[data-slot=input-group-control]:focus-visible]:ring-[3px] has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50"><input id="f" data-slot="input-group-control"></div>', focus: '#f', read: '#p' },
  'bubble': { html: '<a id="p" href="#x" class="[button,a]:focus-visible:ring-3 [button,a]:focus-visible:ring-ring/50">x</a>', focus: '#p', read: '#p' },
  // The forms the nova styles added (#5989).
  'choice-card': { html: '<label id="p" class="has-[>[data-slot=field]]:has-[:focus-visible]:ring-3 has-[>[data-slot=field]]:has-[:focus-visible]:ring-ring/50"><div data-slot="field"><input id="f"></div></label>', focus: '#f', read: '#p' },
  'input-group nova': { html: '<div id="p" class="has-[[data-slot=input-group-control]:focus-visible]:[&:not(:has([popover]_[data-slot=input-group-control]:focus-visible))]:ring-ring/50"><input id="f" data-slot="input-group-control"></div>', focus: '#f', read: '#p' },
  'code-block': { html: '<div id="p" class="has-[>[data-slot=code-block-content]:focus-visible]:ring-ring/50"><div id="f" tabindex="0" data-slot="code-block-content">x</div></div>', focus: '#f', read: '#p' },
  'questionnaire': { html: '<label id="p" class="has-[>input:focus-visible]:ring-ring/50"><input id="f"></label>', focus: '#f', read: '#p' },
  'trace': { html: '<div class="*:has-[>[data-slot=trace-line]]:focus-visible:ring-ring/50"><button id="p"><span data-slot="trace-line">x</span></button></div>', focus: '#p', read: '#p' },
  // The destructive Button and Badge, every style (#5988): `cn` leaves them no `ring-ring/50`.
  'destructive': { html: '<button id="p" class="focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40">x</button>', focus: '#p', read: '#p' },
};
/** The alpha each probe's stock classes paint its ring at: the premise that the rule has something to undo. */
const STOCK_ALPHA = (form: string, mode: Mode): number => (form === 'destructive' ? { light: 0.2, dark: 0.4 }[mode] : 0.5);
/** The faded focus rings a style's components carry that no probe above draws: `UNPROBED RING <style> <class> (<components>)`.
 *  A class for an invalid field is `uncoveredInvalid`'s. */
export const uncoveredRings = (pin: ShadcnClasses, probes: Readonly<Record<string, RingProbe>> = RING_PROBES): string[] => {
  const drawn = new Set(Object.values(probes).flatMap((p) => [...p.html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(/\s+/))));
  return Object.entries(pin.styles).flatMap(([style, { tokens }]) => Object.entries(tokens)
    .filter(([t]) => /(?:^|:)ring-(?:ring|destructive)\/\d+$/.test(t) && !/invalid/.test(t) && !drawn.has(t))
    .map(([t, used]) => `UNPROBED RING ${style} ${t} (${used.join(', ')}) — add its probe to RING_PROBES and its selector to SHADCN_RING_FORMS`));
};
/**
 * INVALID FIELDS (#6164; owner decision 2026-12-27 A). At rest a field with an error keeps stock's faint `destructive` ring,
 * 20% in light and 40% in dark. When you are in it the ring is red at full strength: 3:1 on every ground, and 3:1 from the
 * resting ring over the same ground, which is what makes focus visible in nova, where the field wears that ring at rest.
 * An `unringed` one wears no invalid ring at rest.
 */
type InvalidProbe = RingProbe & { unringed?: true };
const OTP_SLOT = '<div id="p" data-active="true" aria-invalid="true" class="data-[active=true]:ring-ring/50 data-[active=true]:aria-invalid:ring-destructive/20 dark:data-[active=true]:aria-invalid:ring-destructive/40">1</div>';
export const INVALID_PROBES: Readonly<Record<string, InvalidProbe>> = {
  'field': { html: '<input id="p" aria-invalid="true" class="focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40">', focus: '#p', read: '#p' },
  'checkbox': { html: '<button id="p" role="checkbox" aria-invalid="true" class="focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40"></button>', focus: '#p', read: '#p' },
  'Combobox': { html: '<div id="p" class="focus-within:ring-ring/50 has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:ring-destructive/40"><input id="f" aria-invalid="true"></div>', focus: '#f', read: '#p' },
  'Input Group new-york-v4': { html: '<div id="p" class="has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40"><input id="f" data-slot="input-group-control" aria-invalid="true"></div>', focus: '#f', read: '#p' },
  'Input Group nova': { html: '<div id="p" class="has-[[data-slot=input-group-control]:focus-visible]:[&:not(:has([popover]_[data-slot=input-group-control]:focus-visible))]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-destructive/20 dark:has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-destructive/40"><input id="f" data-slot="input-group-control" aria-invalid="true"></div>', focus: '#f', read: '#p' },
  'Switch new-york-v4': { html: '<button id="p" role="switch" aria-invalid="true" class="focus-visible:ring-ring/50"></button>', focus: '#p', read: '#p', unringed: true },
  'Input OTP slot': { html: OTP_SLOT, read: '#p', unringed: true },
  'Field drawn as a card': { html: '<label id="p" class="has-[>[data-slot=field]]:has-[:focus-visible]:ring-ring/50"><div data-slot="field"><input id="f" aria-invalid="true"></div></label>', focus: '#f', read: '#p', unringed: true },
  'Questionnaire choice': { html: '<label id="p" class="has-[>input:focus-visible]:ring-ring/50"><input id="f" aria-invalid="true"></label>', focus: '#f', read: '#p', unringed: true },
};
/** An invalid ring class a style's components carry that no probe above draws, by name. */
export const uncoveredInvalid = (pin: ShadcnClasses, probes: Readonly<Record<string, RingProbe>> = INVALID_PROBES): string[] => {
  const drawn = new Set(Object.values(probes).flatMap((p) => [...p.html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(/\s+/))));
  return Object.entries(pin.styles).flatMap(([style, { tokens }]) => Object.entries(tokens)
    .filter(([t]) => /invalid.*:ring-destructive\/\d+$/.test(t) && !drawn.has(t))
    .map(([t, used]) => `UNPROBED INVALID RING ${style} ${t} (${used.join(', ')}) — add its probe to INVALID_PROBES and its selector to SHADCN_INVALID_RING_FORMS`));
};
export const FADED: readonly Faded[] = [
  ...Object.keys(RING_PROBES).flatMap((form) => ['background', 'card', 'muted', 'sidebar'].map((g): Faded => ({ ink: `ring/50 ${form}`,
    ground: g, kind: 'non-text', role: 'ring', modes: ['light', 'dark'], inkCss: `ring:${form}`, groundCss: `var(--${g})` }))),
  { ink: 'muted-foreground', ground: 'input/30 over background', kind: 'text', role: 'muted-foreground', modes: ['dark'],
    inkCss: 'var(--muted-foreground)', groundCss: 'color-mix(in oklab, var(--input) 30%, transparent)', under: 'var(--background)' },
];

/**
 * STOCK CSS (#5989). The classes the probes and the pinned components carry, compiled by the workspace's stock Tailwind
 * (the version `@prism3/tokens` pins) under the scaffold's own dark variant and color keys. So the premise, the layer
 * order and the selector of every class are Tailwind's, and never retyped here. Loaded at run time, as Playwright is:
 * the engine package still declares no dependency. `theme` is the registry item's `cssVars.theme`, merged over the
 * scaffold's keys as `shadcn add` merges it.
 */
export const stockCss = async (html: readonly string[], theme: Readonly<Record<string, string>> = {}): Promise<string> => {
  const classes = [...new Set(html.flatMap((h) => [...h.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(/\s+/))).filter(Boolean))];
  const { compile } = await import('tailwindcss');
  const index = createRequire(import.meta.url).resolve('tailwindcss/index.css');
  const keys = { ...Object.fromEntries(Object.keys(SHADCN_COLOR_VARS).map((k) => [`color-${k}`, `var(--${k})`])), ...theme };
  const rows = Object.entries(keys).map(([k, v]) => `--${k}: ${v};`).join(' ');
  const { build } = await compile(`@import "tailwindcss";\n@custom-variant dark (&:is(.dark *));\n@theme inline { ${rows} }`,
    { base: dirname(index), loadStylesheet: async () => ({ path: index, base: dirname(index), content: readFileSync(index, 'utf8') }) });
  return build(classes);
};

/**
 * TEXT IN A FILL'S COLOR (#5876, #5992): each stock use of `text-destructive` and `text-primary`, on each ground it sits on.
 * `html` holds the use as its component writes it, `#p` where the text is read; `own` is a tint the element draws under its
 * text; `role` the Prism3 text role it must paint. The button and badge come from the pinned classes, so a style's own string is what is measured.
 */
type TextUse = { html: string; grounds: readonly string[]; state?: 'focus'; own?: true; role?: string };
const MENU_ITEM = 'data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20';
const PAGE_GROUNDS = ['background', 'card', 'popover'] as const;
export const textUses = (pin: ShadcnClasses): Readonly<Record<string, TextUse>> => ({
  'error text': { html: '<p id="p" class="text-destructive">x</p>', grounds: PAGE_GROUNDS, role: 'color.text.danger' },
  'invalid field label': { html: '<div data-invalid="true" class="data-[invalid=true]:text-destructive"><label id="p">x</label></div>', grounds: PAGE_GROUNDS },
  'text link': { html: '<a id="p" href="#x" class="text-primary">x</a>', grounds: PAGE_GROUNDS, role: 'color.text.link.rest' },
  'link button': { html: `<button id="p" class="${pin.styles[pin.defaultStyle]!.button.variant.link}">x</button>`, grounds: PAGE_GROUNDS },
  'Alert description': { html: '<div class="*:data-[slot=alert-description]:text-destructive/90"><div id="p" data-slot="alert-description">x</div></div>', grounds: ['card'] },
  'menu Delete': { html: `<div id="p" tabindex="-1" data-variant="destructive" class="${MENU_ITEM}">x</div>`, grounds: ['popover'] },
  'menu Delete, highlighted': { html: `<div id="p" tabindex="-1" data-variant="destructive" class="${MENU_ITEM}">x</div>`, grounds: ['popover'], state: 'focus', own: true },
  ...Object.fromEntries(Object.entries(pin.styles).filter(([style]) => NOVA.test(style)).map(([style, c]): [string, TextUse] =>
    [`${style} destructive badge`, { html: `<span id="p" class="${c.badge.variant.destructive}">x</span>`, grounds: ['background', 'card'], own: true }])),
});

/** `new-york-v4`'s radio, whose `text-primary` strokes the edge of a `fill-primary` dot: it must stay `--primary` (#5876). */
export const RADIO_PROBE = '<button id="p" role="radio" class="text-primary">x</button>';

/**
 * THE SOLID BUTTONS (#5988, #6071; owner decision 2026-12-27 A), drawn from each pinned style's own class attribute with the
 * registry item's `css` applied: the default and the destructive Button of every style. Each label holds 4.5:1 at rest and
 * hovered on every ground. The hovered fill is held to the emitted role, so a fade, or a rule that reached the Button with
 * another color, fails by name: `fill.hover` wherever that role carries the label at 4.5:1, by this file's own ratio, and
 * `fill.rest` where it doesn't, which no committed brand may need (`KEEPS ITS REST FILL`).
 *   · nova's destructive Button is also held at rest: solid, as Prism3's destructive button is, with a 3:1 focus border.
 *   · Every other one is stock's at rest, and `UNCHANGED` holds it to what stock paints there.
 */
export const buttonHtml = (classes: string): string => `<button id="p" class="${classes}">Delete</button>`;

/**
 * THE README'S SIZES (#5989). "The shadcn/ui theme" in `apps/studio/README.md` gives the Button's height and corner per
 * style, and the skills send people there. Each is a class in the pin, so the section must carry every style's classes in
 * the row and the column that style has: `README SIZES …` names what is missing.
 */
const SPACING_PX = 4; // one Tailwind spacing step at a 16px root
export const readmeSizes = (pin: ShadcnClasses, readme: string): string[] => {
  const table = readme.slice(readme.indexOf('### The shadcn/ui theme')).split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|').map((c) => c.trim()));
  const cell = (row: string, column: number): string => table.find((r) => r[1] === row)?.[column] ?? '';
  const out: string[] = [];
  if (!table.some((r) => r[1] === 'Component' && r[2]?.startsWith('nova') && r[3] === '`new-york-v4`')) out.push('README SIZES: no table with a nova column and a `new-york-v4` column');
  for (const [style, c] of Object.entries(pin.styles)) {
    const column = NOVA.test(style) ? 2 : 3;
    const cls = (size: string, re: RegExp): string => re.exec(c.button.size[size] ?? '')?.[1] ?? '(none)';
    const px = (h: string): string => `${Number(h.slice(2)) * SPACING_PX}px (\`${h}\`)`;
    const corner = /(?:^| )(rounded-\w+)(?: |$)/.exec(c.button.variant.default!)?.[1];
    const height = /(?:^| )(h-\d+)(?: |$)/;
    for (const [row, want] of [['Button height, default size', px(cls('default', height))], ['Button height, `sm` and `lg`', px(cls('sm', height))],
      ['Button height, `sm` and `lg`', px(cls('lg', height))], ['Button and Input corner', `\`${corner}\``]] as const) {
      if (!cell(row, column).includes(want)) out.push(`README SIZES ${style}: "${row}" reads "${cell(row, column)}", and the pinned class is ${want}`);
    }
  }
  return out;
};

/** A registry item's `css` object as CSS text, the way shadcn writes it into a project's stylesheet. `@apply` is
 *  Tailwind's, not CSS, and is dropped: Chromium would ignore it anyway. */
export const registryCssText = (o: Readonly<Record<string, unknown>>): string => Object.entries(o).map(([k, v]) => {
  if (typeof v === 'string') return `${k}: ${v};`;
  if (k.startsWith('@apply')) return '';
  return `${k} { ${registryCssText(v as Record<string, unknown>)} }`;
}).filter(Boolean).join('\n');

/**
 * Owner decision 2026-11-24 C (on #4386): the faded placeholder of #4388 (`FADED`), recorded rather than overridden in the
 * theme. The text pairs of Q2997.8 A and #4387 were here too until #5876 gave them readable colors. Keyed `<brand> <mode>: <ink> on <ground>`, as
 * `KNOWN_PENDING` is, each with the ratio the owner accepted: the value measured when the decision was built, floored to
 * two places. A known pair that falls BELOW its accepted floor fails by name, so the entry mutes the pair the owner saw,
 * not any ratio on any brand forever (docs/34, a gate with no memory). An entry whose pair now passes, or whose brand is
 * gone, fails as STALE. The floors are written here by hand from that measurement, never read back from a run.
 *
 * `lowered` records a floor the OWNER lowered (#5205, owner decision 2, 2026-12-09): the base's floor it replaces, and
 * the decision. A floor below the base's passes the FLOOR LOWERED arm only when `lowered.from` is exactly the base's floor
 * for that key, so the record names the one step the owner accepted: lowered again, or lowered from a number the base
 * never held, it fails as before. BELOW ACCEPTED still holds the new floor from underneath.
 */
export type Accepted = { floor: number; why: string; lowered?: { from: number; decision: string } };
export const KNOWN: Readonly<Record<string, Accepted>> = {
  'ref-legacy dark: muted-foreground on input/30 over background': { floor: 4.22, why: "Owner decisions 2026-11-24 C (#4388) and 2026-12-26 Q6283.2 A — the stock field's placeholder on `dark:bg-input/30`; recorded, not overridden", lowered: { from: 4.48, decision: 'Owner decision 2026-12-26 Q6283.2 A (#6632): the lighter dark field edge (#6283) lightens the fill; this pair only' } },
};
/**
 * The regression fixture's pair, raised on #4289 and accepted there (owner decision 2026-11-19 A), kept here as the owner
 * said. Same key and shape as `KNOWN`; the floor is the 3.77 the owner saw, written by hand. Printed on every run.
 */
export const KNOWN_PENDING: Readonly<Record<string, Accepted>> = {
  'ref-legacy light: muted-foreground on muted': { floor: 3.77, why: 'Owner decision 2026-11-19 A — legacy fixture, not engine-derived' },
};

/**
 * How a pair under its floor is reported. `known` (a `KNOWN` entry) and `accepted` (a `KNOWN_PENDING` entry) print and
 * pass while the ratio holds its entry's floor; below that floor, or with no entry, the pair is `failing`. `listed` says
 * the key has an entry, which is what the STALE arms read.
 *
 * THE FLOOR AGAINST THE BASE (#4587; owner decision 2026-11-27). An entry's floor is the ratio the owner accepted, so an
 * edit that lowers it widens what was accepted: 3.97 to 3.00 passed on every run, and the pair could then fall to 3.00
 * with nothing failing. The measured ratio alone cannot tell that edit from a pair that improved under an unchanged
 * floor, so the floor is compared with the SAME entry's floor in the base's copy of this file (`base`, read from git by
 * `baseFloors`, a record this gate never writes):
 *   · lower than the base's floor → `failing`, `FLOOR LOWERED KNOWN|PENDING`, whatever the measured ratio, unless the
 *     entry's `lowered.from` is exactly the base's floor: the owner's recorded lowering (#5205), held by BELOW ACCEPTED.
 *   · no entry at the base (a new entry), and more than `SLACK_MAX` below the measured ratio floored to two places →
 *     `failing`, `SLACK KNOWN|PENDING`: a new floor is written from the measurement, not under it.
 *   · at or above the base's floor, and more than `SLACK_MAX` below the measured ratio → it passes with a `warning`: the
 *     pair improved, and the reader should record the new ratio as the floor. Not a failure.
 * The 0.01 allows the last digit of a floored ratio to move with the renderer. Compared in whole hundredths, so floating
 * point cannot make 3.97 - 3.96 more than one step. `base` defaults to empty, where every entry is new: the strictest
 * reading, never a pass for want of a base.
 */
export const SLACK_MAX = 0.01;
const cents = (n: number): number => Math.round(n * 100);
export const judgeBelowFloor = (key: string, r: number, known: Readonly<Record<string, Accepted>> = KNOWN,
  pending: Readonly<Record<string, Accepted>> = KNOWN_PENDING, base: Readonly<Record<string, number>> = {}):
  { verdict: 'known' | 'accepted' | 'failing'; note: string; listed: boolean; warning?: string } => {
  const k = known[key], entry = k ?? pending[key];
  if (!entry) return { verdict: 'failing', note: '', listed: false };
  if (r < entry.floor) return { verdict: 'failing', note: ` — BELOW ACCEPTED ${entry.floor} (${entry.why})`, listed: true };
  const table = k ? 'KNOWN' : 'PENDING', was = base[key], held = floor2(r);
  if (was !== undefined && cents(entry.floor) < cents(was) && !(entry.lowered && cents(entry.lowered.from) === cents(was))) {
    return { verdict: 'failing', note: ` — FLOOR LOWERED ${table}: floor ${entry.floor}, the base's floor ${was}, so the pair could fall to ${entry.floor} unseen. Put ${was} back`, listed: true };
  }
  const slack = cents(held) - cents(entry.floor) > cents(SLACK_MAX);
  if (slack && was === undefined) {
    return { verdict: 'failing', note: ` — SLACK ${table}: a new entry, measured ${held}, floor ${entry.floor}, so the pair could fall to ${entry.floor} unseen. Write ${held} as its floor`, listed: true };
  }
  const warning = slack ? `WARNING ${key}: measured ${held}, floor ${entry.floor} — the pair improved; record ${held} as its floor in ${k ? 'KNOWN' : 'KNOWN_PENDING'}` : undefined;
  return { verdict: k ? 'known' : 'accepted', note: k ? '' : ` — ${entry.why}`, listed: true, ...(warning ? { warning } : {}) };
};

/**
 * The floors a copy of this file declares, by key, from both tables: the record `judgeBelowFloor` compares against.
 * Read from source text, because the base's copy is a blob in git, not a module. Null when either table's literal is
 * not found, which the gate reports as CANNOT RUN rather than as a base with no entries. The gate also parses its own
 * source and requires the result to equal `KNOWN` and `KNOWN_PENDING` as evaluated, so a parser that drifted from the
 * file's shape fails here by name instead of reading every entry as new or as unchanged.
 */
export const parseFloors = (src: string): Record<string, number> | null => {
  const out: Record<string, number> = {};
  for (const name of ['KNOWN', 'KNOWN_PENDING']) {
    const m = new RegExp(`export const ${name}: Readonly<Record<string, Accepted>> = \\{\\n([\\s\\S]*?)\\n\\};`).exec(src);
    if (!m) return null;
    for (const line of m[1]!.split('\n')) {
      const e = /^\s*'([^']+)':\s*\{\s*floor:\s*([0-9.]+)\s*,/.exec(line);
      if (e) out[e[1]!] = Number(e[2]);
    }
  }
  return out;
};

const REPO = resolve(here, '..', '..');
const SELF = 'packages/engine/lint-shadcn-contrast.ts';
const git = (...args: string[]): { ok: boolean; out: string; err: string } => {
  const r = spawnSync('git', ['-C', REPO, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: r.stdout ?? '', err: (r.stderr ?? '').trim() };
};
const cannotRun = (lines: string[]): never => {
  console.error(`✗ shadcn contrast: ${lines[0]}`);
  for (const l of lines.slice(1)) console.error(l);
  process.exit(1);
};
/**
 * The base's floors, by the ladder `shadcn-vars.ts` and `lint-contract-version.ts` use: in a merge-group run the
 * group's parent (`MERGE_GROUP_BASE_SHA`, `mergeGroupBase`, #4106), authoritative, with no fallback when it is lost; on
 * a pull request `origin/<GITHUB_BASE_REF>`, fetched again in CI because the checkout's copy is as old as the run's
 * start; otherwise `origin/main`, then `main`. Then the merge base with it, or HEAD's first parent on the base branch
 * itself (`comparisonBase`, #2556). The studio job checks out with `fetch-depth: 0`; under a shallow clone the merge
 * base does not resolve and this CANNOT RUN. A base whose copy of this file is absent reads as no entries (every entry
 * new, the strictest reading); a copy whose tables cannot be parsed CANNOT RUN. It never passes over no base.
 */
export const baseFloors = (): { floors: Record<string, number>; label: string } => {
  const tried: string[] = [];
  let ref: string | null = null;
  const mg = mergeGroupBase(git);
  const prRef = process.env.GITHUB_BASE_REF;
  if (mg) {
    tried.push(mg.tried);
    ref = mg.ref;
  } else if (prRef) {
    const pr = `origin/${prRef}`;
    if (process.env.GITHUB_ACTIONS === 'true') {
      const f = git('fetch', '--no-tags', '--quiet', 'origin', `+refs/heads/${prRef}:refs/remotes/${pr}`);
      if (!f.ok) return cannotRun([`could not refresh ${pr} from origin — the floor-against-base arm CANNOT RUN against the current base (#4587).`, `    ${f.err || '(git printed nothing)'}`]);
    }
    const r = git('rev-parse', '--verify', '--quiet', `${pr}^{commit}`);
    tried.push(`${pr} (GITHUB_BASE_REF, authoritative) — ${r.ok ? 'resolves' : 'does not resolve'}`);
    if (r.ok) ref = pr;
  } else {
    for (const c of ['origin/main', 'main']) {
      const r = git('rev-parse', '--verify', '--quiet', `${c}^{commit}`);
      tried.push(`${c} — ${r.ok ? 'resolves' : 'does not resolve'}`);
      if (r.ok) { ref = c; break; }
    }
  }
  if (!ref) return cannotRun(['no base ref — the floor-against-base arm CANNOT RUN, which is not the same as no floor lowered (#4587).', `    tried: ${tried.join(' · ')}`, '  Locally, `git fetch origin main`.']);
  const mb = git('merge-base', 'HEAD', ref);
  if (!mb.ok || !mb.out.trim()) return cannotRun([`no merge base between HEAD and ${ref} — the floor-against-base arm CANNOT RUN (#4587).`, '  A shallow clone is the usual cause: `git fetch --unshallow`.']);
  const { base, label } = comparisonBase(git, mb.out.trim(), cannotRun);
  const where = `${base.slice(0, 8)} (${mg ? 'merge group' : ref}, ${label})`;
  if (!git('cat-file', '-e', `${base}:${SELF}`).ok) return { floors: {}, label: `${where}: no copy of this gate there, so every entry is new` };
  const shown = git('show', `${base}:${SELF}`);
  if (!shown.ok) return cannotRun([`could not read ${SELF} at ${where} — the floor-against-base arm CANNOT RUN (#4587).`, `    ${shown.err || '(git printed nothing)'}`]);
  const floors = parseFloors(shown.out);
  if (!floors) return cannotRun([`the base's ${SELF} at ${where} declares no KNOWN or KNOWN_PENDING table this gate can read — the floor-against-base arm CANNOT RUN (#4587).`]);
  return { floors, label: where };
};

/** #5992: brands no committed example stands in for, built in memory and measured beside them: a hot pink primary, whose
 *  button takes a black label and whose fill is 4.39:1 as text on the page in light, a yellow and a near-black. `own-hover`
 *  (#6071) sets a pale hover color of its own, which its white label can't be read on, so its button keeps its rest fill. `red`
 *  has a pale red delete button with a dark label in dark, where the older style's label is stock's white. */
const MADE_UP: Readonly<Record<string, { l: number; c: number; h: number }>> = {
  vivid: { l: 0.62, c: 0.27, h: 350 }, bright: { l: 0.88, c: 0.18, h: 98 }, deep: { l: 0.24, c: 0.06, h: 265 }, 'own-hover': { l: 0.45, c: 0.15, h: 265 }, red: { l: 0.55, c: 0.2, h: 25 },
};
const PALE_HOVER = { 'interactive.primary.fill.hover': { palette: 'primary', step: '300' } };

/** The engine's own floor for `role` in `mode`, from the brand's full tree. */
const engineMin = (tree: Record<string, unknown>, role: string, mode: string): number => {
  let node: unknown = tree;
  for (const k of role.split('.')) node = node && typeof node === 'object' ? (node as Record<string, unknown>)[k] : undefined;
  const ext = ((node as { $extensions?: { prism3?: Ext } } | undefined)?.$extensions?.prism3) ?? {};
  const m = mode === 'light' ? ext.min : ext.modes?.[mode]?.min;
  return typeof m === 'number' ? m : 0;
};

type RegistryItem = { cssVars?: { theme?: Record<string, string>; light?: Record<string, string>; dark?: Record<string, string> }; css?: Record<string, unknown> };

/** The dark colors these checks read, as `npx shadcn init` writes them into a new nova project (CLI 4.24.1). */
const PROJECT_DARK = '.dark { --background: oklch(0.145 0 0); --primary: oklch(0.922 0 0); --destructive: oklch(0.704 0.191 22.216); }';

/** The stylesheet of a project `shadcn add` installed `item` in: its theme keys compiled in, its variables in `:root` and
 *  `.dark`, its rules after. */
const installedCss = async (markup: readonly string[], item: RegistryItem): Promise<string> => {
  const { theme = {}, light = {}, dark = {} } = item.cssVars ?? {};
  const vars = (sel: string, o: Record<string, string>): string => `${sel} { ${Object.entries(o).map(([k, v]) => `--${k}: ${v};`).join(' ')} }`;
  return [await stockCss(markup, theme), vars(':root', light), vars('.dark', dark), registryCssText(item.css ?? {})].join('\n');
};

/** `role`'s emitted color in `mode` as 8-bit channels, aliases followed in the brand's full tree. */
const hexOf = (tree: Record<string, unknown>, role: string, mode: string): number[] => {
  let path = role;
  for (let hop = 0; hop < 16; hop++) {
    let node: unknown = tree;
    for (const k of path.split('.')) node = node && typeof node === 'object' ? (node as Record<string, unknown>)[k] : undefined;
    const t = node as { $value?: unknown; $extensions?: { prism3?: { modes?: Record<string, { $value?: unknown }> } } } | undefined;
    const v = (mode === 'light' ? undefined : t?.$extensions?.prism3?.modes?.[mode]?.$value) ?? t?.$value;
    const alias = typeof v === 'string' ? /^\{[^.}]+\.([^}]+)\}$/.exec(v) : null;
    if (alias) { path = alias[1]!; continue; }
    const { r, g, b } = parseEmittedColor(v);
    return [r, g, b];
  }
  throw new Error(`${role} (${mode}): alias chain deeper than 16`);
};

if (isEntry(import.meta.url)) {
  // The parser against this file as evaluated: a parser that drifted from the tables' shape would read every base entry
  // as missing (all new) or misread a floor, so it must reproduce KNOWN and KNOWN_PENDING exactly before it reads the base.
  const own = parseFloors(readFileSync(fileURLToPath(import.meta.url), 'utf8'));
  const want = Object.fromEntries([...Object.entries(KNOWN), ...Object.entries(KNOWN_PENDING)].map(([key, a]) => [key, a.floor]));
  if (!own || JSON.stringify(Object.entries(own).sort()) !== JSON.stringify(Object.entries(want).sort()))
    cannotRun(['SELF-CHECK: parseFloors does not read this file\'s own KNOWN and KNOWN_PENDING back exactly — the floor-against-base arm CANNOT RUN (#4587).',
      `    parsed ${own ? Object.keys(own).length : 'nothing'}, evaluated ${Object.keys(want).length}`]);
  const base = baseFloors();
  const tmp = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-shadcn-'));
  process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
  emitShadcn(tmp);
  const failures: string[] = [], known: string[] = [], accepted: string[] = [], warnings: string[] = [];
  const seenPending = new Set<string>(), seenKnown = new Set<string>();
  let measured = 0;
  // #4472: `on` is the `data-brand` an added brand's page is set to, and `modeOf` its own modes. A file's added brands are measured too.
  type Sample = { brand: string; on?: string; modeOf: Record<Mode, string>; tree: Record<string, unknown>; css: string; item: RegistryItem };
  const OWN = { light: 'light', dark: 'dark' };
  const samples: Sample[] = handoffBrands().map((brand) => ({
    brand,
    modeOf: OWN,
    tree: Object.values(JSON.parse(readFileSync(join(OUT, `${brand}.tokens.json`), 'utf8')) as Record<string, Record<string, unknown>>)[0]!,
    css: readFileSync(join(tmp, 'shadcn', `${brand}.css`), 'utf8'),
    item: JSON.parse(readFileSync(join(tmp, 'shadcn', `${brand}.registry-item.json`), 'utf8')) as RegistryItem,
  }));
  for (const s of [...samples]) {
    const map = join(OUT, `${s.brand}.brands.json`);
    if (existsSync(map)) for (const b of (JSON.parse(readFileSync(map, 'utf8')) as Array<{ name: string; modes: Record<Mode, string> }>).slice(1)) samples.push({ ...s, brand: `${s.brand} ${b.name}`, on: b.name, modeOf: b.modes });
  }
  let kept = 0;
  if (!samples.some((s) => s.on === 'brand-b')) failures.push('premise: Brand B is not among the brands measured');
  for (const [brand, primary] of Object.entries(MADE_UP)) {
    const { tree } = buildTree(brandTheme({ id: brand, primary, neutral: { hue: 260, chroma: 0.01 }, ...(brand === 'own-hover' ? { overrides: { light: PALE_HOVER, dark: PALE_HOVER } } : {}) }));
    const h = webThemeHandoff(tree, brand);
    samples.push({ brand, modeOf: OWN, tree: Object.values(tree)[0] as Record<string, unknown>, css: shadcnCss(h), item: shadcnRegistryItem(h) as RegistryItem });
  }
  const pin = readClasses();
  failures.push(...uncoveredRings(pin), ...uncoveredInvalid(pin), ...readmeSizes(pin, readFileSync(join(REPO, 'apps/studio/README.md'), 'utf8')));
  const button = Object.entries(pin.styles).flatMap(([style, c]) => ([['default', 'primary'], ['destructive', 'destructive']] as const)
    .map(([variant, color]) => ({ style, variant, color, html: buttonHtml(c.button.variant[variant]!), redrawn: NOVA.test(style) && variant === 'destructive' })));
  const uses = Object.entries(textUses(pin));
  const markup = [...Object.values(RING_PROBES), ...Object.values(INVALID_PROBES), ...uses.map(([, u]) => u)].map((p) => p.html).concat(button.map((b) => b.html), RADIO_PROBE);
  const STOCK = await stockCss(markup);
  for (const { brand, on, modeOf, tree, css, item } of samples) {
    const page = await openShadcnPage(css, on);
    const withRule = await installedCss(markup, item);
    try {
      for (const mode of ['light', 'dark'] as const) {
        // Each ring form as its stock component renders it: first the stock classes alone (a premise: they must fade the
        // ring, or the form's rows measure nothing), then with the registry item's rule, which is what the rows measure.
        const ring: Record<string, string> = {};
        for (const [form, probe] of Object.entries(RING_PROBES)) {
          const stock = await page.ringColor(mode, STOCK, probe);
          const [a] = await page.read(mode, [stock.value || 'transparent']);
          const want = STOCK_ALPHA(form, mode);
          if (!a || Math.abs(a[3] - want * 255) > 2) failures.push(`${brand} ${mode}: premise — the stock ring/50 ${form} probe painted alpha ${a?.[3]}, not ${want * 100}%`);
          ring[form] = (await page.ringColor(mode, withRule, probe)).value || 'transparent';
        }
        // An invalid field: stock's faint ring at rest, whatever the rules do, and red at full strength when you are in it.
        const RESTING = `color-mix(in oklab, var(--destructive) ${{ light: 20, dark: 40 }[mode]}%, transparent)`;
        for (const [what, probe] of Object.entries(INVALID_PROBES)) {
          const name = `${brand} ${mode}: invalid ${what}`;
          if (!probe.unringed) {
            const [stock, got, want] = await page.read(mode, [(await page.ringColor(mode, STOCK, probe)).value || 'transparent',
              (await page.ringColor(mode, withRule, { html: probe.html, read: probe.read })).value || 'transparent', RESTING]);
            const off = (c: Rgba): boolean => c.some((v, i) => Math.abs(v - want![i]!) > 2);
            if (off(stock!)) failures.push(`${name}: premise — stock painted the ring ${stock!.join(',')} in focus, not the resting ${want!.join(',')}`);
            if (off(got!)) failures.push(`${name} lost its faint resting ring (painted ${got!.join(',')}, not ${want!.join(',')})`);
          }
          const ringed = (await page.ringColor(mode, withRule, probe)).value || 'transparent';
          for (const g of ['background', 'card', 'popover', 'muted', 'sidebar']) {
            const [on, resting] = await page.over(mode, [[ringed, `var(--${g})`], [RESTING, `var(--${g})`]]);
            measured += 2;
            const [r, apart] = [wcagRatio(on!.ink, on!.ground), wcagRatio(on!.ink, resting!.ink)];
            if (r < WCAG['non-text']) failures.push(`${name}, focus ring on ${g} ${floor2(r)} < ${WCAG['non-text']}`);
            if (apart < WCAG['non-text']) failures.push(`${name}, focus ring against its resting ring on ${g} ${floor2(apart)} < ${WCAG['non-text']}`);
            if (!(on!.ink[0] > on!.ink[1] && on!.ink[0] > on!.ink[2])) failures.push(`${name}, focus ring painted rgb(${on!.ink.slice(0, 3).join(', ')}), not a red`);
          }
        }
        /** Whether an opaque painted color is the role's emitted one, within a rounding step. */
        const painted = (got: Rgba, role: string, m: Mode): boolean => { const want = hexOf(tree, role, modeOf[m]); return got.slice(0, 3).every((c, i) => Math.abs(c - want[i]!) <= 1); };
        // Text in a fill's color, as each stock use draws it.
        for (const [use, { html, grounds, state, own, role }] of uses) {
          const d = await page.drawn(mode, withRule, { html, read: '#p' }, state);
          for (const [i, { ink, ground: g }] of (await page.over(mode, grounds.map((x) => (own ? [d.color, d.background, `var(--${x})`] : [d.color, `var(--${x})`]) as [string, string, string?]))).entries()) {
            measured++;
            const r = wcagRatio(ink, g);
            if (r < WCAG.text) failures.push(`${brand} ${mode}: ${use} on ${grounds[i]} ${floor2(r)} < ${WCAG.text}`);
            if (role && !painted(ink, role, mode)) failures.push(`${brand} ${mode}: ${use} painted rgb(${ink.slice(0, 3).join(', ')}), not ${role}`);
          }
        }
        const [dot] = await page.over(mode, [[(await page.drawn(mode, withRule, { html: RADIO_PROBE, read: '#p' })).color, 'var(--background)']]);
        if (!painted(dot!.ink, 'color.interactive.primary.fill.rest', mode)) failures.push(`${brand} ${mode}: new-york-v4 radio, the dot's edge painted rgb(${dot!.ink.slice(0, 3).join(', ')}), not its fill`);
        // The solid Buttons of each pinned style, at rest, hovered and focused.
        const paint = async (css: string, html: string, state?: 'hover' | 'focus') => {
          const d = await page.drawn(mode, css, { html, read: '#p' }, state);
          return page.over(mode, [[d.color, d.background, 'var(--background)'], [d.border, 'var(--background)']]);
        };
        for (const { style, variant, color, html, redrawn } of button) {
          const name = `${brand} ${mode}: ${style} ${variant} button`;
          const need = (what: string, { ink, ground }: { ink: Rgba; ground: Rgba }, floor: number): void => {
            measured++;
            const r = wcagRatio(ink, ground);
            if (r < floor) failures.push(`${name}, ${what} ${floor2(r)} < ${floor}`);
          };
          const holds = (what: string, got: Rgba, role: string): void => {
            if (!painted(got, `color.interactive.${color}.${role}`, mode)) failures.push(`${name}, ${what} painted rgb(${got.slice(0, 3).join(', ')}), not ${role}`);
          };
          const [rest] = await paint(withRule, html), [hover] = await paint(withRule, html, 'hover');
          need('label at rest', rest!, 4.5);
          need('label hovered', hover!, 4.5);
          const of = (r: string): number[] => hexOf(tree, `color.interactive.${color}.${r}`, modeOf[mode]);
          const carries = wcagRatio(of('fill.hover'), of('on-fill')) >= 4.5;
          if (!carries && !(brand in MADE_UP)) failures.push(`${name} KEEPS ITS REST FILL hovered: the brand's own hover fill can't carry the label`);
          if (!carries) kept++;
          holds('fill hovered', hover!.ground, carries ? 'fill.hover' : 'fill.rest');
          if (redrawn) holds('fill at rest', rest!.ground, 'fill.rest');
          else {
            const [stock] = await paint(STOCK, html);
            if (JSON.stringify(stock) !== JSON.stringify(rest)) failures.push(`${name}, UNCHANGED at rest: the rules moved it (${JSON.stringify(stock)} → ${JSON.stringify(rest)})`);
          }
          if (variant === 'destructive') need('focus border', (await paint(withRule, html, 'focus'))[1]!, 3);
        }
        const rows: Array<{ ink: string; ground: string; kind: Kind; role: string; css: readonly [string, string, string?] }> = [
          ...PAIRS.map(([ink, ground, kind]) => ({ ink, ground, kind, role: ink, css: [`var(--${ink})`, `var(--${ground})`] as const })),
          ...FADED.filter((f) => f.modes.includes(mode)).map((f) => ({ ink: f.ink, ground: f.ground, kind: f.kind, role: f.role,
            css: [f.inkCss.startsWith('ring:') ? ring[f.inkCss.slice('ring:'.length)]! : f.inkCss, f.groundCss, ...(f.under ? [f.under] : [])] as [string, string, string?] })),
        ];
        const got = await page.over(mode, rows.map((r) => r.css));
        rows.forEach(({ ink, ground, kind, role: inkVar }, i) => {
          const role = SHADCN_COLOR_VARS[inkVar];
          if (!role) { failures.push(`${brand} ${mode}: ${inkVar} is not a mapped color`); return; }
          const floor = Math.max(WCAG[kind], engineMin(tree, role, modeOf[mode]!));
          const { ink: a, ground: b } = got[i]!;
          if (b[3] !== 255) { failures.push(`${brand} ${mode}: ${ground} did not paint opaque`); return; }
          const r = wcagRatio(a, b);
          measured++;
          if (r >= floor) return;
          const line = `${brand} ${mode}: ${ink} on ${ground} ${floor2(r)} < ${floor}`;
          const key = `${brand} ${mode}: ${ink} on ${ground}`;
          const { verdict, note, listed, warning } = judgeBelowFloor(key, r, KNOWN, KNOWN_PENDING, base.floors);
          if (listed) (KNOWN[key] ? seenKnown : seenPending).add(key);
          if (warning) warnings.push(warning);
          (verdict === 'known' ? known : verdict === 'accepted' ? accepted : failures).push(line + note);
        });
      }
    } finally { await page.close(); }
  }
  if (!kept) failures.push('premise: no measured button has a hover fill its label can\'t sit on, so keeping the rest fill is untested');
  // A BRAND THAT KEEPS ITS EXACT COLOR (#5976, #6071): its Button component and a link drawn with `buttonVariants()`, which has
  // no `data-slot`, wear different fills, and each hovers in its own.
  {
    const { tree } = buildTree(brandTheme({ id: 'exact', primary: '#fff516', neutral: { hue: 260, chroma: 0.01 }, exactBrandColor: true }));
    const h = webThemeHandoff(tree, 'exact'), page = await openShadcnPage(shadcnCss(h));
    const drawn = Object.entries(pin.styles).flatMap(([style, c]) => ([['Button', 'fill.hover'], ['buttonVariants link', 'selected-fill.hover']] as const)
      .map(([what, role]) => ({ name: `${style} ${what}`, role, html: buttonHtml(c.button.variant.default!).replace('<button', what === 'Button' ? '<button data-slot="button"' : '<button') })));
    const css = await installedCss(drawn.map((d) => d.html), shadcnRegistryItem(h) as RegistryItem);
    try {
      for (const mode of ['light', 'dark'] as const) for (const { name, role, html } of drawn) {
        const d = await page.drawn(mode, css, { html, read: '#p' }, 'hover');
        const [{ ink, ground }] = await page.over(mode, [[d.color, d.background, 'var(--background)']]) as [{ ink: Rgba; ground: Rgba }];
        measured++;
        const want = hexOf(Object.values(tree)[0] as Record<string, unknown>, `color.interactive.primary.${role}`, mode), r = wcagRatio(ink, ground);
        if (r < 4.5) failures.push(`exact color ${mode}: ${name}, label hovered ${floor2(r)} < 4.5`);
        if (want.some((c, i) => Math.abs(c - ground[i]!) > 1)) failures.push(`exact color ${mode}: ${name}, fill hovered painted rgb(${ground.slice(0, 3).join(', ')}), not ${role}`);
      }
    } finally { await page.close(); }
  }
  // A LIGHT-ONLY THEME IN A PROJECT WITH ITS OWN DARK (#6079 review): the project keeps its dark colors, so links, error text
  // and the destructive Button must paint there exactly what stock paints with them.
  {
    const h = webThemeHandoff(buildTree(brandTheme({ id: 'light-only', primary: MADE_UP.vivid!, neutral: { hue: 260, chroma: 0.01 }, modes: ['light'] })).tree, 'light-only');
    const page = await openShadcnPage(`${shadcnCss(h)}\n${PROJECT_DARK}`);
    const withRule = `${await installedCss(markup, shadcnRegistryItem(h) as RegistryItem)}\n${PROJECT_DARK}`;
    try {
      const own = uses.filter(([, u]) => u.role).map(([use, u]) => [use, u.html, undefined] as const);
      const buttons = button.flatMap(({ style, variant, html }) => ([undefined, 'hover'] as const).map((state) => [`${style} ${variant} button${state ? ', hovered' : ''}`, html, state] as const));
      for (const [what, html, state] of [...own, ...buttons]) {
        const [stock, got] = [await page.drawn('dark', STOCK, { html, read: '#p' }, state), await page.drawn('dark', withRule, { html, read: '#p' }, state)];
        if (stock.color !== got.color || stock.background !== got.background) failures.push(`light-only theme in a project's own dark: ${what} painted ${got.color} on ${got.background}, not the project's ${stock.color} on ${stock.background}`);
      }
    } finally { await page.close(); }
  }
  for (const k of Object.keys(KNOWN)) if (!seenKnown.has(k)) failures.push(`STALE KNOWN ${k} — it passes now, or its brand is gone; take it out of KNOWN`);
  for (const k of Object.keys(KNOWN_PENDING)) if (!seenPending.has(k)) failures.push(`STALE PENDING ${k} — it passes now, or its brand is gone; take it out of KNOWN_PENDING`);
  for (const k of known) console.log(`  known  ${k}`);
  for (const p of accepted) console.log(`  accepted ${p}`);
  for (const w of warnings) console.log(`  ${w}`);
  console.log(`  floors held against the base at ${base.label}`);
  if (failures.length) {
    console.error(`✗ shadcn contrast: ${failures.length} failure(s)`);
    for (const f of failures) console.error(`    ${f}`);
    console.error('\n  Fix: remap the ink in projections/shadcn.ts to a role that clears the floor. A pair the owner accepts as a');
    console.error('  known failure goes in KNOWN with its decision and the ratio accepted; one below that ratio is a new failure.');
    process.exit(1);
  }
  console.log(`✓ shadcn contrast — ${measured} pairs measured in Chromium over ${samples.length} brands × 2 modes (${Object.keys(MADE_UP).length} made up) (${PAIRS.length} pairs each, plus ${FADED.length} faded by a stock class: ` +
    `${Object.keys(RING_PROBES).length} stock forms of the faded ring with the registry item's rule, every form ${Object.keys(pin.styles).join(', ')} use; each style's default and destructive button, at rest and hovered; ${Object.keys(INVALID_PROBES).length} invalid fields, red at full strength in focus); ${uses.length} stock uses of text in a fill's color; ${known.length} known (owner decision 2026-11-24 C), ${accepted.length} accepted as a legacy fixture (owner decision 2026-11-19 A), 0 failing.`);
}
