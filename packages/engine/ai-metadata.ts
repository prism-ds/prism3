/**
 * Prism3 engine — AI-readable metadata sidecar.
 *
 * Generates an `out/<id>.ai.json` peer to the DTCG `out/<id>.tokens.json`: the
 * agent surface for the SEMANTIC layer, per the practice's schema
 * (knowledge-base 31-color-systems §9 + 00-principles "descriptions = highest-ROI;
 * avoid_when > when_to_use"). Every field is GENERATED — `meaning`/`when_to_use`/
 * `avoid_when` from a deterministic role→intent model, and `sits_on` / `carries` / `tracks` /
 * `contrast_with` / `mode_overrides` reshaped from data the engine already
 * computes (the on-* pairings, the floor contract, the per-mode resolution). The
 * point: contract-true metadata that regenerates, vs the field's hand-authored
 * metadata that rots. Keeps tokens.json DTCG-pure (no non-standard sibling keys).
 *
 * The reader is a MODEL (#1623 sign-off: `.ai.json` is the payload channel of docs/voice-standard.md §4),
 * so the file is built for machine reading: stable keys that are real tree paths, every name in prose
 * backticked and resolvable, facts in structured fields as well as prose, and a versioned JSON Schema
 * (`schema/ai-metadata.schema.json`, `$id` === `AI_METADATA_SCHEMA`) documenting every field.
 */
import { EVEN_EXIT_PRESETS } from './theme-motion';
import { brandIconNames, iconCoverage, withIconFallbacks } from './icon-map';
import { reducedKindOf } from './motion-patterns';
import { Theme, CORE_TIER, BODY_XS_DESCRIPTION } from './theme';
import { contrastOnSurface, resolveAllModes, ResolvedRole, QUIET_STATUS_GROUNDS, liftsInDark } from './modes';
import { composite, contrast, emittedAlpha, floorRatio, hexToRgb } from './color';
import { ICON_SIZE_USE, iconSizeUse, sizeHeightUse } from './scale';

/** One contrast contract. `requirement` is the one place the sidecar carries an RFC 2119 keyword
 *  (#1623 AI/C-1, owner decision: `.ai.json` is the payload channel of `docs/voice-standard.md` §4).
 *  It is BUILT from the entry's own `min` / `token` / `composited_over`, so the `MUST` names exactly the
 *  check a reading agent can run against `tokens.json` — and `lint-voice.ts` refuses a `MUST` anywhere
 *  else in the file, or on a sentence that is not this one. It replaces `avoid_when_level`, which put a
 *  `MUST` on usage sentences no check covered (199 of 219 per brand). */
type Contrast = { token: string; min: string; ratio: number; composited_over?: string | string[]; requirement: string };

/** The large-text-only classification (#1623 AI/C-2 + ELSEWHERE-2, owner decision): an ink whose floor
 *  is below the 4.5:1 body-text floor in some mode is for large text, icons and non-essential text
 *  only. Structured, so an agent can filter on it, and stated in prose as well. */
type UsageLimit = {
  use_for: ('large-text' | 'icons' | 'non-essential-text')[];
  floor: string;
  body_text_floor: string;
  large_text: { min_px: number; bold_min_px: number };
  body_text_alternative?: string;
};

/** The three relation fields that replace `paired_with` (#1623 AI/D-3, owner decision). Two of them are
 *  legibility claims, measured in every mode; the third is not a contrast claim at all.
 *   - `sits_on`: the grounds this ink or edge is placed on (ink → ground).
 *   - `carries`: the main inks placed on this ground (ground → ink), a short list and not the inverse of `sits_on` (#6002).
 *     Every ink it names lists the ground back in its `sits_on`; the emission adds the back-link, so the two agree.
 *   - `tracks`: companion roles used alongside this one (a border and the ink it follows, a field's
 *     border and its placeholder, the surface over a scrim). No contrast is implied — two tracked roles
 *     can be the same color. */
type Relations = { sits_on?: string[]; carries?: string[]; tracks?: string[] };

type AiToken = {
  $description: string;
  meaning: string;
  when_to_use: string;
  avoid_when: string;
  usage_limit?: UsageLimit;
  contrast_with?: Contrast[];
  /** Per mode: the primitive the role resolves to, or — for a TINTED WASH (#1614) — the fill role and the opacity
   *  token it is laid down at, the pair the tree states in `$extensions.prism3.tint` (schema 0.4). */
  mode_overrides: Record<string, string | { color: string; opacity: string }>;
} & Relations;

/** The body-text floor (WCAG 1.4.3) and the large-text thresholds (24px, or 18.67px bold — 18pt / 14pt). */
const BODY_FLOOR = 4.5;
// 14pt is 18.667px (14 × 96 / 72), so the bold threshold rounds UP: 18.66px bold is still below large text (#3555 F7).
const LARGE_TEXT = { min_px: 24, bold_min_px: 18.67 };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const INTENT: Record<string, string> = {
  brand: 'brand identity', success: 'success / positive', warning: 'warning / caution',
  danger: 'destructive / error', info: 'informational',
};
const TIER_N: Record<string, number> = { primary: 1, secondary: 2, tertiary: 3 };
// state → the interaction moment it applies to (makes state variants informative)
const STATE_WHEN: Record<string, string> = { hover: 'on pointer hover', pressed: 'while pressed', focused: 'when keyboard-focused', disabled: 'when disabled / unavailable', selected: 'when selected / active', visited: 'after it has been visited' };
const sc = (state?: string) => (state && STATE_WHEN[state] ? ` ${STATE_WHEN[state]}` : '');
// `meaning` answers "what does this SIGNIFY / what is it for" (vs `$description`,
// which is "what it is"). Semantic signal per intent; structural purpose otherwise.
const SIGNAL: Record<string, string> = {
  brand: 'Brand identity', success: 'Success / positive signaling', warning: 'Warning / caution signaling',
  danger: 'Destructive / error signaling', info: 'Informational signaling',
};
const genMeaning = (group: string, variant: string): string => {
  if (group === 'disabled') return 'Disabled or inactive state';
  if (group === 'field') return 'Form input / field chrome';
  if (group === 'track') return 'Control rail chrome';
  if (variant === 'link') return 'Interactivity / navigation';
  if (variant === 'focus') return 'Keyboard focus indication';
  if (SIGNAL[variant]) return SIGNAL[variant];                                  // intent fill/text/icon/border (incl. danger)
  if (variant.endsWith('-subtle')) { const i = variant.replace('-subtle', ''); return `${SIGNAL[i] ?? cap(i)} (low-emphasis)`; }
  if (variant.startsWith('on-')) { const x = variant.slice(3); return `Legible content on ${(INTENT[x] ?? x)} fills`; }
  if (group === 'background') return 'Page background';
  // #6002: the panel over the scrim is not a card, and its own `avoid_when` says so.
  if (group === 'foreground' && variant === 'raised') return 'Surface for a dialog, menu or other panel that opens over the page';
  if (group === 'foreground' && variant === 'selected') return 'Which option is selected on a track';
  if (group === 'foreground') return 'Surface for cards, panels and other containers';
  if (group === 'text' || group === 'icon') return 'Content hierarchy / reading emphasis';
  if (group === 'border') return 'Separation / structure';
  if (group === 'scrim') return 'Background dimming / modal focus';
  if (group === 'veil') return 'Text legibility over a photograph';
  if (group === 'glass') return 'Frosted band over a photograph';
  return `${cap(group)} role`;
};
/**
 * Glass (#2869, #3073). `glass.surface` is described by `describe`; a brand-added `glass.<name>` (the `glassRoles`
 * lever) is described from its input, and `glass.surface` then points glass on that role's surface at it.
 */
