/**
 * Color › Contrast, the preview (#4804). What it shows is approved (owner, 2026-12-03, on #4868).
 *
 * One preview section per lever section, in the levers' order, each the shared section the lever moves, drawn by the
 * SAME code the Style guide and the other Color previews draw it with (`preview/sections/`):
 *   · **Foreground**, on the contrast floor, the ground the floor sets, named inside it (`FLOOR_GROUND_LABEL`), with its
 *     ratio badges on that ground (GR2), as Surfaces & fills draws it. The Contrast floor levers reveal it
 *     (`PREVIEW_HEADING`).
 *   · **Interactive**, every button set the brand ships on the page and on the inverse fill, as Interactive draws it:
 *     Strict interactive contrast moves the inverse labels (Q38). The Strict interactive contrast levers reveal it.
 *   · **Disabled**, moved here from Interactive's preview with its levers, so each page's lever sections and preview
 *     sections still match one for one (Q23).
 * Surfaces & fills keeps its own Foreground section and Interactive its own Interactive section: those pages' levers
 * still edit them.
 *
 * GROUNDS, MARKS AND THE HOST: as `preview/surfaces.ts` and `preview/interactive.ts` (plan §9.1; Q24; QA-I2).
 *
 * HOW IT REPAINTS: by store subscription (`brand`, `mode`), never through a legacy tier. Nothing else moves it: no
 * scroll, no focus, no lever (V1).
 *
 * THE VIEW SWITCH (#5095 S1, the owner's decisions of 2026-12-07: option A, rows link only; its words owner-approved
 * 2026-12-07). Above the sections, a switch of three views: the sections above (the preview #4868 approved, which the
 * levers' sections pair with, Q23), **By ground** (the wireframe's P1) and **All pairs** (P2), both drawn by
 * `preview/contrast-views.ts` from `state/contrast-pairs.ts`. **By ground is the view the page opens on** (the owner,
 * 2026-12-07 on #5120); the choice is kept for the session.
 *
 * THE EDIT-REVEAL IN THE OTHER TWO VIEWS degrades: it moves nothing. The Q23 pairs live in Sections, and a reveal
 * never changes a view (`preview/follow-edit.ts`: "never a tab, a page or a view"), so an edit made while By ground or
 * All pairs is showing repaints that view in place, its numbers moved, and `revealEdit` finds no section and returns
 * false. Chosen, Sections reveals as it always did.
 */
import { brandState, currentMode, rp, setCurrentMode, setPage, subscribe, theme } from '../state/store';
import { resolvedModes, verdictOf } from '../state/verdict';
import { h, hook } from '../shell/dom';
import { FOREGROUND_FILLS_DESC, pageOf, placeOfPage } from '../shell/pages';
import { modeLabel } from '../shell/preview';
import type { PageLends } from './brand';
import { choice, redrawKept } from '../ui/lever-kit';
import { CONTRAST_VIEW_COPY, floorSteps, groundHexer, rolePairs } from '../state/contrast-pairs';
import { paintGrounds, paintPairs, showNear, showRoles, type ContrastNav } from './contrast-views';
import { disabledSection, foregroundSection, interactiveSection } from './sections/index';
import { liveRegion } from './sections/copy';
import { SG_SURFACES, el, ground, groupCards, oppositeOf, sgContext, type SgRole } from './sections/kit';
import { themeBadgeMarks } from './badge-marks';
import { previewColumns } from './interactive';
import { FLOOR_GROUND_LABEL } from './surfaces';
import { mountColorSample } from './sample';

/** Mount the Contrast preview into `host`. Subscriptions are released through `cleanups`. */
export type ContrastView = 'sections' | 'grounds' | 'pairs';
let view: ContrastView = 'grounds';
/** The mounted preview's repaint, while one is mounted. */
let repaintMounted: (() => void) | null = null;
/** #5095 S2: the verdict's way in. All pairs, on Roles (what the verdict counts), every row closed, so the pair with the
 *  lowest margin is the first row. Repaints a mounted preview; otherwise the next mount opens on it. Writes nothing. */
export const showAllPairs = (): void => {
  view = 'pairs';
  showRoles();
  repaintMounted?.();
};

/** #5484 (Q-CT5 A): the pairs close to the limit, By ground, in the mode in view. */
export const showNearLimit = (): void => {
  view = 'grounds';
  showNear();
  repaintMounted?.();
};

