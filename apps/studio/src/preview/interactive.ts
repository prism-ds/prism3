/**
 * Color › Interactive, the preview (UI redesign S5.2).
 *
 * WHAT IT SHOWS, in the legacy Style guide's markup (owner direction for the Color previews, as S4a's
 * Surfaces & fills): the Style guide's **Interactive** section, drawn by the SAME code the Style guide draws
 * it with (`preview/sections/interactive.ts`), with every column the brand ships, accents included (owner
 * decision Q39), and the Text row (Q32); and **Links**, the link role in each
 * state on the page and on the inverse fill; and the shared **Disabled** section, which moved to Color › Contrast with
 * its levers (#4804, `preview/contrast.ts`) and is drawn here too since #5428 put the disabled colors' rows below Links. Every token chip carries its ratio badge (owner decision Q5).
 * No Icons section (S5.3, the owner's QA-I10): the icon contrast control left the levers, so the preview's
 * sections still match the levers' one for one (Q23).
 *
 * THE BADGE MARKS (S5.3, QA-I2): a pass in the chrome's success icon color, a miss in its danger icon color
 * (`chrome.css`, `.p3-marks`; the rule is `badge-marks.ts`, shared with Surfaces & fills since S4f). The marks sit on the brand's page, or on its inverse fill in an Inverse row, and either
 * can be light or dark, so each mark carries the chrome theme (`data-theme`) whose icon colors are made for a ground
 * of that lightness: the light theme's on a light ground, the dark theme's on a dark one.
 *
 * LEGACY MARKUP IN A LIGHT-PINNED HOST, SPECIMENS ON THE BRAND'S PAGE (plan §9.1), as `preview/surfaces.ts`:
 * each section's ground is a specimen root painted with the brand's own `background.primary` for the mode the
 * preview shows. Each group is one card on the pane's gray (Q5484.3 A, `groupCards`).
 *
 * TWO SIDES (#5484): the brand in use (`preview/sample.ts`), and these sections, the full list. The preview header's switch
 * shows one (`data-side-only`, `shell/frame.ts`).
 *
 * HOW IT REPAINTS: by store subscription (`brand`, `mode`), never through a legacy tier. Nothing else moves
 * it: no scroll, no focus, no lever (V1).
 */
import type { PageLends } from './brand';
import { brandState, currentMode, rp, subscribe, theme } from '../state/store';
import { resolvedModes } from '../state/verdict';
import { h, hook } from '../shell/dom';
import { LINKS_DESC } from '../shell/pages';
import { modeLabel } from '../shell/preview';
import { BUILT_IN_SECTION_COLUMNS, disabledSection, interactiveSection, linksSection } from './sections/index';
import { SG_SURFACES, ground, groupCards, oppositeOf, sgContext, type SgRole } from './sections/kit';
import { liveRegion } from './sections/copy';
import { themeBadgeMarks } from './badge-marks';
import { mountColorSample } from './sample';

/** Every column the brand ships, in the levers' order: Primary, Neutral, Destructive, then each accent by
 *  its column name, named as the levers name it. */
export const previewColumns = (): ReadonlyArray<readonly [string, string]> => [
  ...BUILT_IN_SECTION_COLUMNS,
  ...(brandState.interactivePalettes ?? []).map((e) => { const n = e.name ?? e.palette; return [n.charAt(0).toUpperCase() + n.slice(1), n] as const; }),
];

/** Mount the Interactive preview into `host`. Subscriptions are released through `cleanups`. */
export const mountInteractivePreview = (host: HTMLElement, cleanups: (() => void)[], lend: PageLends): void => {
  const stack = hook(h('div', 'p3-stack p3-preview-stack'), 'interactive-preview');
  const card = hook(h('div', 'p3-legacy-card p3-ipv p3-marks'), 'interactive-style-guide');
  card.dataset.theme = 'light';
  stack.append(card);
  host.replaceChildren(stack);
  card.dataset.sideOnly = 'list';
  mountColorSample(stack, cleanups, lend);
  liveRegion();

  const paint = (): void => {
    const all = resolvedModes(theme);
    const rolesByMode = new Map<string, Record<string, SgRole | undefined>>(all.map((x) => [x.mode as string, x.roles as Record<string, SgRole | undefined>]));
    const cur: string = rolesByMode.has(currentMode) ? currentMode : rp.modes[0];
    const c = sgContext({
      rolesByMode, cur, opp: oppositeOf(cur, rp.modes, (m) => rolesByMode.has(m)), namespace: theme.namespace, modeLabel, badges: true,
      paletteHex: (p, s) => theme.palettes.find((x) => x.palette === p)?.steps.find((x) => x.key === s)?.hex ?? null,
    });
    const page = SG_SURFACES[0];
    // Only columns the engine resolved are drawn (an accent whose palette is gone resolves nothing).
    const columns = previewColumns().filter(([, col]) => !!c.role(cur, `interactive.${col}.fill.rest`));
    const secs = [
      interactiveSection(c, { method: theme.outlineInteraction, underline: theme.typography.underline, textHover: brandState.buttonTextHover ?? 'text', surface: page.key, columns }),
      linksSection(c, LINKS_DESC),
      // #5428: the disabled colors' levers sit below Links, so the shared Disabled section does here too (Q23).
      disabledSection(c),
    ];
    card.replaceChildren(...secs.map((s) => ground(c, s, page)));
    groupCards(card);
    // QA-I2: the badge marks, themed by the ground under each (`badge-marks.ts`, shared with Surfaces & fills since S4f).
    themeBadgeMarks(card);
  };
  cleanups.push(subscribe('brand', paint), subscribe('mode', paint));
  paint();
};