const describeGlass = (variant: string, roles: Theme['glassRoles'], shipped: Described): Described => {
  const added = Object.keys(roles ?? {});
  if (variant === 'surface') {
    if (!added.length) return shipped;
    const list = added.map((n) => `\`glass.${n}\``).join(' or ');
    return { ...shipped, avoid_when: `${shipped.avoid_when} Where this brand made its own glass for the surface underneath, use ${list}.` };
  }
  const g = roles?.[variant];
  if (!g) return shipped;
  const source = g.role ? `\`${g.role}\`'s color` : `\`${g.palette}\``;
  return {
    when_to_use: `A glass fill this brand adds: ${source} at ${g.alpha}%, for a glass band that should read as the surface it sits on, so only the blurred image shows through. Pair it with a background blur of \`blur.glass\`. Text on it uses the page roles, such as \`text.primary\`.`,
    avoid_when: `Do not use for glass over a photograph or a surface it was not made for (use \`glass.surface\`), without the background blur, or as an opaque surface${g.role ? ` (use \`${g.role}\`)` : ''}.`,
    ...(g.role ? { tracks: [g.role] } : {}),
  };
};

// the on-color target an on-* label sits on. Every `on-<x>` is a STATUS FILL since #1140 — `on-inverse`
// is retired, because an inverse surface is a context and `on-` names a ground that gets painted.
const onTarget = (x: string): string => `foreground.${x}`;

/** A role name in backticks — the one shape the sidecar gate reads as a path claim and resolves. */
const q = (role: string) => `\`${role}\``;
const list = (roles: string[]) => roles.length < 2 ? roles.map(q).join('') : `${roles.slice(0, -1).map(q).join(', ')} and ${q(roles[roles.length - 1])}`;

/** The same list for a sentence where any one of them will do: "`a`, `b` or `c`". */
const listOr = (roles: string[]) => list(roles).replace(/ and (?=`[^`]*`$)/, ' or ');

/** The tonal ladder an ink can sit on: the three page tiers and the three surfaces placed on them.
 *  Named in page spelling; on an inverse role the decoration remaps each to its `inverse.` twin. */
const LADDER = ['background.primary', 'background.secondary', 'background.tertiary', 'foreground.primary', 'foreground.secondary', 'foreground.tertiary'];
/** The panel a dialog, menu or popover draws (#6002). An ink is measured on it too, on the page only: it has no inverse twin. */
const RAISED = 'foreground.raised';

/**
 * What `describe` may ask of the resolved data. Every surface or pairing claim in the prose is
 * COMPUTED through this, in every mode, rather than typed — #1623 (AI/A-5, A-8, A-9, A-10) found
 * the typed versions ("on any surface", "control borders", "the darkest permissible ground") false
 * in all four brands, because the engine gates an ink on its floor only and the prose widened that.
 * Names go in and come out in PAGE spelling; `real` maps them onto the role's own ground.
 */
type Ctx = {
  /** #5976: whether the brand's dark page is black, where a dialog or menu sits a step past the card. */
  liftsInDark: boolean;
  /** The stated floor of a role (its light-mode contract), 0 when it has none. */
  min: (role: string) => number;
  /** The modes in which `ink` falls below `min` on `ground`. Empty means it holds in every mode. */
  failing: (ink: string, ground: string, min: number) => string[];
  /** The lowest floor a role carries in any mode, 0 when it has none — the one an agent must design to. */
  floorMin: (role: string) => number;
  /** Whether the brand emits this role (by its full key, `inverse.` prefix included). A sentence that names a
   *  role must name one that exists: an overlay-neutral brand carries the page's selected subtle fill but no
   *  band twin (owner, 2026-09-29). */
  has: (role: string) => boolean;
  /** The ladder surfaces deeper than `ink`'s contrast floor in some mode — farther from the page than the
   *  floor is. Empty for an ink gated on the page itself. Page spelling, like every name here. */
  belowFloor: (ink: string) => string[];
  /** The surfaces an ink on this role's ground is measured on: the ladder, and on the page the raised panel. */
  surfaces: string[];
  /** #6001: the modes in which this surface is see-through, so its color depends on what is behind it. */
  seeThrough: (role: string) => string[];
  /** #6001: the modes in which `ink` on the see-through `tint`, laid over `under`, falls below the pair's own floor, and that floor. */
  failingOver: (ink: string, tint: string, under: string) => { modes: string[]; min: number };
};

/** The large-text-only sentence (AI/C-2), or nothing when the ink's floor meets the body-text floor in
 *  every mode. `alt` is named only when it clears the body-text floor in every mode itself. */
const limitClause = (ctx: Ctx, self: string, alt: string): { text: string; alt?: string } | undefined => {
  const f = ctx.floorMin(self);
  if (!(f > 0 && f < BODY_FLOOR)) return undefined;
  const altFloor = ctx.floorMin(alt);
  const altOk = altFloor >= BODY_FLOOR;
  return {
    text: `Large text (${LARGE_TEXT.min_px}px and up, or ${LARGE_TEXT.bold_min_px}px bold), icons and non-essential text only — ${f}:1 is below the ${BODY_FLOOR}:1 floor for body text${altOk ? `; for body-size text use ${q(alt)} (${altFloor}:1)` : ''}.`,
    ...(altOk ? { alt } : {}),
  };
};

/** "Clears N:1 in every mode on …" — the surface list an ink really holds on, plus where it does not.
 *  `alt` is named for the failing surfaces only when it clears every one of them itself. */
const surfaceClause = (ctx: Ctx, ink: string, min: number, alt?: string): { text: string; ok: string[] } => {
  const ok = ctx.surfaces.filter((s) => ctx.failing(ink, s, min).length === 0);
  const not = ctx.surfaces.filter((s) => !ok.includes(s));
  if (!ok.length) return { text: `Below ${min}:1 on ${list(not)} in at least one mode.`, ok };
  let text = `Clears ${min}:1 in every mode on ${list(ok)}.`;
  if (not.length) {
    const altHolds = alt && not.every((s) => ctx.failing(alt, s, min).length === 0);
    text += ` Below ${min}:1 on ${list(not)} in at least one mode${altHolds ? ` — use ${q(alt!)} there` : ''}.`;
  }
  return { text, ok };
};

/** Q689 A: the contrast floor is the one text promise. A surface deeper than it carries none by design, and a
 *  brand that needs text there moves the floor, which re-derives every floor-gated ink. Measured per role,
 *  so a brand whose floor sits on another tier names its own surfaces; test.ts (Q689) gates both.
 *  #4204 A3: `when_to_use` lists what an ink clears as measured, and some inks clear a surface below the floor. That is
 *  true today and not promised, so the note says exactly that rather than contradicting the measured list. D5: the
 *  reader is in a client repo, so the note names the role to use and never the brand setting behind it. */
const floorClause = (ctx: Ctx, self: string, min: number): { floor_note?: string } => {
  const deep = ctx.belowFloor(self);
  const today = deep.filter((s) => ctx.failing(self, s, min).length === 0), never = deep.filter((s) => !today.includes(s));
  const those = today.length === 1 ? 'that surface sits' : 'those surfaces sit';
  const kind = self.split('.')[0], alt = `${kind}.primary`;
  const altHolds = never.every((s) => ctx.failing(alt, s, min).length === 0);
  const move = `a brand change that moves the contrast floor to include ${never.length === 1 ? 'it' : 'them'}`;
  const notes = [
    ...(today.length ? [`Clears today on ${list(today)}, but ${those} below the contrast floor, so a brand change can drop it there.`] : []),
    ...(never.length ? [`No contrast promise on ${list(never)} — ${never.length === 1 ? 'it sits' : 'they sit'} below the contrast floor. ${kind === 'icon' ? 'An icon' : 'Text'} there needs ${altHolds ? `${q(alt)}, or ${move}` : move}.`] : []),
  ];
  return notes.length ? { floor_note: notes.join(' ') } : {};
};

/** #6001: a status tint is see-through in some modes, so its contrast holds on the surfaces the engine measures it over and
 *  nowhere else by promise. Names those, then each other surface where the text really falls short. DRAFT wording. */
const backdropNote = (ctx: Ctx, tint: string, ink: string): string | undefined => {
  const modes = ctx.seeThrough(tint);
  if (!modes.length) return undefined;
  const others = ctx.surfaces.filter((s) => !(QUIET_STATUS_GROUNDS as readonly string[]).includes(s));
  // Grouped by the modes it fails in, so a surface that falls short in one brand's dark is not said to in another's.
  const short: { on: string[]; min: number; modes: string }[] = [];
  for (const s of others) {
    const f = ctx.failingOver(ink, tint, s);
    if (!f.modes.length) continue;
    const said = modeList(f.modes), same = short.find((g) => g.modes === said && g.min === f.min);
    if (same) same.on.push(s); else short.push({ on: [s], min: f.min, modes: said });
  }
  return `It is see-through in ${modeList(modes)}, so its contrast depends on what is behind it. Place it on ${listOr([...QUIET_STATUS_GROUNDS])} only`
    + `${short.length ? `: ${short.map((g) => `over ${listOr(g.on)}, ${q(ink)} is below ${g.min}:1 in ${g.modes}`).join('; ')}` : ''}.`;
};

// Intent-keyed examples (AI/A-21): the example names the intent's own situation, and an icon role is
// described as an icon.
const EXAMPLE: Record<string, string> = {
  brand: 'a brand accent or highlighted label', success: 'a success confirmation', warning: 'a caution note',
  danger: 'an inline validation error', info: 'an informational note',
};
/** #4204 A1: a border's example is keyed by intent too. A field carries error, warning and success; brand and info
 *  are a container's only. */
const BORDER_WHEN: Record<string, string> = {
  brand: 'The border of a container in the brand color, such as a highlighted card.',
  success: 'The border of a field or container in the success state, such as a validated field.',
  warning: 'The border of a field or container in the warning state, such as a field whose value needs a second look.',
  danger: 'The border of a field or container in the error state, such as an invalid field.',
  info: 'The border of a container that holds information, such as an informational banner.',
};
/** #4204 D3: what each text and icon tier is for, so three siblings can be told apart. */
const TIER_WHEN: Record<string, Record<string, string>> = {
  text: {
    primary: 'Body copy, headings and any text the reader must read.',
    secondary: 'Supporting text beside primary text, such as a description or a line of metadata.',
  },
  icon: {
    primary: 'An icon the reader must notice, such as the icon before a list item.',
    secondary: 'An icon that supports the text beside it, such as the icon beside helper text.',
    tertiary: 'A quiet icon the reader can skip, such as the icon in an empty image frame.',
  },
};
const modeList = (ms: string[]) => (ms.length === 1 ? `${ms[0]} mode` : `${ms.slice(0, -1).join(', ')} and ${ms[ms.length - 1]} modes`);
const inkNoun = (k: string) => (k === 'icon' ? 'icons' : 'text');

type Described = { when_to_use: string; avoid_when: string; page_note?: string; floor_note?: string; limit?: { alt?: string } } & Relations;

/** Generate the prose + relationship fields for one semantic role. The key splits
 *  as [group, variant, state]; nested ladders (background.secondary, text.link.hover)
 *  put the tier/state in `state`.
 *
 *  IT NEVER SEES AN INVERSE ROLE, and that is #1140's doing rather than an omission. An inverse role is
 *  its page twin plus one leading `inverse.` segment, so it splits into the same [group, variant, state]
 *  and gets the same description, DECORATED — see `onInverseGround` below. Before the restructure this
 *  function carried four bespoke inverse branches (background, foreground, border, and the `on-`
 *  spelling) plus a fifth in `describeInteractive`, each re-stating the same "on a dark band" idea in its
 *  own words, and `disabled`/`field` had none at all so their five and four inverse roles fell through to
 *  the generic fallback. One prefix strip covers all 113 and closes those nine by construction.
 *
 *  `$description` is NOT generated here any more (AI/A-22): the sidecar copies the token's own, which
 *  is the engine's measured statement, so one token has one "what it is". `page_note` is a sentence
 *  that is true on the page ground only (AI/A-13) — the page role appends it, the inverse twin drops it. */
const describe = (group: string, variant: string, state: string | undefined, ctx: Ctx): Described => {
  const intent = INTENT[variant];

  // background — the PAGE (thin, page-level)
  if (group === 'background') {
    if (TIER_N[variant]) return { when_to_use: variant === 'primary' ? 'The page itself, behind everything placed on it.' : variant === 'secondary' ? 'A second page tier — one step off the base in light and dark; identical to `background.primary` in high-contrast modes.' : 'A deeper page band, such as a footer or sidebar; text on it needs `text.primary`.', avoid_when: 'Do not use for surfaces placed on the page (use `foreground.*`) or for ink (use `text.*` or `icon.*`).', carries: ['text.primary'], tracks: ['foreground.primary', 'border.primary'] };
  }

  // foreground — SURFACES & FILLS placed on the page
  if (group === 'foreground') {
    // #3049 (owner Q721 A, Q3049.1 C): the panel over the scrim, its own role so a brand can lift it off the card.
    if (variant === 'raised') return { when_to_use: `The panel of a dialog, bottom sheet, full-screen panel, end drawer, popover or menu. It is white in light modes unless the brand sets it to the card surface or to the page; in dark it is ${ctx.liftsInDark ? 'one step lighter than the card surface' : 'always the card surface'}, so the panel keeps its lift, and in high contrast dark it is a gray lighter than the black card.`, avoid_when: 'Do not use for a card or a panel that sits in the page (use `foreground.primary`), for the page itself (use `background.*`) or for ink (use `text.*` or `icon.*`).', carries: ['text.primary'], tracks: ['scrim.default', 'foreground.primary'] };
    // #5483 (owner 1 A): the pill on a recessed track.
    if (variant === 'selected') return { when_to_use: 'The selected option on a recessed track in `foreground.secondary`, such as a segmented control. It is one step lighter than the track in light and dark, so it reads as raised. In high contrast it is the track\'s own color.', avoid_when: 'Do not use for a card (use `foreground.primary`), a dialog or menu (use `foreground.raised`), or a selected row or tag (use `interactive.primary.subtle-fill.selected`).', carries: ['text.primary'] };
    if (TIER_N[variant]) return { when_to_use: variant === 'primary' ? 'Cards — the default surface placed on the page.' : variant === 'secondary' ? 'Panels / nested containers.' : 'A deeper surface, such as a skeleton or an avatar with no image; text on it needs `text.primary`.', avoid_when: 'Do not use for the page itself (use `background.*`) or for ink (use `text.*` or `icon.*`).', carries: ['text.primary'], tracks: ['border.primary'] };
    if (variant.endsWith('-subtle')) { const i = variant.replace('-subtle', ''); return { when_to_use: i === 'brand' ? 'Tint for a quiet brand banner or a selected row.' : `Tint for a quiet ${i} banner or badge.`, avoid_when: `Do not use as a solid ${i} fill (use ${q(`foreground.${i}`)}) or for ${i} ink (use ${q(`text.${i}`)}).`, page_note: backdropNote(ctx, `foreground.${variant}`, `text.${i}`), carries: [`text.${i}`, `icon.${i}`] }; }
    if (intent) return { when_to_use: `Solid fill for a high-emphasis ${variant} badge or banner.`, avoid_when: `Do not use for ${variant} ink (use ${q(`text.${variant}`)}) or as a subtle tint (use ${q(`foreground.${variant}-subtle`)}).`, carries: [`text.on-${variant}`, `icon.on-${variant}`] };
  }

  // text / icon — INK. Every surface claim is the computed clause (AI/A-5), and `paired_with` is the
  // same computed list, so the prose and the pairing cannot disagree.
  if (group === 'text' || group === 'icon') {
    const k = group;
    const self = state ? `${k}.${variant}.${state}` : `${k}.${variant}`;
    const floor = (fallback: number) => ctx.min(self) || fallback;
    if (TIER_N[variant]) {
      const c = surfaceClause(ctx, self, floor(4.5), variant === 'primary' ? undefined : `${k}.primary`);
      // AI/C-2: a tier whose floor is below body text says so, and names the body-size text role.
      const lim = variant === 'tertiary' ? limitClause(ctx, self, ctx.floorMin('text.secondary') >= BODY_FLOOR ? 'text.secondary' : 'text.primary') : undefined;
      // The on-* redirect is a `page_note`: the on-* inks are measured on the page fills only, so on an
      // inverse band it would be the wrong-ground pairing AI/A-7 removed from the relations.
      return { when_to_use: `${TIER_WHEN[k][variant]} ${c.text}`, avoid_when: `${lim ? `${lim.text} ` : ''}Do not use on solid or vivid fills.`, page_note: `Use the ${q(`${k}.on-*`)} ink paired with the fill.`, ...floorClause(ctx, self, floor(4.5)), ...(lim ? { limit: { alt: lim.alt } } : {}), ...(c.ok.length ? { sits_on: c.ok } : {}) };
    }
    // (disabled ink is the cross-cutting disabled.text / disabled.icon, group === 'disabled' below.)
    if (variant === 'link') {
      const c = surfaceClause(ctx, self, floor(4.5));
      // #2986 (owner decision, Q690 A): no on-media link role. Over a photograph a link takes the strongest
      // inverse ink and keeps its underline as the cue, on the media veil when the photo is busy. Text links
      // only — the underline is the cue, and an icon has none. The inverse twin inherits it through the remap.
      const media = k === 'text' && ctx.has('inverse.text.primary') && ctx.has('veil.dark.medium')
        ? ` Over a photograph, set the link in ${q('inverse.text.primary')} instead and keep its underline as the link cue, on a media veil (${q('veil.*')}) when the photo is busy. ${q('inverse.text.primary')} flips in dark mode while the veil does not, so pick the veil for each mode and check the contrast against your own photo.`
        : '';
      return { when_to_use: `Hyperlinks and interactive ${k}${sc(state)}. ${c.text}`, avoid_when: `Do not use for non-interactive ${k} (use ${q(`${k}.primary`)}).${media}`, ...floorClause(ctx, self, floor(4.5)), ...(c.ok.length ? { sits_on: c.ok } : {}) };
    }
    if (variant.endsWith('-subtle')) {
      const i = variant.replace('-subtle', '');
      const c = surfaceClause(ctx, self, floor(3));
      // AI/C-2: the limit is stated, not hedged ("verify contrast for body text" was the old tail).
      const lim = limitClause(ctx, self, `text.${i}`);
      return { when_to_use: `Low-emphasis ${i} ${inkNoun(k)} and quiet accents. ${c.text}`, avoid_when: `${lim ? `${lim.text} ` : ''}For safety-critical ${i} messaging use the bold ${q(`${k}.${i}`)}.`, ...(lim ? { limit: { alt: lim.alt } } : {}), ...(c.ok.length ? { sits_on: c.ok } : {}) };
    }
    if (variant.startsWith('on-')) { const x = variant.slice(3); return { when_to_use: `${cap(k)} placed on the ${x} fill it is paired with.`, avoid_when: `Do not use on standard surfaces — use ${q(`${k}.primary`)} or ${q(`${k}.secondary`)}.`, sits_on: [onTarget(x)] }; }
    if (intent) {
      const c = surfaceClause(ctx, self, floor(4.5));
      return { when_to_use: `${cap(variant)} ${inkNoun(k)} — e.g. ${k === 'icon' ? 'the icon beside ' : ''}${EXAMPLE[variant]}. ${c.text}`, avoid_when: `Do not use on a solid ${variant} fill.`, page_note: `Use ${q(`${k}.on-${variant}`)} there.`, ...floorClause(ctx, self, floor(4.5)), ...(c.ok.length ? { sits_on: c.ok } : {}) };
    }
  }

  // border. A border's surface claim is SC 1.4.11's 3:1, computed like the inks' (AI/A-9).
  if (group === 'border') {
    if (variant === 'primary') {
      // Name the border that really clears 3:1 on every step, rather than a fixed one (AI/A-9: the old
      // advice named `border.secondary`, which clears it on `background.primary` alone). Since #2569 that is
      // `border.tertiary` by contract; measured here anyway, so a brand whose ramp misses it is not told it clears.
      const strong = ['border.tertiary'].find((b) => ctx.surfaces.every((s) => ctx.failing(b, s, 3).length === 0));
      const redirect = strong ? ` ${q(strong)} clears 3:1 in every mode on ${list(ctx.surfaces)} — use it, or ${q('field.border.rest')} for an input.` : ` No border role clears 3:1 on every surface step; each border's entry lists where it does.`;
      return { when_to_use: 'Dividers, card outlines, low-emphasis separation.', avoid_when: `Do not use where 3:1 non-text contrast is required.${redirect}` };
    }
    // #2569: the second DECORATIVE rung (~2:1, no floor). Its advice is a redirect for a boundary that must be
    // perceived, not a surface claim it does not make.
    if (variant === 'secondary') return { when_to_use: 'Dividers and outlines that need more presence than a hairline but carry no meaning on their own — decorative, with no contrast minimum.', avoid_when: `Do not use where the boundary has to be perceived (SC 1.4.11, 3:1) — use ${q('border.tertiary')}. For a faint hairline use ${q('border.primary')}.` };
    // `border.inverse` HAD A BESPOKE BRANCH HERE UNTIL #1140, dispatching `default` (decorative) versus
    // `focus` (the ring) off the third segment. Both are ordinary `border` roles now —
    // `inverse.border.primary` and `inverse.border.focus` — so they take the branches below and the
    // inverse decoration, and `default` is gone entirely: it was byte-identical to `primary`.
    if (variant === 'tertiary') return { when_to_use: `The first accessible border — a meaningful divider, a badge or table outline, any boundary that has to be perceived. ${surfaceClause(ctx, 'border.tertiary', 3).text}`, avoid_when: `Do not use as a hairline (use ${q('border.primary')}) or as a focus ring (use ${q('border.focus')}) — the ring has its own hue so focus reads apart from every resting border.` };
    // #5637: the edge that holds a width and is never seen. Its advice is mostly a limit, so nobody reads it as "no border".
    if (variant === 'transparent') return { when_to_use: 'The border of a box that draws none in this variant or state, while another variant or state of the same box draws one. It holds that border\'s width, so the box keeps one size.', avoid_when: `Do not use as a general invisible border: where no variant or state draws a border, set no border. Do not use to add space (use \`space.*\`) or to hide a boundary that has to be perceived (use ${q('border.tertiary')}).`, page_note: 'Fully transparent in every mode, on the page and on an inverse band alike.' };
    if (variant === 'focus') {
      const c = surfaceClause(ctx, 'border.focus', ctx.min('border.focus') || 3);
      return { when_to_use: `The keyboard-focus indicator on interactive elements. ${c.text}`, avoid_when: `Do not use as a decorative divider (use ${q('border.primary')}).`, page_note: `On an inverse band, use ${q('inverse.border.focus')}.`, ...(c.ok.length ? { sits_on: c.ok } : {}) };
    }
    if (intent) return { when_to_use: BORDER_WHEN[variant], avoid_when: `Do not use as ${variant} ink or fill — use ${q(`text.${variant}`)} or ${q(`foreground.${variant}`)}.` };
  }

  // disabled — cross-cutting (docs/20 §7): one treatment, any intent.
  if (group === 'disabled') {
    if (variant === 'fill') return { when_to_use: 'The fill of any disabled control (button, tag, field), regardless of intent — a disabled control looks disabled.', avoid_when: 'Do not use for enabled controls (use `interactive.*` fills or `foreground.*`).', carries: ['disabled.on-fill'] };
    if (variant === 'on-fill') return { when_to_use: "The label, icon or mark on a disabled control's fill — muted but legible on it.", avoid_when: 'Do not use on an enabled fill (use `interactive.*` on-fill inks) or on the page (use `disabled.text`).', sits_on: ['disabled.fill'] };
    // #3555 Q-MD17 A: the disabled inks hold a 3:1 contract, so they state the surfaces it holds on, as every other ink does.
    if (variant === 'text') { const c = surfaceClause(ctx, 'disabled.text', ctx.min('disabled.text') || 3); return { when_to_use: `Text of a disabled or inactive element (a disabled outline/text control, disabled body copy). ${c.text}`, avoid_when: 'Do not use for active content (use `text.primary` or `text.secondary`).', ...(c.ok.length ? { sits_on: c.ok } : {}) }; }
    if (variant === 'icon') { const c = surfaceClause(ctx, 'disabled.icon', ctx.min('disabled.icon') || 3); return { when_to_use: `Icon of a disabled or inactive element. ${c.text}`, avoid_when: 'Do not use for active icons (use `icon.primary` or `icon.secondary`).', ...(c.ok.length ? { sits_on: c.ok } : {}) }; }
    if (variant === 'border') return { when_to_use: 'The border of a disabled outline control.', avoid_when: 'Do not use as a page divider (use `border.primary`) or on an enabled control (use `interactive.*` borders).', tracks: ['disabled.fill'] };
  }

  // field — form-element chrome (docs/20 §17). Minimal; states compose from other families.
  if (group === 'field') {
    const validation = 'a validation state (use an intent border such as `border.danger`)';
    if (variant === 'fill') return { when_to_use: 'The fill of a text input / form field — transparent by default, so the border frames the field on whatever surface it sits on. Point it at a surface step for a filled field.', avoid_when: 'Do not use for the page (use `background.*`) or a card (use `foreground.*`).', tracks: ['field.border.rest', 'field.placeholder', 'text.primary'] };
    if (variant === 'border') {
      // AI/A-10: "gated on the darkest permissible ground" named nothing an agent could resolve, and was
      // false on the darker steps. The clause names the real surfaces.
      if (state === 'hover') { const c = surfaceClause(ctx, 'field.border.hover', ctx.min('field.border.hover') || 3); return { when_to_use: `The hover boundary of a form field — at least four ramp steps stronger than the resting border, and the field's only drawn hover cue: a field takes no hover fill. A perceivable border (SC 1.4.11) on pointer hover. ${c.text}`, avoid_when: `Do not use as the resting border (use \`field.border.rest\`), the focus ring (use \`border.focus\`), or ${validation}.`, ...(c.ok.length ? { sits_on: c.ok } : {}), tracks: ['field.border.rest'] }; }
      const c = surfaceClause(ctx, 'field.border.rest', ctx.min('field.border.rest') || 3);
      return { when_to_use: `The resting boundary of a transparent-fill field, before focus (SC 1.4.11). ${c.text}`, avoid_when: `Do not use for the focus ring (use \`border.focus\`) or ${validation}.`, ...(c.ok.length ? { sits_on: c.ok } : {}), tracks: ['field.placeholder'] };
    }
    if (variant === 'placeholder') { const c = surfaceClause(ctx, 'field.placeholder', ctx.min('field.placeholder') || 4.5); return { when_to_use: `Placeholder text inside a field: an example value, never instructions. The fill is transparent, so the surface behind it decides: ${c.text.replace(/^C/, 'c')}`, avoid_when: 'Do not use as a label (placeholder text disappears on input, so the field loses its name) or for the entered value (use `text.primary`).', ...(c.ok.length ? { sits_on: c.ok } : {}), tracks: ['field.border.rest'] }; }
    // #5564: the insertion point, a filled bar. It holds `text.primary`'s value, override included.
    if (variant === 'caret') { const c = surfaceClause(ctx, 'field.caret', ctx.min('field.caret') || 7); return { when_to_use: `The text insertion point inside a field: \`caret-color\` in code, a filled bar in a design file. It matches \`text.primary\`. The fill is transparent, so the surface behind it decides: ${c.text.replace(/^C/, 'c')}`, avoid_when: 'Do not use for the entered value (use `text.primary`) or an icon (use `icon.primary`).', ...(c.ok.length ? { sits_on: c.ok } : {}), tracks: ['text.primary'] }; }
  }

  // track — a control's rail (#5196, owner 2026-12-19, family A). One role, built like `field`. It is a FILL with a
  // boundary contract (3:1 on every page surface step) and carries the neutral selection ink at rest. Hover and pressed
  // thumbs are momentary and carry no floor on it (owner Q3 A). It is not a pale track, and not for text.
  if (group === 'track' && variant === 'fill') {
    const c = surfaceClause(ctx, 'track.fill', ctx.min('track.fill') || 3);
    return { when_to_use: `A slider's rail. Hover and pressed thumbs carry no floor on it. ${c.text}`, avoid_when: 'Not for a progress track (use `foreground.secondary`), a border, or text.', carries: ['interactive.neutral.indicator.rest'] };
  }

  // AI/D-2 (owner decision): the modal over the scrim is a page-polarity surface, never an inverse one. It used to
  // name `inverse.foreground.primary`, which reads as a dark modal in light mode. Since #3049 (Q721 A) the modal has
  // its own role, `foreground.raised`, which holds white by default in light (#3103) and the card surface in dark. A `tracks` relation, not a contrast
  // claim — the scrim is translucent and the modal is opaque over it.
  if (group === 'scrim') return { when_to_use: 'The dimming layer behind a modal, dialog, or drawer. The modal itself uses `foreground.raised`.', avoid_when: 'Do not use as a solid surface or for any opaque element.', tracks: ['foreground.raised'] };
  // Glass (#2869): the fill half of the glass treatment; the blur half is `blur.glass`. It follows the page
  // polarity, so the page's own text roles read on it — unlike `veil`, whose ink must hold still.
  if (group === 'glass') return { when_to_use: 'The translucent fill of a glass band over a photograph — a caption or footer set over the bottom of an image. Pair it with a background blur of `blur.glass`. Text on it uses the page roles, such as `text.primary`.', avoid_when: 'Do not use without the background blur, as a modal backdrop (use `scrim.default`), or as an opaque surface (use `foreground.primary`).' };

  // veil — the media wash (#1030, renamed #1317). `variant` is the polarity, `state` the rung. A rung
  // names an INTENSITY (subtle / medium / strong), so the guidance is decision-shaped: pick the polarity
  // from the image, then the intensity from how much the image needs muting — the contrast judgment is
  // the designer's, against their own photo, because a per-image guarantee is one the engine cannot keep.
  //
  // NO `paired_with` (AI/A-6). The wash is identical in every mode, but every text role flips in dark
  // mode, so any role named here is dark-on-dark in half the modes (about 1.05:1 measured). The ink has
  // to hold still with the veil, and no semantic text role does.
  if (group === 'veil') {
    const ink = variant === 'dark' ? 'light' : 'dark';
    // The CLEAR end (#1318) is not a wash to pick: it is the far stop of a directional veil's fade.
    if (state === 'clear')
      return {
        when_to_use: `The clear end of a directional ${variant} veil — the stop a gradient wash fades to, opposite the edge that carries the ${variant} intensity. Clear ${variant === 'dark' ? 'black' : 'white'}, so the fade keeps its hue rather than passing through gray.`,
        avoid_when: 'Do not use as a solid fill — it paints nothing on its own; it is only the far stop of a veil gradient.',
      };
    return {
      when_to_use: `A ${state} ${variant} wash over a photograph or video, to lift ${ink} text off it. Pick the polarity from the image (${variant} veil under ${ink} text), then the intensity for how much the image needs muting; verify contrast against your own photo. Keep the ink ${ink} in every mode, as the veil does — the page and inverse text roles flip in dark mode, so neither is a safe pair.`,
      avoid_when: 'Do not use as a modal backdrop (use `scrim.default`) or over a solid token surface — the wash assumes an unknown image, so on a known surface a semantic role measures the real contrast instead.',
    };
  }

  // fallback
  return { when_to_use: `Use as the ${group} ${variant} role.`, avoid_when: `Do not use outside the ${group} role.` };
};