export const mountContrastPreview = (host: HTMLElement, cleanups: (() => void)[], lend: PageLends): void => {
  const stack = hook(h('div', 'p3-stack p3-preview-stack'), 'contrast-preview');
  liveRegion();   // the sections draw copy buttons (#5811)
  const card = hook(h('div', 'p3-legacy-card p3-ipv p3-marks'), 'contrast-style-guide');
  card.dataset.theme = 'light';
  const views = ['sections', 'grounds', 'pairs'] as const;
  const sw = choice(CONTRAST_VIEW_COPY.switchLabel, 'contrast-view', views.map((v) => ({ v, l: CONTRAST_VIEW_COPY.views[v] })), (v) => { view = v; paint(); });
  const swRow = hook(el('div', 'cv-switch'), 'contrast-view-row');
  swRow.append(sw.el);
  const body = hook(el('div', 'cv-body'), 'contrast-view-body');
  card.append(swRow, body);
  stack.append(card);
  host.replaceChildren(stack);
  card.dataset.sideOnly = 'list';   // #5484: the header's switch shows these checks, or the sample
  mountColorSample(stack, cleanups, lend);
  const nav: ContrastNav = {
    goPage: (p) => setPage(p),
    openTokens: (token) => lend.tokens?.(token),
    showMode: (m) => { if (currentMode !== m) setCurrentMode(m as typeof currentMode); },
    pageName: (p) => pageOf(placeOfPage(p)!)!.label,
  };

  const paint = (): void => {
    sw.set(view);
    body.dataset.view = view;
    if (view !== 'sections') { groupCards(card, false); paintView(); return; }
    const all = resolvedModes(theme);
    const rolesByMode = new Map<string, Record<string, SgRole | undefined>>(all.map((x) => [x.mode as string, x.roles as Record<string, SgRole | undefined>]));
    const cur: string = rolesByMode.has(currentMode) ? currentMode : rp.modes[0];
    const c = sgContext({
      rolesByMode, cur, opp: oppositeOf(cur, rp.modes, (m) => rolesByMode.has(m)), namespace: theme.namespace, modeLabel, badges: true,
      paletteHex: (p, s) => theme.palettes.find((x) => x.palette === p)?.steps.find((x) => x.key === s)?.hex ?? null,
    });
    const page = SG_SURFACES[0];
    // #1971 (GR2): Foreground on the contrast floor, the step `foreground.*` is measured against in this mode.
    const floorStep = c.role(cur, 'foreground.brand')?.against;
    const floorHex = c.againstHex(cur, 'foreground.brand');
    const fg = ground(c, foregroundSection(c, { desc: FOREGROUND_FILLS_DESC }), page, floorHex ?? undefined);
    if (floorStep && floorHex) fg.querySelector(':scope > .sg-ground')?.prepend(hook(el('p', 'sg-floor-lab', FLOOR_GROUND_LABEL(floorStep)), 'ground-label'));
    // Only columns the engine resolved are drawn (an accent whose palette is gone resolves nothing).
    const columns = previewColumns().filter(([, col]) => !!c.role(cur, `interactive.${col}.fill.rest`));
    const out = [
      fg,
      ground(c, interactiveSection(c, { method: theme.outlineInteraction, underline: theme.typography.underline, textHover: brandState.buttonTextHover ?? 'text', surface: page.key, columns }), page),
      ground(c, disabledSection(c), page),
    ];
    body.replaceChildren(...out);
    groupCards(card);
    // QA-I2: the marks read the composited ground under them, so they are themed once the card is drawn in place.
    themeBadgeMarks(card);
  };
  /** By ground or All pairs (#5095 S1), from the same resolve the verdict reads (one per edit, #4234). */
  const paintView = (): void => redrawKept(body, drawView);
  const drawView = (): void => {
    const all = resolvedModes(theme);
    const modes = rp.modes.filter((m) => all.some((x) => x.mode === m));
    const cur: string = modes.includes(currentMode) ? currentMode : modes[0];
    const hexOf = groundHexer((p, st) => theme.palettes.find((x) => x.palette === p)?.steps.find((x) => x.key === st)?.hex ?? null);
    const floors = floorSteps(all, modes).map(([m, f]) => [modeLabel(m), f] as const);
    const d = { all, modes, cur, pairs: rolePairs(all, modes, hexOf, theme.colorFormat), format: theme.colorFormat, verdict: verdictOf(theme, rp.modes), contracts: rp.contracts, modeLabel, floors };
    (view === 'grounds' ? paintGrounds : paintPairs)(body, d, nav, paintView);
  };
  cleanups.push(subscribe('brand', paint), subscribe('mode', paint));
  repaintMounted = paint;
  cleanups.push(() => { if (repaintMounted === paint) repaintMounted = null; });
  paint();
};
