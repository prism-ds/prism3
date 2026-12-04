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
 */
import { currentMode, rp, subscribe, theme } from '../state/store';
import { resolvedModes } from '../state/verdict';
import { h, hook } from '../shell/dom';
import { FOREGROUND_FILLS_DESC } from '../shell/pages';
import { modeLabel } from '../shell/preview';
import { disabledSection, foregroundSection, interactiveSection } from './sections/index';
import { SG_SURFACES, el, ground, oppositeOf, sgContext, type SgRole } from './sections/kit';
import { themeBadgeMarks } from './badge-marks';
import { previewColumns } from './interactive';
import { FLOOR_GROUND_LABEL } from './surfaces';

/** Mount the Contrast preview into `host`. Subscriptions are released through `cleanups`. */
export const mountContrastPreview = (host: HTMLElement, cleanups: (() => void)[]): void => {
  const stack = hook(h('div', 'p3-stack p3-preview-stack'), 'contrast-preview');
  const card = hook(h('div', 'p3-legacy-card p3-ipv p3-marks'), 'contrast-style-guide');
  card.dataset.theme = 'light';
  stack.append(card);
  host.replaceChildren(stack);

  const paint = (): void => {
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
      ground(c, interactiveSection(c, { method: theme.outlineInteraction, surface: page.key, columns }), page),
      ground(c, disabledSection(c), page),
    ];
    // Q24: each section container on the levers panel's gray.
    for (const s of out) s.classList.add('p3-sgsec');
    card.replaceChildren(...out);
    // QA-I2: the marks read the composited ground under them, so they are themed once the card is drawn in place.
    themeBadgeMarks(card);
  };
  cleanups.push(subscribe('brand', paint), subscribe('mode', paint));
  paint();
};