// interactive.<color>.<slot>.<state?> (docs/20) — a DEEPER key than the other
// families (color + slot + optional fill-state), so it is described on its own
// rather than through the [group, variant, state] split above.
const INTERACTIVE_COLOR: Record<string, string> = { primary: 'primary', neutral: 'neutral', destructive: 'destructive', accent: 'accent' };
const describeInteractive = (color: string, slot: string, state: string | undefined, ctx: Ctx, inverse = false): Described => {
  const c = INTERACTIVE_COLOR[color] ?? color;
  // One shape for every sibling (AI/D-4): the other two colors, each as a resolvable family.
  const others = ['primary', 'neutral', 'destructive'].filter((o) => o !== c);
  const other = `${c === 'destructive' ? 'a non-destructive intent' : 'another intent'} (use ${others.map((o) => q(`interactive.${o}.*`)).join(' or ')})`;
  if (slot === 'fill') {
    // ELSEWHERE-1 (owner decision): `on-fill` is paired with `fill.rest` ONLY — the one fill its contract
    // is gated against. Batch B paired it with a non-rest state wherever it happened to measure clear;
    // that was a pairing no contract backs, so every non-rest state now carries no ink and says which
    // label it keeps and where that label is measured, plus the modes where it drops (AI/A-8).
    const onFill = `interactive.${c}.on-fill`, min = ctx.min(onFill);
    const rest = !state || state === 'rest';
    const fails = rest ? [] : ctx.failing(onFill, `interactive.${c}.fill.${state}`, min || 4.5);
    // Page hover and pressed fills carry the label's minimum too (#5792, owner Q5792.9 B); the inverse band's keep the exemption.
    const held = !inverse && (state === 'hover' || state === 'pressed');
    const note = rest ? '' : held && !fails.length ? ` The label stays ${q(onFill)}, which clears ${min || 4.5}:1 on this fill too.` : ` The label stays ${q(onFill)}, which is gated against ${q(`interactive.${c}.fill.rest`)} only${fails.length ? `; on this fill it drops below ${min || 4.5}:1 in ${modeList(fails)}` : ''}.`;
    // PAGE `fill.selected` IS THE REST FILL (#1626, owner, 2026-09-29), so the color cannot mark selection on its
    // own; the owner's wording (#1773) says so. Page only: the inverse band's selected fill still steps (#1456),
    // and the shared `STATE_WHEN.selected` keeps serving every other role unchanged.
    const lead = !inverse && state === 'selected'
      ? `The fill of a filled ${c} interactive element that is selected. It is the same color as the rest fill, so selection has to show by other means: a check or mark, a thumb position, or an outline.`
      : `The fill of a filled ${c} interactive element — buttons, controls, selectable rows${sc(state)}.`;
    return { when_to_use: `${lead}${note}`, avoid_when: `Do not use for ${other}, or for outline/text appearances (use ${q(`interactive.${c}.text.*`)} or ${q(`interactive.${c}.border.*`)}).`, ...(rest ? { carries: [onFill] } : {}) };
  }
  // The exact brand color's own roles (#5976): only a brand whose light fill keeps its color as entered has them.
  if (slot === 'fill-edge') return { when_to_use: `The edge of a filled ${c} button. In light the fill keeps the brand color as entered, which can be too bright to see on the page, so this edge marks its shape. It is transparent where the fill stands out on its own.`, avoid_when: `Do not leave it off a filled ${c} button, and do not use it on an outline control (use ${q(`interactive.${c}.border.*`)}).` };
  if (slot === 'selected-fill') return { when_to_use: `The fill of a selected ${c} control — a checked box, a radio dot, a switch that is on${sc(state)}. At rest it is ${q(`interactive.${c}.fill.selected`)}.`, avoid_when: `Do not use on a button — use ${q(`interactive.${c}.fill.*`)}.` };
  if (slot === 'on-selected-fill') return { when_to_use: `The mark on a selected ${c} control — a check, a dash or a switch's thumb.`, avoid_when: `Do not use on a filled button — use ${q(`interactive.${c}.on-fill`)}.`, sits_on: [`interactive.${c}.fill.selected`] };
  if (slot === 'on-fill') return { when_to_use: `The label, icon or mark placed on a filled ${c} interactive element.`, avoid_when: `Do not use on the page or on outline controls — use ${q(`interactive.${c}.text.*`)}.`, sits_on: [`interactive.${c}.fill.rest`] };
  // text and icon (AI/A-15: the icon slot had no branch and fell through to the generic fallback) —
  // the ink of an outline or text control, with its surface list computed like every other ink's.
  if (slot === 'text' || slot === 'icon') {
    const self = `interactive.${c}.${slot}.${state ?? 'rest'}`;
    const min = ctx.min(self);
    const clause = min > 0 ? surfaceClause(ctx, self, min) : undefined;
    return { when_to_use: `The ${slot === 'icon' ? 'icon' : 'ink'} for outline and text ${c} interactive elements (no fill behind it)${sc(state)}.${clause ? ` ${clause.text}` : ''}`, avoid_when: `Do not use on a filled ${c} control (use ${q(`interactive.${c}.on-fill`)}).`, ...(clause?.ok.length ? { sits_on: clause.ok } : {}) };
  }
  // The border is stateful (#576), so it is described per state exactly like `fill` — and it names
  // its matching ink under `tracks`, because by default the two ARE the same value (1:1) and an agent
  // choosing one should know the other follows it. That is the pairing AI/D-3 split out: under the old
  // single `paired_with` it read as a legibility pair.
  if (slot === 'border') {
    return { when_to_use: `The border of an outline ${c} interactive element${sc(state)}.`, avoid_when: `Do not use as ink (use ${q(`interactive.${c}.text.*`)}) or as a page divider (use ${q('border.primary')}).`, sits_on: ['background.primary'], tracks: [`interactive.${c}.text.${state ?? 'rest'}`] };
  }
  // THE SLIDER HALO (#5185, owner Option A, 2026-12-09): the disc's own ink at an opacity step, a wash like the subtle
  // fill, so its relations are `tracks` for the same reason: it follows its ink, and no legibility pair is gated on it.
  if (slot === 'indicator-halo') {
    const pressed = state === 'pressed';
    return { when_to_use: `The halo around a slider thumb ${pressed ? 'while it is pressed, 8px wide' : 'at hover, 4px wide'}: the disc's own ink, ${q(`interactive.${c}.indicator.rest`)}, at ${pressed ? '20' : '10'}% over ${q('background.primary')}. Feedback only, with no contrast floor: the disc carries the contrast. Hide it while the thumb shows its focus ring.`, avoid_when: 'Do not use as an opaque fill or as ink, or as the hover or pressed wash of a button, tag or field: those follow the brand\'s outline interaction.', tracks: [`interactive.${c}.indicator.rest`, `interactive.${c}.indicator.${state ?? 'hover'}`] };
  }
  // The selection mark (#3346): a shape, never ink, that equals the label as resolved. It names that ink under `tracks`
  // for the border's reason, and steers away from the edge, which a brand may quiet.
  if (slot === 'indicator') {
    return { when_to_use: `The shape that marks a selected or switched-on ${c} control${sc(state)}: a selected tab's bar, a checked radio's ring, a selected tag's outline, a switch's off thumb, a slider's disc or the current page's underline. A thumb on a filled track takes the on-fill ink instead. It matches the label's color.`, avoid_when: `Do not use as ink (use ${q(`interactive.${c}.text.*`)}) or as an outline control's edge (use ${q(`interactive.${c}.border.*`)}).`, sits_on: ['background.primary'], tracks: [`interactive.${c}.text.${state ?? 'rest'}`] };
  }
  // A `slot === 'inverse'` BLOCK STOOD HERE UNTIL #1140, and it was the clearest single argument for the
  // restructure. The inverse column nested its real slot one deeper (`inverse.<slot>.<state>`), so `state`
  // carried the sub-slot and the actual state sat a segment further on — which meant the block had to
  // re-implement `fill`/`on-fill`/`border`/`overlay`/`text` a second time, off a shifted index, and it
  // silently dropped the state from all five (`fill.hover` and `fill.rest` got the same prose). With the
  // marker moved to a leading `inverse.` segment the column splits identically to the page column, so the
  // five branches below serve both grounds, states included, and the decoration says which ground.
  //
  // The ground-specific sentence is a `page_note` (AI/A-13): on the inverse twin it used to tell the
  // role to use itself instead of itself.
  // The TINTED WASH (#1614): the category's own fill at an opacity step, over whatever the control sits on. Its
  // relations are `tracks`, not `sits_on` / `carries`: those two are legibility pairs gated opaque-on-opaque,
  // and a wash is neither ink nor an opaque ground. It follows its fill, and its state label is measured on it.
  if (slot === 'subtle-fill') {
    // #5483 (owner 2 A): neutral controls take the plain neutral wash on a solid-tint brand too, so nothing Prism3 draws binds
    // the neutral tint, and its entry points at the wash.
    if (c === 'neutral') return { when_to_use: `The neutral fill at a set opacity, laid over ${q('background.primary')}. Neutral controls use ${q('interactive.neutral.overlay.*')} instead, which shows on every surface.`, avoid_when: `Do not use for hover, pressed or selected on a neutral control (use ${q('interactive.neutral.overlay.*')}) or as an opaque fill (use ${q('interactive.neutral.fill.*')}).`, ...(ctx.has(`inverse.interactive.neutral.subtle-fill.${state}`) ? { page_note: `On an inverse band, use ${q('inverse.interactive.neutral.overlay.*')}.` } : {}), tracks: ['interactive.neutral.fill.rest'] };
    const ink = `interactive.${c}.text.${state === 'selected' ? 'pressed' : state ?? 'hover'}`;
    // SELECTED is the one state with two users (2026-09-29): an outline or text control on a solid-tint brand, and a
    // control the user selects in place (a select tag) on every brand that has an outline fill. Each keeps its own
    // label ink, so the sentence names the measured ink as the control's, not as the only one.
    const selected = state === 'selected';
    const use = selected
      ? `The ${c} selected tint: the ${c} fill at a set opacity, laid over ${q('background.primary')}, behind ${c === 'primary' ? 'a control the user selects in place (a select tag) or ' : ''}an outline or text ${c} control in its selected state. The label keeps the control's own ink; the recorded ratio is ${q(ink)} on the tint.`
      : `The tinted ${state ?? 'interaction'} wash behind an outline or text ${c} control: the ${c} fill at a set opacity, laid over ${q('background.primary')}. The label on it is ${q(ink)}.`;
    return { when_to_use: use, avoid_when: `Do not use as an opaque fill (use ${q(`interactive.${c}.fill.*`)}) or for ${other}.`, ...(ctx.has(`inverse.interactive.${c}.subtle-fill.${state}`) ? { page_note: `On an inverse band, use ${q(`inverse.interactive.${c}.subtle-fill.*`)}, which is measured on the band.` } : {}), tracks: [`interactive.${c}.fill.rest`, ink] };
  }
  // The OPAQUE outline hover fill (#3071): a palette step under the control's own label and icon, each measured on it as
  // that ink's second pair (`alsoAgainst`) and stated as a requirement from both ends.
  if (slot === 'hover-fill') {
    const st = state ?? 'hover';
    return {
      when_to_use: `The opaque ${st} background of an outline or text ${c} button, icon button or flush icon button. The label is ${q(`interactive.${c}.text.${st}`)} and the icon ${q(`interactive.${c}.icon.${st}`)}, each measured on this fill.`,
      avoid_when: `Do not use for a tag, segmented control or pagination item, which keep the translucent wash (${q(`interactive.${c}.overlay.*`)}), over an image or gradient, where an opaque fill paints a block, or as a filled button (use ${q(`interactive.${c}.fill.*`)}).`,
      ...(ctx.has(`inverse.interactive.${c}.hover-fill.${st}`) ? { page_note: `On an inverse band, use ${q(`inverse.interactive.${c}.hover-fill.*`)}, which is picked and measured on the band.` } : {}),
      // `tracks`, not `sits_on` / `carries`: the fill sits on its ground at about 1.15:1 by design, and its inks' pairs
      // on it are their second pairs (`alsoAgainst`), each stated below as a `contrast_with` requirement.
      tracks: [`interactive.${c}.text.${st}`, `interactive.${c}.icon.${st}`],
    };
  }
  // A NEUTRAL wash (#3555 F3): every overlay is black or white at an alpha, whatever its category, so the sentence names
  // the category as the control's, not the wash's color. The opaque alternative is the fill alone (#3555 F2: the
  // `foreground.<c>-subtle` it also named exists for no interactive category in any brand).
  if (slot === 'overlay') return { when_to_use: `A translucent neutral ${state ?? 'interaction'} wash for outline and text controls in the ${c} color, and for rows, menu items and cards in the same state.`, avoid_when: `Do not use as an opaque fill (use ${q(`interactive.${c}.fill.*`)}), as a modal backdrop (use ${q('scrim.default')}), or on a form field, which hovers by its border alone (${q('field.border.hover')}).`, page_note: `On an inverse band, use ${q(`inverse.interactive.${c}.overlay.*`)} — the page wash takes the page's polarity.`, carries: ['text.primary'] };
  return { when_to_use: `The ${slot} of a ${c} interactive element.`, avoid_when: `Do not use outside the ${c} interactive family.` };
};

/**
 * ── THE INVERSE DECORATION (#1140) ──────────────────────────────────────────────────────────────
 *
 * `inverse.<X>` is described as `<X>` and then decorated, because that is exactly what the name now
 * claims: the leading group says "same role, other ground", so a second body of prose for each inverse
 * role would be a second answer to a question the name already answers. Six bespoke branches went in
 * exchange for this one function, and nine roles (`disabled` ×5, `field` ×4) gained a real description
 * they never had.
 *
 * The decoration is deliberately thin — it names the GROUND and the page twin to reach for instead, and
 * leaves the role's own guidance alone.
 *
 * Role NAMES are remapped, in `paired_with` and in the prose alike, because a name is a concrete token a
 * consumer will bind: an inverse fill paired with `background.primary` would send ink to the wrong
 * ground, and an inverse `avoid_when` that says "use `text.brand`" sends an agent on a dark band to page
 * ink (AI/A-14). Every backticked role in the borrowed prose moves to its `inverse.` twin when that twin
 * exists — a mechanical rename, not a per-role re-decision. The remap is driven by the EMITTED role set
 * (`known`) rather than by `inverse-coverage.ts`.
 *
 * A pairing whose twin does NOT exist is DROPPED rather than kept on the page name (AI/A-7). Keeping it
 * paired `inverse.foreground.<intent>` with the page `text.on-<intent>`, a label measured only on the
 * page fill: 2.5–3.3:1 in the HC modes, against a 4.5:1 floor, in all four brands. A pairing nobody
 * measured is not a fallback.
 */

/** The one leading segment that marks a role as living on the inverse ground (#1140 Rule 1). */
const INVERSE_GROUP = 'inverse';

/** Extra guidance that is genuinely about the GROUND rather than the role, keyed by the segment it
 *  applies to. Kept tiny on purpose: an entry here is a claim the page prose cannot make. */
const INVERSE_NOTE: Record<string, string> = {
  overlay: ' Its polarity is the opposite of the page wash, because the band is the opposite lightness — a light wash on a light page is invisible, and this is that failure in reverse.',
};

/** A backticked role name (or `family.*` wildcard) moved onto the inverse ground when its twin exists. */
const toInverse = (name: string, known: (role: string) => boolean): string => {
  if (name.startsWith(`${INVERSE_GROUP}.`)) return name;
  const twin = `${INVERSE_GROUP}.${name}`;
  return known(twin) ? twin : name;
};

const RELATIONS = ['sits_on', 'carries', 'tracks'] as const;

const onInverseGround = (d: Described, pageKey: string, known: (role: string) => boolean): Described => {
  const note = pageKey.split('.').map((s) => INVERSE_NOTE[s]).find(Boolean) ?? '';
  const remap = (text: string) => text.replace(/`([a-z][a-z0-9.*-]*)`/g, (_, n: string) => `\`${toInverse(n, known)}\``);
  const rel: Relations = {};
  for (const f of RELATIONS) {
    const names = d[f]?.map((p) => toInverse(p, known)).filter((p) => p.startsWith(`${INVERSE_GROUP}.`));
    if (names?.length) rel[f] = names;
  }
  const alt = d.limit?.alt ? toInverse(d.limit.alt, known) : undefined;
  return {
    // AI/C-3: the ground is named as the path family it is, not in capitals.
    when_to_use: `${remap(d.when_to_use)} Only on an inverse band (an \`${INVERSE_GROUP}.*\` surface): a dark band on a light page, or the reverse.${note}`,
    avoid_when: `Do not use on the page; that is \`${pageKey}\`. ${remap(d.avoid_when)}${d.floor_note ? ` ${remap(d.floor_note)}` : ''}`,
    ...(d.limit ? { limit: alt?.startsWith(`${INVERSE_GROUP}.`) ? { alt } : {} } : {}),
    ...rel,
  };
};

// ---- primitive tier (simplified) -------------------------------------------
type AiPrimitive = { $description: string; meaning: string; intent?: string; tier: 'primitive'; consume: string; aliased_by?: string[] };

// The contrast-role intent of each ramp band (the Univers/Ref Legacy placement method:
// steps are placed at the luminance their role needs, not on an even-L curve).
const BAND_INTENT: Record<string, string> = {
  Highlights: 'Lightest tints — app / subtle backgrounds, hover & selected fills',
  Quarter: 'Subtle borders, dividers, and disabled / secondary fills',
  Mid: 'Solid fills & UI-element backgrounds',
  ThreeQuarter: 'Strong borders, secondary text, and hover/active states of solid fills',
  Shadows: 'Highest-contrast text and strong foreground',
};
const BLACK = { r: 0, g: 0, b: 0 };
const WHITE = { r: 255, g: 255, b: 255 };
const colorIntent = (seg: string[], node: any): string | undefined => {
  if (seg[0] !== 'palette') return undefined;                     // scale-role intent is color-primitive-specific
  if (seg[1] === 'white') return 'Pure highlight base — default light surface / on-color text';
  if (seg[1] === 'black') return 'Shadow base — scrim & shadow source / on-color text';
  if (seg[1] === 'black-alpha' || seg[1] === 'white-alpha') return 'Overlay / scrim / shadow compositing (alpha — composites over any surface)';
  // #3073: a palette color's alpha step, minted only for a brand glass role (`neutral-050-alpha`).
  if (/-alpha$/.test(seg[1])) return 'Brand glass fill — a palette color at a glass alpha; reach it through its `glass.*` role';
  const ext = node.$extensions?.prism3 ?? {};
  if (!ext.band) return undefined;
  // Usage-framed tails (what the step UNLOCKS) — distinct from the identity the
  // leaf $description states (the measured property / provenance). No paraphrase.
  // The pivot tail is a contrast claim, so it ships only where it is measurably true — 4.5:1 on white
  // AND on black. It was dead code until #1623 (AI/A-1) and is false for two committed ramps (AI/A-18).
  const hex = ext.hex ?? (typeof node.$value === 'string' && node.$value.startsWith('#') ? node.$value : undefined);
  const pivots = seg[2] === '500' && hex !== undefined && contrast(hexToRgb(hex), WHITE) >= 4.5 && contrast(hexToRgb(hex), BLACK) >= 4.5;
  const pivot = pivots ? ' — the one mid step that reads as text or icons over both light and dark fills' : '';
  return BAND_INTENT[ext.band] + pivot + (ext.anchor ? ' — reach for this when fidelity to the source brand color matters' : '');
};

// `consume` differs by family: colour/dimension are PRIVATE (reach them through a
// semantic alias); opacity/motion are consumable directly (their semantic layer is thin).
const CONSUME: Record<string, string> = {
  palette: 'Private primitive — reference a `color.*` semantic token that aliases this, not the raw step.',
  dimension: 'Private primitive — reference via space / radius / size / border-width / focus.',
  opacity: 'Consumable — reference directly for custom alpha (or use the scrim / disabled tokens).',
  motion: 'Consumable — easing shapes and springs are used directly where no role fits; transitions compose them.',
  font: 'Private primitive — reach for it through a type style (`type.*`, in the typography tier of this file), not the raw size/weight.',
};
// A shadow's `consume` reads its direction off the tree (#3555 F1): every step is stronger in dark
// since #5792, and before it the inset's rose while the rest fell, so one fixed sentence was false for one of the seven.
const alphaOf = (c: string): number => {
  const m = c.match(/^rgba?\(([^)]+)\)$/);
  if (m) return parseFloat(m[1].split(',')[3] ?? '1');
  const h = c.replace('#', '');
  return h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
};
const shadowConsume = (seg: string[], node: any): string => {
  const light: any[] = Array.isArray(node.$value) ? node.$value : [node.$value];
  const darkV = node.$extensions?.prism3?.modes?.dark?.$value;
  const dark: any[] | undefined = darkV === undefined ? undefined : Array.isArray(darkV) ? darkV : [darkV];
  const pairs = dark ? light.map((l, i) => [alphaOf(String(l.color)), alphaOf(String(dark[i]?.color ?? l.color))]) : [];
  const dir = !dark ? '' : pairs.every(([l, d]) => d < l) ? 'a lighter shadow in dark' : pairs.every(([l, d]) => d > l) ? 'a stronger shadow in dark' : 'its own shadow in dark';
  const what = seg[1] === 'inset' ? 'Consumable — apply the inner shadow directly' : `Consumable — ${SHADOW_USE[seg[1]] ?? `the ${seg[1]} step`}. Apply it directly`;
  return dir ? `${what} (mode-aware: ${dir}).` : `${what}.`;
};
/** A breakpoint or a page width (#5743): no role stands in front of either, so it says what the token bounds and to apply it
 *  directly. The breakpoint's sentence reads its
 *  own width, because the first one starts at 0 and needs no media query. */
const CONTAINER_USE: Record<string, string> = {
  max: 'the widest the content of a page goes; below it the content is fluid. Apply it directly as a maximum width',
  narrow: 'the widest a column of running text goes. Apply it directly as a maximum width',
  min: 'the narrowest a column goes, the width a page has to reflow to (WCAG 1.4.10). Apply it directly as a minimum width',
};
const layoutConsume = (seg: string[], node: any): string | undefined => {
  if (seg[0] === 'container' && CONTAINER_USE[seg[1]]) return `Consumable — ${CONTAINER_USE[seg[1]]}.`;
  if (seg[0] !== 'breakpoint') return undefined;
  const from = parseFloat(String(node.$value?.value ?? node.$value));
  const grid = `The page grid from this width up is \`grid.${seg[1]}.*\`.`;
  return from === 0
    ? `Consumable — the base layout, from 0px up, so it needs no media query. ${grid}`
    : `Consumable — a layout change happens at this width. Apply it directly as the minimum width of a media query. ${grid}`;
};
const primMeaning = (seg: string[], node?: any): string => {
  if (seg[0] === 'palette') {
    if (seg[1] === 'white' || seg[1] === undefined) return 'Pure white primitive';
    if (seg.length === 2) return `Pure ${seg[1]} primitive`;
    if (seg[1] === 'black-alpha' || seg[1] === 'white-alpha') return `${seg[1].startsWith('black') ? 'Black' : 'White'} at ${seg[2]}% alpha (composites over any surface)`;
    if (/-alpha$/.test(seg[1])) return `${seg[1].replace(/-alpha$/, '').replace(/-/g, ' ')} at ${seg[2]}% alpha — a brand glass fill`;
    return `${seg[1]} ramp — raw step ${seg[2]}`;
  }
  if (seg[0] === 'opacity') return 'Opacity scale primitive';
  // Not "grid": 1, 2, 3, 5, 6, 10, 18 and 30px are off the 4px grid (#3555 F6). The tree's own word.
  if (seg[0] === 'dimension') return `${seg[1]}px dimension primitive`;
  if (seg[0] === 'motion' && seg[1] === 'brand') return 'Brand-only motion value — set by this brand, outside the guaranteed names';
  if (seg[0] === 'motion') return seg[1] === 'easing' ? 'Easing curve primitive (cubic-bezier)' : seg[1] === 'spring' ? 'Spring primitive (damping / stiffness)' : seg[1] === 'spring-easing' ? 'Spring as a CSS linear() curve, for code that cannot run a spring' : seg[1] === 'spring-duration' ? 'Spring settle time — the duration its CSS curve plays over' : seg[1] === 'stagger' ? 'Stagger delay primitive' : 'Motion duration primitive';
  if (seg[0] === 'font') {
    if (seg[1] === 'family') return `Font family stack — ${seg[2]} role`;
    if (seg[1] === 'size') return `Font size primitive — ${seg[2]}px (rem)`;
    if (seg[1] === 'weight') return `Font weight primitive — numeric ${seg[2]} (reference tier)`;
    if (seg[1] === 'line-height') return `Line-height multiplier — ${seg[2]} (unitless)`;
    if (seg[1] === 'letter-spacing') return `Letter-spacing multiplier — ${seg[2]} (a multiplier of the font size; \`em\` in a stylesheet)`;
    if (seg[1] === 'typeface') return `Typeface primitive — ${seg[2]}`;
    if (seg[1] === 'underline') return `Link underline ${seg[2]} — a share of the font size (unitless; \`em\` in a stylesheet)`;
    return `Typography primitive — ${seg.slice(1).join(' ')}`;
  }
  // The layer count is the tree's, not a constant: the inset is one layer (#3555 F1).
  if (seg[0] === 'shadow') {
    const n = Array.isArray(node?.$value) ? node.$value.length : 1;
    return `Shadow / elevation composite — ${seg[1]} (${n}-layer, mode-aware)`;
  }
  return `${cap(seg[0])} primitive — ${seg.slice(1).join(' ')}`;
};

/** Refs inside a $value — a `{alias}` string, or alias strings in a composite object. */
const refsIn = (v: any): string[] => {
  if (typeof v === 'string') { const m = v.match(/^\{(.+)\}$/); return m ? [m[1]] : []; }
  if (v && typeof v === 'object') return Object.values(v).flatMap(refsIn);
  return [];
};

/** Where the tree lives relative to the sidecar — the note names it. `export_theme` writes the tree as
 *  `tokens.json`, not `<id>.tokens.json`, so it passes its own name (AI/A-17). */
export type AiMetadataOptions = { tokensFile?: string };

/** The sidecar's schema id. The JSON Schema at `schema/ai-metadata.schema.json` carries the same `$id`,
 *  and a test holds the two equal — bump both together when a field is added, renamed or removed, then record the
 *  version: `npx tsx packages/engine/lint-format-history.ts --accept --note "<what it adds>"` (#4458).
 *  0.6 — `motion_presets` (#2857). 0.7 — `icons`, the brand icon map (#3076). Later rows: `schema/format-history.json`. */
export const AI_METADATA_SCHEMA = 'prism3-ai-metadata/0.14';

/** The one normative sentence (AI/C-1) — a check a reader can run with `tokens.json` alone: resolve both
 *  roles in each mode, composite a translucent one over its ground, compare with the floor. `lint-voice.ts`
 *  matches this shape with its own pattern (not this function) and refuses any other `MUST`.
 *  #1779: the floor is stated PER MODE where the modes differ — a role contracted at 3:1 in light and dark and
 *  4.5:1 in high contrast says so ("… in light and dark modes, and 4.5:1 in hc-light and hc-dark modes."), naming each
 *  mode by its `tokens.json` id via `modeList`, so an agent never checks a
 *  high-contrast pair against the light floor. Where every mode holds one floor it says "in every mode", as
 *  before. Wording: DRAFT, the owner's call (#1779 OWNER DECISION). */
/** A contract minimum as the sentence states it — "4.5:1". Not `floorRatio` (`color.ts`, #3759): a min is exact, never measured. */
const minText = (n: number) => `${n}:1`;
/** Group `[mode, floor]` pairs by floor, in the order the floors first appear, modes in their own order. */
const floorGroups = (floors: [string, number][]): { min: number; modes: string[] }[] => {
  const groups: { min: number; modes: string[] }[] = [];
  for (const [m, min] of floors) (groups.find((g) => g.min === min) ?? (groups.push({ min, modes: [] }), groups[groups.length - 1])).modes.push(m);
  return groups;
};
const contrastRequirement = (role: string, token: string, floors: [string, number][], compositedOver?: string | string[], wash = !!compositedOver): string => {
  const groups = floorGroups(floors.filter(([, min]) => min > 0));
  // A mode where the role holds no minimum (#5976: a fill whose edge holds it) is not one the sentence can claim.
  const every = floors.every(([, min]) => min > 0);
  const first = groups[0];
  const rest = groups.slice(1);
  // "…, and 4.5:1 in hc-light and hc-dark" — the last group takes the "and"; any between take a comma.
  const tail = (lead: (min: number) => string) => rest.map((g, i) => `${i === rest.length - 1 ? ', and ' : ', '}${lead(g.min)} in ${modeList(g.modes)}`).join('');
  // #6001: a see-through surface sits on more than one ground, and each is named. `wash` is the role that is laid down; an
  // ink measured on one says what it is measured against, and what is behind that.
  const behind = compositedOver ? ` composited over ${listOr([compositedOver].flat())}` : '';
  if (compositedOver && wash) {
    const head = `MUST keep \`${token}\` at ${minText(first.min)} or more on \`${role}\`${behind}`;
    return rest.length ? `${head} in ${modeList(first.modes)}${tail((n) => `at ${minText(n)} or more`)}.` : every ? `${head}, in every mode.` : `${head}, in ${modeList(first.modes)}.`;
  }
  const head = `MUST clear ${minText(first.min)} against \`${token}\`${behind}`;
  return rest.length ? `${head} in ${modeList(first.modes)}${tail(minText)}.` : every ? `${head} in every mode.` : `${head} in ${modeList(first.modes)}.`;
};

/** A thin-tier entry (AI/D-1): identity, purpose and resolution, and the per-mode values when a mode
 *  lever moves it. `resolves_to` is the token's own `$value` — an alias, a composite, or a literal. */
type ThinEntry = { $description: string; meaning: string; when_to_use: string; avoid_when?: string; resolves_to: unknown; mode_overrides?: Record<string, unknown> };

/** #4204 A2: the controls that take each `control.size.*` part. Keyed by part, because no part belongs to all three: a
 *  checkbox has no dot or track. test.ts reads which component defs bind each part and holds the sentence to them. */
const CONTROL_PART: Record<string, string> = {
  height: 'The box edge of a checkbox and the circle of a radio',
  width: 'The track width of a switch',
  dot: 'The inner dot of a radio',
  inset: 'The gap between the thumb and the track of a switch',
  track: 'The track height of a switch',
  thumb: 'The thumb of a switch or slider',
  radius: 'The corner of a checkbox',
  'line-box': 'The height of one line of body text, for a mark or caret that sits on that line,',
  'label-inset': 'The offset that centers the first line of a checkbox or radio label on its control',
};
/** #4204 D4: what each duration step is for. The presets decide it (`preset.press` runs on `instant`, `preset.surface`,
 *  a dialog's entrance, on `moderate`), and the skill keeps `slow` and above for moments that replace the whole screen. */
const DURATION_USE: Record<string, string> = {
  instant: 'A press, or a color or opacity toggle.',
  fast: 'A hover, a selection, or a tooltip or popover opening.',
  normal: 'A small move, such as a switch thumb, a tab underline or an accordion panel.',
  moderate: 'A dialog, sheet or drawer entrance.',
  slow: 'A larger reveal, or a change that replaces the whole screen.',
  slower: 'A whole-screen change that needs longer than `motion.duration.slow`.',
  long: 'A whole-screen change that needs longer than `motion.duration.slower`.',
  longer: 'A whole-screen change that needs longer than `motion.duration.long`.',
  longest: 'A whole-screen change that needs longer than `motion.duration.longer`.',
  slowest: 'A whole-screen change that needs longer than `motion.duration.longest`, the longest step.',
};
/** #689 (Option A): which corner, stroke, ring part, curve or shadow to pick. One sentence per token, from the components
 *  that bind it. A component is named only where its def binds the token (or binds it under the brand setting the sentence
 *  names), and `#689 examples` in test.ts reads the defs to hold that. A new leaf with no sentence here gets the thin
 *  fallback at its use, which `#689 circular` fails by name. */
const RADIUS_USE: Record<string, string> = {
  none: 'A square corner, for a part that meets an edge, such as a full-bleed banner or a full-screen dialog. An image is square too.',
  sm: 'The corner of a status badge. Buttons and fields start from `radius.md`.',
  md: 'The corner of a tooltip or a contained banner, and of a button or a field unless the brand\'s control shape changes it. A popover uses `radius.lg`.',
  lg: 'The corner of a menu or a popover. A tooltip uses `radius.md`; a toast uses `radius.xl`.',
  xl: 'The corner of a toast. A menu or a popover uses `radius.lg`; a dialog uses `radius.2xl`.',
  '2xl': 'The corner of a dialog. Buttons and fields start from `radius.md`; the brand\'s control shape can change both.',
  '3xl': 'A larger corner than a dialog has, for a large container. No component uses it; a dialog uses `radius.2xl`.',
  round: 'The full round of a small, fixed-size part, such as a radio, a switch track or a count badge. A pill button uses `radius.capsule`.',
  capsule: 'The full round of a part that can be any height: a progress bar, or a button when the brand\'s control shape is pill. A radio or a switch track uses `radius.round`.',
  hairline: 'The corner of a button, field or checkbox when the brand\'s control shape is hairline. In the default shape, buttons and fields use `radius.md`.',
};
const BORDER_WIDTH_USE: Record<string, string> = {
  none: 'No stroke, for a side or a state that draws none, such as the sides of a full-bleed banner.',
  hairline: 'The default stroke: a divider, a field at rest or the edge of a contained banner. A checkbox or a selected tag uses `border-width.thick`.',
  thick: 'A stronger stroke: the edge of a checkbox or a radio, a selected tag, or the line under the selected tab. A divider uses `border-width.hairline`.',
  heavy: 'The thickness of a drawn bar: a progress track or a medium slider\'s track. For the edge of a box, use `border-width.hairline` or `border-width.thick`.',
  'x-heavy': 'The thickness of a large slider\'s track. A medium slider\'s track uses `border-width.heavy`.',
};
const FOCUS_RING_USE: Record<string, string> = {
  width: 'The thickness of the focus ring, and of a field\'s border while the field has focus. Its color is `color.border.focus`.',
  offset: 'The gap between a control and its focus ring, such as a button, a checkbox or a link. An accordion header, a menu item, a navigation item or a tab uses `focus.ring.offset-field`.',
  'offset-field': 'The gap where the ring sits on the element\'s own edge, so nothing around it clips it: an accordion header, a menu item, a navigation item or a tab. A button uses `focus.ring.offset`.',
  style: 'The line style of the focus ring. Keep it solid: dashed and dotted lines break up at small sizes.',
};
const EASING_USE: Record<string, string> = {
  default: 'A change in place, such as a hover, a switch thumb moving or an accordion opening. Something that arrives takes `motion.easing-role.enter`.',
  enter: 'Something arriving, such as a dialog, toast or tooltip opening: it slows into place. When it leaves, use `motion.easing-role.exit`.',
  exit: 'Something leaving, such as a dialog, toast or tooltip closing: it speeds up as it goes. When it arrives, use `motion.easing-role.enter`.',
  emphasized: 'A rare moment that should stand out. No motion preset uses it by default; a change in place takes `motion.easing-role.default`.',
};
/** A shadow is a primitive with no `when_to_use`, so its choice is in `consume`, where the reader is told it may be used directly. */
const SHADOW_USE: Record<string, string> = {
  xs: 'the smallest lift. No component uses it',
  sm: 'a small lift, one step above `shadow.xs`. No component uses it',
  md: 'a medium lift, one step below a menu. No component uses it; a menu uses `shadow.lg`',
  lg: 'a menu, popover or toast, which floats over the page. A dialog uses `shadow.xl`',
  xl: 'a dialog, the deepest shadow a component uses. A menu, popover or toast uses `shadow.lg`',
  '2xl': 'the largest lift, one step above a dialog. No component uses it; a dialog uses `shadow.xl`',
};
/** #5741: the shared sentence part, then where the choice is made. The step a brand setting moves away from says where to. */
const iconWhen = (step: string): string => `${cap(iconSizeUse(step))}.${ICON_SIZE_USE[step]?.icon?.some((u) => u.byDefault)
  ? ' Where the brand sets the medium button\'s label and icon to Small, that button takes `icon.size.2xs`.' : ''} Inside a component, its spec sets this step.`;
/** #5837: a control height, by who takes it. The two end steps have no control: `xs` nothing, `xl` a labeled vertical divider. */
const sizeWhen = (step: string, prop: string): string => {
  const use = prop === 'height' ? sizeHeightUse(step) : undefined;
  if (use) return `The height of ${use}.${step === 'md' ? ' In code a medium text field keeps a tap area of `size.md.min-height`, 44px or more at every density.' : ''}`;
  if (prop === 'height' && step === 'xs') return 'A height below a small button\'s. No component uses it; a small button uses `size.sm.height`.';
  if (prop === 'height' && step === 'xl') return 'A height above a large button\'s. No control uses it: only a vertical divider with a label is this tall.';
  return `The ${prop} of the ${step} control size.`;
};
/** #4204 D4: what a space step is for, by the size band it sits in. */
const spaceUse = (step: string): string => {
  const n = Number(step);
  return n === 0 ? 'No padding, gap or margin.'
    : n < 100 ? 'The tightest gaps inside one control or message, such as an icon beside its text.'
    : n < 250 ? 'Padding and gaps inside one component, such as a field, a list row or a toast.'
    : n < 500 ? 'Padding inside a large container, such as a card or dialog, and gaps between components.'
    : n < 900 ? 'Gaps between groups of components.'
    : 'Gaps between the sections of a page.';
};

/** Which thin tier a tree path belongs to, and the prose for it — or nothing when the path is not a
 *  thin role. Keyed by the path's own family, so a new leaf in a known family is covered on arrival. */
const thinRole = (path: string): { tier: 'layout' | 'motion' | 'typography'; meaning: string; when: string; avoid?: string } | undefined => {
  const s = path.split('.');
  const last = s[s.length - 1];
  const tail = (n: number) => s.slice(n).join('.');
  if (s[0] === 'space') return { tier: 'layout', meaning: `Spacing step ${last}`, when: `${spaceUse(last)} Inside a component, its spec sets this step. Reference the step, not its pixel value, so a brand re-scale reflows every consumer.` };
  if (s[0] === 'radius') return { tier: 'layout', meaning: `Corner-radius role — ${last}`, when: RADIUS_USE[last] ?? `The ${last} corner.` };
  // #2869: the glass blur is a role with a literal value, the background half of the glass treatment.
  if (s[0] === 'blur') return { tier: 'layout', meaning: `Background-blur radius — ${last}`, when: 'The background blur behind a glass band over a photograph (`backdrop-filter: blur()` in code). Its fill is `color.glass.surface`.' };
  if (s[0] === 'border-width') return { tier: 'layout', meaning: `Border-width role — ${last}`, when: BORDER_WIDTH_USE[last] ?? `The ${last} border width.` };
  if (s[0] === 'focus' && s[1] === 'ring') return { tier: 'layout', meaning: `Focus-ring geometry — ${tail(2)}`, when: FOCUS_RING_USE[tail(2)] ?? `The ${tail(2)} of the focus ring.` };
  // #689, #5742: `min-height` is the touch-target floor, not a step's own height. Fields draw at their own step since #5976.
  if (s[0] === 'size' && last === 'min-height') return { tier: 'layout', meaning: `Control size step ${s[1]} — ${s[2]}`, when: 'The smallest height of a touch target, 44px or more at every density. A menu item, a navigation item and a slider take it, so each keeps a full-size target. A button and a field take the height of their own step, such as `size.md.height`, and in code a medium field keeps a tap area this tall.' };
  if (s[0] === 'size' && s.length === 3) return { tier: 'layout', meaning: `Control size step ${s[1]} — ${s[2]}`, when: sizeWhen(s[1], s[2]) };
  if (s[0] === 'control' && s[1] === 'size') return { tier: 'layout', meaning: `Selection-control geometry, ${s[2]} step — ${tail(3)}`, when: `${CONTROL_PART[tail(3)] ?? `The ${tail(3)} of a selection control`} at the ${s[2]} step.` };
  // #2586 (Q282 A): the one non-composite leaf under `type.*`, a baked line box beside the composites it measures.
  // Layout tier, beside its body twin `control.size.*.line-box`: it is a box height, a dimension and not a type
  // style, so it carries no composite and no `avoid_when` the typography tier requires.
  if (s[0] === 'type' && s.length === 4 && last === 'line-box') return { tier: 'layout', meaning: `${cap(s[1])} line height, ${s[2]} — one line of the ${s[1]} ${s[2]} type`, when: s[1] === 'body' ? 'The least height of the box a control beside a body label sits in (an option row\'s control cell), so the control stays on the label\'s first line.' : s[1] === 'caption' ? 'The box a mark beside a caption centers in, such as a small inline status dot, so it stays on the caption\'s first line.' : 'The box a glyph beside a title centers in, so it stays on the title\'s first line.' };
  if (s[0] === 'icon' && s[1] === 'size') return { tier: 'layout', meaning: `Icon size step ${last}`, when: iconWhen(last) };
  if (s[0] === 'grid' && s.length === 3) return { tier: 'layout', meaning: `Layout grid ${s[2]} at the ${s[1]} breakpoint`, when: `The ${s[2]} of the page layout grid from the ${s[1]} breakpoint up.` };
  if (s[0] === 'motion') {
    // The spinner's turn is a loop period, not a transition, and its reduced value is SLOWER, not shorter (#1670).
    // The progress bar's sweep, the same kind of loop period (#2670).
    if (s[1] === 'duration' && last === 'sweep') return { tier: 'motion', meaning: 'Motion duration role — one pass of an indeterminate progress bar', when: 'The period of the moving segment on an indeterminate progress bar, one pass across the track, repeated. Under reduced motion, use `motion.duration-reduced.sweep`, a slower pass.' };
    if (s[1] === 'duration-reduced' && last === 'sweep') return { tier: 'motion', meaning: 'Reduced-motion duration role — one slow pass of an indeterminate progress bar', when: 'The period of an indeterminate progress bar\'s sweep when the user prefers reduced motion: slower, never stopped, because the moving segment is the only sign the work is continuing.' };
    if (s[1] === 'duration' && last === 'spin') return { tier: 'motion', meaning: 'Motion duration role — one full turn of a spinner', when: 'The period of a spinner\'s rotation, run linear and infinite. Under reduced motion, use `motion.duration-reduced.spin`, a slower turn.' };
    if (s[1] === 'duration-reduced' && last === 'spin') return { tier: 'motion', meaning: 'Reduced-motion duration role — one slow turn of a spinner', when: 'The period of a spinner\'s rotation when the user prefers reduced motion: slower, never stopped, because the turn is what shows work continuing.' };
    if (s[1] === 'duration') return { tier: 'motion', meaning: `Motion duration role — ${last}`, when: `${DURATION_USE[last] ?? 'How long a transition runs.'} Under reduced motion, use \`motion.duration-reduced.${last}\`.` };
    if (s[1] === 'duration-reduced') return { tier: 'motion', meaning: `Reduced-motion duration role — ${last}`, when: `The duration of \`motion.duration.${last}\` when the user prefers reduced motion.` };
    if (s[1] === 'easing-role') return { tier: 'motion', meaning: `Easing role — ${last}`, when: `${EASING_USE[last] ?? `The ${last} easing.`} Reference the role, not the curve it maps to.` };
    // #2857 (Q-MS1 A): the preset tier, the names an agent binds. Each slot aliases a role, curve, spring or step.
    if (s[1] === 'preset' && s.length === 3) return undefined;
    // An arriving preset's exit half (#2857, Q-PT3 A): the same slots, for the change that takes the thing away.
    if (s[1] === 'preset' && s[3] === 'exit' && s.length === 4) return undefined;
    if (s[1] === 'preset' && s[3] === 'exit' && last === 'transition') return { tier: 'motion', meaning: `Motion preset ${s[2]}, exit — its transition composite`, when: `A whole ${s[2]} exit, the change that takes the thing away: its duration, easing and delay together. Apply it whole.` };
    if (s[1] === 'preset' && s[3] === 'exit' && last === 'duration') return { tier: 'motion', meaning: `Motion preset ${s[2]}, exit — duration`, when: `How long a ${s[2]} exit runs, ${EVEN_EXIT_PRESETS.includes(s[2]!) ? 'the same as its entrance' : 'shorter than its entrance'} by default. Under reduced motion, use \`motion.preset.${s[2]}.exit.duration-reduced\`.` };
    if (s[1] === 'preset' && s[3] === 'exit' && last === 'duration-reduced') return { tier: 'motion', meaning: `Motion preset ${s[2]}, exit — reduced-motion duration`, when: `The duration of a ${s[2]} exit when the user prefers reduced motion: a short fade, derived from the exit's duration.` };
    if (s[1] === 'preset' && s[3] === 'exit' && last === 'easing') return { tier: 'motion', meaning: `Motion preset ${s[2]}, exit — easing`, when: `The easing of a ${s[2]} exit. Reference the preset, not what it points at. Under reduced motion a spring here gives way to a curve.` };
    if (s[1] === 'preset' && s[3] === 'exit' && last === 'delay') return { tier: 'motion', meaning: `Motion preset ${s[2]}, exit — delay`, when: `How long a ${s[2]} exit waits before it starts. Under reduced motion it doesn't wait, unless it is the hold.` };
    if (s[1] === 'preset' && last === 'transition') return { tier: 'motion', meaning: `Motion preset ${s[2]} — its transition composite`, when: `A whole ${s[2]} change: its duration, easing and delay together. Apply it whole.` };
    if (s[1] === 'preset' && last === 'duration') return { tier: 'motion', meaning: `Motion preset ${s[2]} — duration`, when: `How long a ${s[2]} change runs. Under reduced motion, use \`motion.preset.${s[2]}.duration-reduced\`.` };
    if (s[1] === 'preset' && last === 'duration-reduced') return { tier: 'motion', meaning: `Motion preset ${s[2]} — reduced-motion duration`, when: `The duration of a ${s[2]} change when the user prefers reduced motion: a short fade, derived from the preset's duration.` };
    if (s[1] === 'preset' && last === 'easing') return { tier: 'motion', meaning: `Motion preset ${s[2]} — easing`, when: `The easing of a ${s[2]} change. Reference the preset, not what it points at. Under reduced motion a spring here gives way to a curve.` };
    if (s[1] === 'preset' && last === 'delay') return { tier: 'motion', meaning: `Motion preset ${s[2]} — delay`, when: `How long a ${s[2]} change waits before it starts. Under reduced motion it doesn't wait, unless it is the hold.` };
    if (s[1] === 'delay') return { tier: 'motion', meaning: `Motion delay — ${last}`, when: last === 'min-show' ? 'The least time a shown busy indicator stays, so it does not flash. The same at every tempo.' : last === 'hide' ? 'How long a tooltip stays after the pointer leaves, so the pointer can move onto it. The same at every tempo.' : last === 'skip' ? 'After one tooltip closes, how long the next shows at once, with no delay and no animation. The same at every tempo.' : last === 'hold' ? 'How long a swapped label, such as a confirmation, stays before the first one returns. The same at every tempo.' : 'How long a tooltip or a busy indicator waits before it shows, so a fast result shows nothing. The same at every tempo.' };
    if (s[1] === 'distance') return { tier: 'motion', meaning: `Motion distance — ${last}`, when: 'The small offset an element travels as it enters or leaves, such as a toast sliding in.' };
    if (s[1] === 'stagger') return { tier: 'motion', meaning: 'Stagger delay role', when: 'The delay between items that animate in sequence.' };
  }
  if (s[0] === CORE_TIER && s[1] === 'font') {
    const avoid = 'Do not apply it on its own — a type style sets it together with the size and weight it was chosen for.';
    if (s[2] === 'family') return { tier: 'typography', meaning: `Font family role — ${last}`, when: `The typeface stack for ${last} type. Reach for it through a type style (\`type.*\`).`, avoid };
    if (s[2] === 'line-height-role') return { tier: 'typography', meaning: `Line-height role — ${last}`, when: 'A line-height multiplier, named by purpose. Reach for it through a type style (`type.*`).', avoid };
    if (s[2] === 'letter-spacing-role') return { tier: 'typography', meaning: `Letter-spacing role — ${last}`, when: 'A letter-spacing multiplier of the font size, named by purpose. Reach for it through a type style (`type.*`).', avoid };
  }
  return undefined;
};

/** The ground steps that can supply an ink's floor, most likely first. The engine records the floor as a
 *  bare palette step (`neutral.050`), which is not a role an agent can bind (AI/A-4); this is the order
 *  in which a role standing on that step is looked for. */
const FLOOR_ROLES = ['background.secondary', 'background.primary', 'background.tertiary', 'foreground.primary', 'foreground.secondary', 'foreground.tertiary'];

export const buildAiMetadata = (theme: Theme, tree: any, opts: AiMetadataOptions = {}) => {
  const root = theme.root;
  const brand = tree?.[root] ?? {};
  const tokensFile = opts.tokensFile ?? `${theme.id}.tokens.json`;

  // ---- semantic tier (rich) ----
  const modes = resolveAllModes(theme);
  const byRole: Record<string, Record<string, ResolvedRole>> = {};
  for (const m of modes) for (const [k, r] of Object.entries(m.roles)) (byRole[k] ??= {})[m.mode] = r;
  const known = (r: string) => r in byRole;
  const modeNames = modes.map((m) => m.mode);
  const lightRoles = modes.find((m) => m.mode === 'light')?.roles ?? {};
  // #6001: a surface role laid down as a tint (`foreground.<status>-subtle` in dark). A wash that states its own pair
  // (`ink-on-composite`) already names its ground, so it is not one of these.
  const seeThroughModes = (role: string): string[] => modeNames.filter((m) => {
    const r = byRole[role]?.[m];
    return !!r?.tint && (r.alpha ?? 1) < 1 && r.model !== 'ink-on-composite';
  });
  const nodeAt = (path: string) => path.split('.').reduce((o: any, k) => o?.[k], brand);

  const colorRoles: Record<string, AiToken> = {};
  for (const [roleKey, perMode] of Object.entries(byRole)) {
    // #1140: an inverse role is its page twin with one leading segment, so it is split, described and
    // meant AS its page twin, then decorated. Everything downstream of `pageKey` is ground-agnostic.
    const inverse = roleKey.startsWith(`${INVERSE_GROUP}.`);
    const pageKey = inverse ? roleKey.slice(INVERSE_GROUP.length + 1) : roleKey;
    const [group, variant, state] = pageKey.split('.');
    const light = perMode.light;
    // Names come in page spelling and are measured on THIS role's ground.
    const real = (name: string) => (inverse ? toInverse(name, known) : name);
    const ctx: Ctx = {
      min: (r) => byRole[real(r)]?.light?.min ?? 0,
      failing: (ink, ground, min) => modeNames.filter((m) => {
        const i = byRole[real(ink)]?.[m], g = byRole[real(ground)]?.[m];
        // A translucent role, or one missing in a mode, cannot be verified — so it does not hold.
        if (!i || !g || (i.alpha ?? 1) < 1 || (g.alpha ?? 1) < 1) return true;
        return contrast(hexToRgb(i.hex), hexToRgb(g.hex)) < min;
      }),
      floorMin: (r) => {
        const floors = Object.values(byRole[real(r)] ?? {}).map((x) => x.min).filter((m) => m > 0);
        return floors.length ? Math.min(...floors) : 0;
      },
      has: (r) => r in byRole,
      surfaces: inverse || !known(RAISED) ? LADDER : [...LADDER, RAISED],
      liftsInDark: liftsInDark(theme),
      seeThrough: (r) => seeThroughModes(real(r)),
      failingOver: (ink, tint, under) => {
        const minIn = (m: string): number => { const i = byRole[real(ink)][m]; return i.alsoAgainst?.against === real(tint) ? i.alsoAgainst.min : i.min; };
        const failed = seeThroughModes(real(tint)).filter((m) => {
          const t = byRole[real(tint)][m], seen = composite(hexToRgb(byRole[real(under)][m].hex), hexToRgb(t.hex), emittedAlpha(t.alpha!, theme.colorFormat));
          return contrast(hexToRgb(byRole[real(ink)][m].hex), seen) < minIn(m);
        });
        return { modes: failed, min: failed.length ? Math.max(...failed.map(minIn)) : 0 };
      },
      belowFloor: (ink) => (inverse || !known(RAISED) ? LADDER : [...LADDER, RAISED]).filter((s) => modeNames.some((m) => {
        const i = byRole[real(ink)]?.[m], page = byRole[real('background.primary')]?.[m], g = byRole[real(s)]?.[m];
        if (!i || !page || !g) return false;
        // The floor is a role (the inverse floor) or a bare palette step a page tier stands on.
        const fl = byRole[i.against]?.[m] ?? FLOOR_ROLES.map(real).map((f) => byRole[f]?.[m]).find((x) => x?.path.endsWith(`.palette.${i.against}`));
        if (!fl || fl.path === page.path) return false;
        return contrast(hexToRgb(page.hex), hexToRgb(g.hex)) > contrast(hexToRgb(page.hex), hexToRgb(fl.hex)) + 1e-9;
      })),
    };
    // interactive.<color>.<slot>.<state?> carries a 4th segment — describe it whole.
    const base = group === 'interactive'
      // The slider halo (#5185) is one segment deeper still, `indicator.halo.<state>`: its slot is the halo.
      ? (state === 'indicator' && pageKey.split('.')[3] === 'halo'
        ? describeInteractive(variant, 'indicator-halo', pageKey.split('.')[4], ctx, inverse)
        : describeInteractive(variant, state, pageKey.split('.')[3], ctx, inverse))
      : group === 'glass' ? describeGlass(variant, theme.glassRoles, describe(group, variant, state, ctx))
      : describe(group, variant, state, ctx);
    const d = inverse
      ? onInverseGround(base, pageKey, known)
      : { ...base, avoid_when: [base.avoid_when, base.page_note, base.floor_note].filter(Boolean).join(' ') };
    const mode_overrides: AiToken['mode_overrides'] = {};
    // A TINTED WASH (#1614) is its fill at an opacity step: `r.path` is the OPAQUE fill's palette step, so naming it
    // alone would hand an agent the wrong color. State the tint the way the token tree does (`$extensions.prism3.tint`):
    // the fill role and the opacity token. Every overlay-neutral brand carries one since 2026-09-29.
    for (const [mode, r] of Object.entries(perMode))
      mode_overrides[mode] = r.tint ? { color: `{${root}.color.${r.tint.fill}}`, opacity: `{${root}.opacity.${r.tint.opacity}}` } : `{${r.path}}`;
    // what it SIGNIFIES / is for. The inverse ground is a suffix on the page role's meaning, for the
    // same reason the prose is decorated rather than rewritten: the role signifies the same thing.
    const meaning = (group === 'interactive' ? 'Interactivity / actions' : genMeaning(group, variant)) + (inverse ? ' (inverse band)' : '');
    const ai: AiToken = {
      // what it IS — the token's own description, copied, so one token has one answer (AI/A-22). The
      // sidecar used to generate a second, vaguer one that dropped facts such as a veil's opacity.
      $description: nodeAt(`color.${roleKey}`)?.$description ?? meaning,
      meaning,
      when_to_use: d.when_to_use,
      avoid_when: d.avoid_when,
      mode_overrides,
    };
    for (const f of RELATIONS) if (d[f]?.length) ai[f] = d[f];
    if (d.limit) ai.usage_limit = {
      use_for: ['large-text', 'icons', 'non-essential-text'],
      floor: `${ctx.floorMin(pageKey)}:1`,
      body_text_floor: `${BODY_FLOOR}:1`,
      large_text: { ...LARGE_TEXT },
      ...(d.limit.alt ? { body_text_alternative: d.limit.alt } : {}),
    };
    // `contrast_with` names the token the ratio was measured WITH — for a translucent wash that is
    // `legibleFor`, the ink that must survive on the composited result.
    //
    // This is a MIGRATION, not a bug fix, and the distinction is worth keeping straight: the old
    // `light.against` was already correct here, because `against` on an overlay HELD the ink. This
    // field wanted the ink and `against` happened to be carrying it. Verified rather than assumed —
    // every emitted `contrast_with.token` is byte-identical across this change. What #963 moves is
    // `against` itself, to mean the ground on every role; so this line has to follow, or it would
    // start naming the page where it used to name the ink. The emitted output not moving is the
    // evidence it followed correctly.
    //
    // `composited_over` is the genuinely new part, and it closes a real gap: "4.5:1 with
    // text.primary" was never actionable on its own, because which ground the wash sat on to make
    // that true was recorded nowhere an agent could read.
    //
    // A floor recorded as a bare palette step is named by the ROLE standing on it (AI/A-4) — in every
    // committed brand that is `background.secondary`. With no such role the full primitive path is
    // named instead, which resolves but is not a role; the sidecar gate refuses that for a committed brand.
    const asRole = (against: string): string => {
      if (known(against)) return against;
      const onFloor = FLOOR_ROLES.map(real).find((r) => byRole[r]?.light?.path.endsWith(`.palette.${against}`));
      return onFloor ?? `${CORE_TIER}.palette.${against}`;
    };
    if (light.min > 0) {
      const composite = light.model === 'ink-on-composite';
      const token = composite ? light.legibleFor : asRole(light.against);
      const over = composite ? asRole(light.against) : undefined;
      ai.contrast_with = [{
        token,
        min: `${light.min}:1`,
        ratio: floorRatio(light.ratio),    // #3759: floored, like every printed ratio
        ...(over ? { composited_over: over } : {}),
        requirement: contrastRequirement(roleKey, token, modeNames.map((m) => [m, perMode[m]?.min ?? 0]), over),
      }];
    }
    // A role's SECOND contracted pair (`alsoAgainst`, #1745) — `inverse.foreground.tertiary` under its label
    // `inverse.text.primary` — is stated from both ends, so an agent reading either token learns the bar.
    // Appended after the role's own pair: `contrast_with[0]` stays the pair the role is placed in, which is
    // what the relation checks read. The ratio is measured here from the light values; the engine stores none.
    // #1779: its floor is read per mode too, from whichever end carries the `alsoAgainst`.
    const second: { token: string; min: number; partnerHex: string; floors: [string, number][] }[] = [];
    if (light.alsoAgainst && byRole[light.alsoAgainst.against]?.light)
      second.push({ token: light.alsoAgainst.against, min: light.alsoAgainst.min, partnerHex: byRole[light.alsoAgainst.against].light.hex,
        floors: modeNames.map((m) => [m, perMode[m]?.alsoAgainst?.min ?? 0]) });
    for (const [k, pm] of Object.entries(byRole)) {
      const a = pm.light?.alsoAgainst;
      if (a && a.against === roleKey) second.push({ token: k, min: a.min, partnerHex: pm.light.hex, floors: modeNames.map((m) => [m, pm[m]?.alsoAgainst?.min ?? 0]) });
    }
    for (const c of second) {
      const min = `${c.min}:1`;
      const wash = seeThroughModes(roleKey).length > 0;
      // #6413: a see-through tint is measured as it shows: the worst of the surfaces it is held over, never its own full color.
      const tint = seeThroughModes(roleKey).includes('light') ? roleKey : seeThroughModes(c.token).includes('light') ? c.token : undefined;
      const ratio = floorRatio(tint
        ? contrastOnSurface(hexToRgb(tint === roleKey ? c.partnerHex : light.hex), lightRoles, tint, theme.colorFormat)
        : contrast(hexToRgb(light.hex), hexToRgb(c.partnerHex)));
      const over = wash || seeThroughModes(c.token).length ? [...QUIET_STATUS_GROUNDS] : undefined;
      (ai.contrast_with ??= []).push({ token: c.token, min, ratio, ...(over ? { composited_over: over } : {}), requirement: contrastRequirement(roleKey, c.token, c.floors, over, wash) });
    }
    colorRoles[roleKey] = ai;
  }

  // #6002: an ink a surface names as one of its main inks lists that surface back, so `sits_on` is the whole answer.
  for (const [ground, e] of Object.entries(colorRoles)) for (const ink of e.carries ?? []) {
    const back = (colorRoles[ink].sits_on ??= []);
    if (!back.includes(ground)) back.push(ground);
  }

  // ---- primitive tier (simplified) + the reverse alias index (aliased_by) ----
  // Walk the whole tree once: collect leaves, and build path → [referrers] from
  // every alias (colour semantics, dimension semantics, transitions, scrim, …) so
  // each primitive carries the bidirectional graph for impact analysis.
  const leaves: { path: string; node: any }[] = [];
  const walk = (o: any, p: string[]) => {
    if (o && typeof o === 'object') {
      if (o.$type !== undefined) { leaves.push({ path: p.join('.'), node: o }); return; }
      for (const [k, v] of Object.entries(o)) if (!k.startsWith('$')) walk(v, [...p, k]);
    }
  };
  walk(brand, []);
  const strip = (ref: string) => (ref.startsWith(root + '.') ? ref.slice(root.length + 1) : ref);
  // Every ref a leaf makes — not just `$value`, but its per-mode (dark/HC) overrides AND a fluid
  // composite's responsive size refs (M-10). Without these, a primitive consumed SOLELY by a dark
  // override (or a fluid mobile size) shows zero consumers — contradicting the sidecar's own
  // "cannot drift" claim and hiding a load-bearing dark-side step from impact analysis.
  const allRefsOf = (node: any): string[] => {
    const refs = [...refsIn(node.$value)];
    const modeOv = node.$extensions?.prism3?.modes;
    if (modeOv && typeof modeOv === 'object' && !Array.isArray(modeOv)) for (const mv of Object.values(modeOv)) refs.push(...refsIn((mv as any)?.$value));
    const phone = node.$extensions?.prism3?.phone?.aliasOf;   // what a preset's slot points at on a phone (#1756)
    if (phone) refs.push(phone);
    const resp = node.$extensions?.prism3?.responsive;
    if (resp?.fluid) for (const e of [resp.min, resp.max]) { const m = String(e?.ref ?? '').match(/^\{(.+)\}$/); if (m) refs.push(m[1]); }
    return refs;
  };
  // Direct reverse edges (target → tokens that reference it directly).
  const directBy: Record<string, string[]> = {};
  for (const { path, node } of leaves) for (const ref of allRefsOf(node)) (directBy[strip(ref)] ??= []).push(path);
  // TRANSITIVE closure: a primitive's referrers include indirect ones too, so the
  // two-hop weight chain (composite → weight-role → numeric) is visible — the KB's
  // "re-map a brand's weights, every composite reflows" payoff is now provable from
  // the index. Without this, font.weight.700 would list only weight-role.strong and
  // hide the 15 composites that actually consume it.
  const aliasedBy: Record<string, string[]> = {};
  for (const target of Object.keys(directBy)) {
    const acc = new Set<string>();
    const visit = (t: string) => { for (const r of directBy[t] ?? []) if (!acc.has(r)) { acc.add(r); visit(r); } };
    visit(target);
    aliasedBy[target] = [...acc].sort();
  }

  const primitives: Record<string, AiPrimitive> = {};
  for (const { path, node } of leaves) {
    if (refsIn(node.$value).length > 0) continue;       // skip aliases/composites — primitives only
    // A SEMANTIC COLOR ROLE whose `$value` is a literal is still a role, described above in `color`: the tinted wash
    // (#1614) carries its composite as a literal, and Tag binds it (2026-09-29). Listing it here would tell an agent
    // "private primitive — prefer a semantic token" about the very semantic token a component binds.
    if (path.startsWith('color.') && path.slice('color.'.length) in colorRoles) continue;
    if (thinRole(path)) continue;                        // a role with a literal value (`grid.md.columns`) is still a role
    // The palette, font and dimension primitives live under `core.` (CORE_TIER, theme.ts). Dispatch on
    // the family BELOW it — before #1623 (AI/A-1) every branch keyed on `seg[0]`, which is `core` for all
    // three, so 946 entries read "core primitive", none carried `intent`, and `consume` fell back.
    const full = path.split('.');
    const seg = full[0] === CORE_TIER ? full.slice(1) : full;
    const intent = colorIntent(seg, node);
    const p: AiPrimitive = {
      $description: node.$description,
      meaning: primMeaning(seg, node),
      ...(intent ? { intent } : {}),
      tier: 'primitive',
      // #2942 — no composite carries the underline (DTCG's typography type has no field for it), so code reads it here.
      consume: seg[0] === 'font' && seg[1] === 'underline'
        ? `Consumable — multiply it by \`1em\` for \`${seg[2] === 'thickness' ? 'text-decoration-thickness' : 'text-underline-offset'}\` on every underlined link type style. Absent when the brand leaves it to the font, which reads as auto.`
        : seg[0] === 'shadow' ? shadowConsume(seg, node)
        // #3555 Q-MD3 A: a duration step is the value a role resolves to, never a binding. prism3-motion R1 and
        // lint-motion-literals refuse it, so the sidecar points at the roles instead of calling it consumable.
        : seg[0] === 'motion' && seg[1] === 'duration-ms' ? 'Private primitive — reference a `motion.duration.*` role (or its `motion.duration-reduced.*` twin), not the raw step.'
        : layoutConsume(seg, node) ?? CONSUME[seg[0]] ?? 'Private primitive — prefer a semantic token.',
    };
    const by = aliasedBy[path];
    if (by && by.length) p.aliased_by = [...new Set(by)].sort();
    primitives[path] = p;
  }

  // ---- typography tier (composites + weight roles) ----
  // The consumer-facing type styles + the function-named weight roles. Without
  // this the agent surface would omit the entire typography semantic layer (and
  // aliased_by would dangle references at entries that don't exist in the file).
  const TYPE_DESC: Record<string, { desc: string; when: string; avoid: string }> = {
    display: { desc: 'hero / marketing display type', when: 'Large expressive headlines and hero moments.', avoid: 'Do not use for product-UI headings (use title) or running text (use body).' },
    title: { desc: 'heading type — visual hierarchy, decoupled from DOM level', when: 'Section and page headings; pick the size for visual prominence and set the DOM level (h1–h6) by document structure independently.', avoid: 'Do not bind the size to a heading level; do not use for running text (use body).' },
    body: { desc: 'running text / default UI copy', when: 'Paragraphs, descriptions, and default interface text.', avoid: 'Do not use for headings (use title/display) or dense control labels (use label).' },
    label: { desc: 'UI label type — buttons, form labels, tabs, tags', when: 'Control and form labels, button text, tabs, tags, badges.', avoid: 'Do not use for running text (use body).' },
    caption: { desc: 'caption / secondary small text', when: 'Image captions, helper text, metadata, footnotes.', avoid: 'Do not use for primary reading text (use body).' },
    eyebrow: { desc: 'eyebrow / kicker — small uppercase label above a heading', when: 'A short label sitting above a title or hero (a "kicker").', avoid: 'Do not use as the heading itself (use title) or for body copy.' },
    code: { desc: 'monospace / code type', when: 'Inline code, code blocks, and column-aligned values.', avoid: 'Do not use for prose (use body).' },
  };
  // body/xs is the one rung whose use is not its group's (#2266, owner Q78 A and Q101 A): metadata, never running text.
  const BODY_XS = {
    when: 'Secondary text and metadata set among body text: a timestamp, a count, a file size, a meta line under an item. It keeps body\'s line height, so it sits on the body rhythm.',
    avoid: 'Do not use for running text (use `type.body.sm` or larger). For small print that stands on its own (an image caption, helper text, a footnote), use `type.caption.lg`.',
  };
  // STRIKETHROUGH IS A MODIFIER, NOT A STYLE (#2340, owner Q150 D): body and caption carry the guidance, since a
  // was-price or a zeroed-out line is set in them. No composite is minted for it; the meaning lives in the hidden text.
  // How to apply it differs by surface, so that half is DATA keyed by surface (#2411, owner Q167 call 3), never
  // prose naming one tool: `when_to_use` keeps only the rule that holds everywhere.
  const STRIKE = {
    when: 'Struck text, such as a was-price beside a sale price, is this style plus a line-through modifier; its strikethrough modifier field says how to apply it on each surface. The line says nothing to a screen reader, so add visually hidden text ("Original price:", "Sale price:").',
    avoid: 'Do not look for or mint a strikethrough style: none exists, and strikethrough stays a modifier on this one.',
    modifiers: { strikethrough: {
      code: '`<del>` or `<s>`, with `text-decoration-line: line-through`.',
      figma: 'A strikethrough override on the applied style.',
    } },
  };
  const typography: Record<string, any> = {};
  for (const c of theme.typography.composites) {
    const xs = c.group === 'body' && c.variant === 'xs';
    const d = xs ? { ...TYPE_DESC.body, ...BODY_XS } : TYPE_DESC[c.group];
    const struck = (c.group === 'body' || c.group === 'caption') && !c.link;
    // `resolves_to` is the EMITTED composite's own `$value` (AI/A-2). Re-deriving the paths here drifted:
    // line height and letter spacing named `line-height.*` / `letter-spacing.*` long after the
    // composites moved to the `-role` steps, so 155 styles pointed at tokens that do not exist.
    const emitted = nodeAt(`type.${c.path}`)?.$value;
    const resolves: Record<string, string> = emitted && typeof emitted === 'object' ? { ...emitted } : {};
    // #1296 — an italic-default category's bare composites are italic too; same reading as tree.ts.
    if ((c.italic || c.italicDefault) && resolves.fontStyle === undefined) resolves.fontStyle = 'italic';
    if (c.textCase !== 'none' && resolves.textCase === undefined) resolves.textCase = c.textCase;
    if (c.link && resolves.textDecoration === undefined) resolves.textDecoration = 'underline';
    // Key by the real tree path (`type.<path>`) so aliased_by references resolve.
    typography[`type.${c.path}`] = {
      // The token's own `$description`, copied as the color tier copies (AI/A-22, #3555 G2): the regenerated sentence
      // lost the face, line height, tracking and fluid range, and `body.xs`'s link variants lost "underlined".
      $description: nodeAt(`type.${c.path}`)?.$description ?? (xs ? BODY_XS_DESCRIPTION : `${cap(d.desc)}${c.italic ? ' (italic variant)' : ''}${c.link ? ' (underlined link variant)' : ''}.`),
      meaning: `Type style — ${c.group}${c.variant ? ' ' + c.variant : ''} ${c.weightRole}${c.italic ? ' italic' : ''}${c.link ? ' link' : ''} (${c.sizePx}px, ${c.group} face${c.textCase !== 'none' ? `, ${c.textCase}` : ''})`,
      // #2324: a label's underlined variant is a text button's label, in the button's own ink, never a `text.link.*` link.
      when_to_use: c.link && c.group === 'label'
        ? 'The label of a button at the text appearance, at rest and in every state. The underline is fixed.'
        : c.link ? `${d.when} The underlined link variant — pair with a \`text.link.*\` color.`
        : struck ? `${d.when} ${STRIKE.when}` : d.when,
      // AI/A-16: name the non-link twin as a path — `strong-link` pairs with `strong`, not the default.
      avoid_when: c.link && c.group === 'label'
        ? `Do not use for a filled or outline button's label (use \`type.${c.path.replace(/-link$/, '')}\`).`
        : c.link ? `Do not use for non-link text (use \`type.${c.path.replace(/-link$/, '')}\`).`
        : struck ? `${d.avoid} ${STRIKE.avoid}` : d.avoid,
      resolves_to: resolves,
      ...(struck ? { modifiers: STRIKE.modifiers } : {}),
    };
  }
  for (const w of theme.typography.weightRoles) {
    // AI/A-3: the role lives under `core.`, and keying it anywhere else both named a token that does not
    // exist and made the `used_by` lookup below miss every time.
    const key = `${CORE_TIER}.font.weight-role.${w.role}`;
    const entry: any = {
      $description: nodeAt(key)?.$description ?? `The ${w.role} font-weight role.`,
      meaning: `Weight role → ${w.value}. Reference the role; each brand sets the number.`,
      when_to_use: `Reference \`${key}\` (not the numeric) so a brand weight re-map reflows every consumer at once.`,
      avoid_when: `Do not hard-code the numeric (${w.value}); reference the role.`,
      resolves_to: `{${root}.${CORE_TIER}.font.weight.${w.value}}`,
    };
    const usedBy = (aliasedBy[key] ?? []).filter((p) => p.startsWith('type.'));
    if (usedBy.length) entry.used_by = usedBy;                      // which composites carry this role
    typography[key] = entry;
  }

  // ---- the thin role tiers: layout, motion, and the remaining font roles (#1623 AI/D-1) ----
  // About a fifth of the tree had no entry: every space, size, radius, border-width, focus-ring, icon-size,
  // control-size, grid and motion role, and the font family / line-height / letter-spacing roles. The
  // consume skill sends agents to exactly these names (`space.400`, `focus.ring.width`), and the primitive
  // tier's `aliased_by` pointed into the gap. Each gets a thin entry: what it is (the token's own
  // `$description`), what it is for, and what it resolves to. The font roles join the typography tier,
  // beside the weight roles they parallel.
  const layout: Record<string, ThinEntry> = {}, motion: Record<string, ThinEntry> = {};
  for (const { path, node } of leaves) {
    const thin = thinRole(path);
    if (!thin) continue;
    const e: ThinEntry = { $description: node.$description ?? thin.meaning, meaning: thin.meaning, when_to_use: thin.when, ...(thin.avoid ? { avoid_when: thin.avoid } : {}), resolves_to: node.$value };
    const modeOv = node.$extensions?.prism3?.modes;
    if (modeOv && typeof modeOv === 'object' && !Array.isArray(modeOv)) {
      e.mode_overrides = { light: node.$value };
      for (const [m, v] of Object.entries<any>(modeOv)) if (v?.$value !== undefined) e.mode_overrides[m] = v.$value;
    }
    // A preset that plays differently on a phone (Q-MH7 A, #1756), said on the slot it changes. DRAFT copy.
    const phone = node.$extensions?.prism3?.phone?.aliasOf;
    if (phone) e.when_to_use += ` Below 768px wide it follows \`${strip(phone)}\` instead, and the exported CSS switches by itself.`;
    // The transition is what an agent binds first, and it has no slot of its own to mark.
    const half = /^motion\.preset\..+\.transition$/.test(path) ? nodeAt(path.slice(0, -'.transition'.length)) : undefined;
    if (half?.duration?.$extensions?.prism3?.phone || half?.easing?.$extensions?.prism3?.phone) e.when_to_use += ' Below 768px wide it plays differently, and the exported CSS switches by itself.';
    (thin.tier === 'motion' ? motion : thin.tier === 'typography' ? typography : layout)[path] = e;
  }

  // ---- gradient tier (opt-in brand gradients) ----
  // Keyed by the real tree path (`gradient.<name>`) so an aliased_by reference (a
  // colour primitive listing a gradient that consumes it) resolves to a real entry.
  const gradient: Record<string, any> = {};
  for (const g of theme.gradient.gradients) {
    const r2 = floorRatio;    // floor only for the sentence (#3759): "drops to 4.49:1", never 4.5:1 beside "below 4.5:1"
    // AI/A-19: say which ink holds, per polarity, rather than quoting only the worse one. The pass/fail
    // test compares the raw value (CR-01); rounding is for the sentence.
    const inks = [{ ink: 'white', worst: g.worstOnWhite }, { ink: 'black', worst: g.worstOnBlack }];
    const holds = inks.filter((x) => x.worst >= 4.5), drops = inks.filter((x) => x.worst < 4.5);
    const avoid = !drops.length
      ? `White and black text both clear 4.5:1 everywhere on the gradient (${r2(g.worstOnWhite)}:1 and ${r2(g.worstOnBlack)}:1 at worst); add a scrim for any other ink.`
      : holds.length
        ? `Do not set ${drops[0].ink} body text directly on it — it drops to ${r2(drops[0].worst)}:1 at its worst point, below 4.5:1. ${cap(holds[0].ink)} text clears ${r2(holds[0].worst)}:1 everywhere on the gradient; use ${holds[0].ink} ink, or a scrim or solid container for ${drops[0].ink}.`
        : `Do not set body text directly on it — white text drops to ${r2(g.worstOnWhite)}:1 and black text to ${r2(g.worstOnBlack)}:1 at its worst point, below 4.5:1. Use a scrim or a solid container.`;
    gradient[`gradient.${g.name}`] = {
      $description: nodeAt(`gradient.${g.name}`)?.$description ?? `Brand gradient — ${g.kind}${g.kind === 'linear' ? ` ${g.angle}°` : ` ${g.shape}`}, ${g.stops.length} stops.`,
      // AI/B-2: how the gradient materializes in Figma is host detail; it lives in the token's own
      // `$extensions.figma`, not in the agent's reading of what the gradient is for.
      meaning: `Decorative ${g.kind} gradient (opt-in); stop colors alias the ramp, ${g.interpolation} interpolation.`,
      when_to_use: 'Brand / marketing surfaces, hero backgrounds, decorative fills.',
      avoid_when: avoid,
      resolves_to: g.stops.map((s) => `{${s.aliasOf}}`),
      // A mode whose palette swap moves a stop (#1729): the stops in each mode, read off the token's own mode entries.
      ...(() => {
        const modeOv = nodeAt(`gradient.${g.name}`)?.$extensions?.prism3?.modes;
        if (!modeOv || typeof modeOv !== 'object') return {};
        const per: Record<string, string[]> = { light: g.stops.map((s) => `{${s.aliasOf}}`) };
        for (const [m, v] of Object.entries<any>(modeOv)) if (Array.isArray(v?.$value)) per[m] = v.$value.map((st: { color: string }) => st.color);
        return { mode_overrides: per };
      })(),
      a11y: { worst_on_white: r2(g.worstOnWhite), worst_on_black: r2(g.worstOnBlack) },
    };
  }

  // AI/A-17: each tier's field list is the keys its entries actually carry, in schema order — a listed
  // field that is never emitted (`intent` and `used_by` were, for as long as A-1 and A-3 stood) tells
  // an agent to look for something that is not there.
  const fieldsOf = (tier: Record<string, any>, order: string[]) => {
    const seen = new Set(Object.values(tier).flatMap((e) => Object.keys(e)));
    return [...order.filter((f) => seen.has(f)), ...[...seen].filter((f) => !order.includes(f)).sort()];
  };
  // #4163 (owner decision A): which families are primitives, read off this file's own `primitives` tier. `core.*` and
  // `motion.*` are named one level down, because a role shares each of those groups with the primitive it aliases.
  const primitiveFamilies = [...new Set(Object.keys(primitives).map((k) => {
    const s = k.split('.');
    return s[0] === CORE_TIER || s[0] === 'motion' ? `${s[0]}.${s[1]}` : s[0];
  }))];
  return {
    $schema: AI_METADATA_SCHEMA,
    brand: theme.id,
    generated: true,
    note: `Agent-readable metadata, companion to ${tokensFile}. Every token in that tree has one entry here, keyed by ` +
      'its path below the brand root; color roles drop the leading `color.` segment. Tiers: `color` (semantic color ' +
      'roles), `typography` (type styles and font roles), `layout` (space, size, radius, border-width, background-blur, ' +
      'focus-ring, icon, control and grid roles, and the type line boxes), `motion` (motion roles), `gradient` when the brand has one, and `primitives` (the raw ' +
      'values the roles resolve to). The primitive families are ' + primitiveFamilies.map((f) => `\`${f}\``).join(', ') +
      '. Not every one sits under `' + CORE_TIER + '`: a family outside it is still a primitive, so read the tier, not the path. ' +
      'A primitive carries `aliased_by`, every token that resolves to it directly or through ' +
      'another alias, recomputed on every build. On a color role, `sits_on` names the pages and surfaces an ink or edge is placed on ' +
      'and `carries` the main inks placed on a page or surface, not every one: the rest are the roles whose `sits_on` lists it. Both are measured in every mode. `tracks` names companion roles and ' +
      'implies no contrast. `contrast_with` is the role\'s contrast contract: `requirement` states it as a check that ' +
      'resolves both roles in every mode, and `ratio` is the light-mode measurement. `usage_limit` marks an ink that is ' +
      'for large text, icons and non-essential text only. `motion_presets` names, for each motion preset, its ' +
      '`motion.preset.<name>` tokens (the transition composite and its duration, easing, delay and reduced duration), and ' +
      'in `resolves_to` the step, role, curve or spring each slot points at for this brand. A preset that brings something in has an ' +
      '`exit` half, its closing timing. Bind the preset tokens. `motion_patterns` names, for each component motion (`dialog/enter`), ' +
      'its tracks: the element, the property it moves, the preset that times it, and what it does under reduced motion. Field definitions: the JSON Schema whose `$id` is this ' +
      'file\'s `$schema`.',
    color_fields: fieldsOf(colorRoles, ['$description', 'meaning', 'when_to_use', 'avoid_when', 'usage_limit', 'sits_on', 'carries', 'tracks', 'contrast_with', 'mode_overrides']),
    typography_fields: fieldsOf(typography, ['$description', 'meaning', 'when_to_use', 'avoid_when', 'resolves_to', 'used_by']),
    layout_fields: fieldsOf(layout, ['$description', 'meaning', 'when_to_use', 'resolves_to', 'mode_overrides']),
    motion_fields: fieldsOf(motion, ['$description', 'meaning', 'when_to_use', 'resolves_to', 'mode_overrides']),
    primitive_fields: fieldsOf(primitives, ['$description', 'meaning', 'intent', 'tier', 'consume', 'aliased_by']),
    color: colorRoles,
    typography,
    layout,
    motion,
    // Each motion preset (#2857, Q-MS1 A): the `motion.preset.<name>` tokens an agent binds, and what each slot points
    // at for this brand, read off the tree's aliases so the two cannot disagree.
    motion_presets: Object.fromEntries(theme.motion.presets.map((p) => {
      const t = `motion.preset.${p.preset}`;
      const leaf = (tree as any)[root]?.motion?.preset?.[p.preset] ?? {};
      const target = (slot: string): string => String(leaf[slot]?.$extensions?.prism3?.aliasOf ?? '').replace(`${root}.`, '');
      const exitLeaf = leaf.exit;
      const exitTarget = (slot: string): string => String(exitLeaf?.[slot]?.$extensions?.prism3?.aliasOf ?? '').replace(`${root}.`, '');
      return [p.preset, {
        token: `${t}.transition`, duration: `${t}.duration`, easing: `${t}.easing`, delay: `${t}.delay`, duration_reduced: `${t}.duration-reduced`,
        resolves_to: { duration: target('duration'), easing: target('easing'), delay: target('delay'), duration_reduced: target('duration-reduced') },
        // An arriving preset's closing half (#2857, Q-PT3 A), the same tokens one level down.
        ...(exitLeaf ? { exit: {
          token: `${t}.exit.transition`, duration: `${t}.exit.duration`, easing: `${t}.exit.easing`, delay: `${t}.exit.delay`, duration_reduced: `${t}.exit.duration-reduced`,
          resolves_to: { duration: exitTarget('duration'), easing: exitTarget('easing'), delay: exitTarget('delay'), duration_reduced: exitTarget('duration-reduced') },
        } } : {}),
      }];
    })),
    // The motion patterns (#2857 phase 2, Q-PT1 A): what each component's motion moves, as tracks that each bind one
    // preset's tokens, with this brand's track overrides applied. A pattern holds no timing of its own.
    motion_patterns: Object.fromEntries((theme.motion.patterns ?? []).map((pt) => [pt.name, {
      half: pt.half,
      tracks: pt.tracks.map((tr) => ({
        element: tr.element, property: tr.property, ...(tr.transform ? { transform: tr.transform } : {}),
        preset: `motion.preset.${tr.preset}`,
        ...(tr.distance ? { distance: 'token' in tr.distance ? (tr.distance.token.startsWith('space.') ? tr.distance.token : `motion.${tr.distance.token}`) : 'self' } : {}),
        ...(tr.from ? { from: tr.from } : {}),
        ...(tr.scale !== undefined ? { scale: tr.scale } : {}),
        reduced: reducedKindOf(tr, pt),
        ...(tr.after ? { after: `motion.${tr.after}` } : {}),
      })),
    }])),
    // THE BRAND ICON MAP (#3076), when the brand sets one: component docs name Prism3's icons, and an agent resolves each
    // through `map`, keyed by current names only (#5123: an old name in the brand input resolves first). `names` is the
    // icon set this brand's file holds. Note copy approved by the owner, 2026-12-08. `map` is the map a build reads, an optional name filled from its
    // fallback included (#5123 step 4), and `coverage` says which icons the brand's art draws and which it leaves on
    // Prism3's default (`iconCoverage`, owner decision 5). Read `out/components/icon-slots.json` for what each icon is for.
    ...(theme.icons ? { icons: {
      note: 'Component docs name Prism3 icons. This brand replaces each icon named in `map` with the icon it maps to; `names` is the icon set the brand ships. `coverage` lists the icons still drawn with Prism3\'s default art; what each icon is for is in components/icon-slots.json.',
      map: { ...(withIconFallbacks(theme.icons)?.map ?? {}) },
      names: brandIconNames(theme.icons),
      coverage: (({ icons, ...rest }) => ({ ...rest, icons }))(iconCoverage(theme.icons)),
    } } : {}),
    ...(Object.keys(gradient).length ? { gradient_fields: fieldsOf(gradient, ['$description', 'meaning', 'when_to_use', 'avoid_when', 'resolves_to', 'a11y']), gradient } : {}),
    primitives,
  };
};
