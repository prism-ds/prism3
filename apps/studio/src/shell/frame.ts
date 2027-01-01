/**
 * The frame (UI redesign S1.2, `docs/superpowers/ui-redesign/implementation-plan.md` §3.3–3.6 and §4):
 * the top bar, the tab row with Color's sub-row, the two panes, the menu page, and narrow mode.
 *
 * WHAT IT OWNS AND WHAT IT LENDS. The frame is mounted once per app view and outlives every render, so a tab keeps
 * focus across the page change it causes. It lends one slot to `main.ts`, which fills it on every `build()`: the
 * notices row (the error strip, which the shell draws, `notices.ts`, mounted where `main.ts` declares the `error`
 * surface). Since S13.1 the top bar's controls are the shell's (`bar.ts`): the brand switcher and its menu, Export and
 * its dialog, and the plugin's Apply Theme and prune review, drawn over the state `main.ts` lends. The legacy frame
 * and the plugin's Pages menu, the last legacy nodes, went in H12 (#2289). Everything else here is the shell's own.
 *
 * HOW IT TALKS TO THE REST OF THE APP: store setters out, store topics in (plan §3.10). A tab click calls
 * `setPage`, and the tab row repaints its selection because it subscribes to `page`. Nothing here calls a legacy
 * repaint tier, and `test-shell-imports.ts` (a test, run by `npm test`) fails any file under `shell/` that names one.
 *
 * WHAT EACH PAGE SHOWS. Every tab's page (`pages.ts`; Color › Palettes from S2, Brand from S3, Surfaces & fills
 * from S4a, Interactive from S5.2, Type from S6.2, Shape from S7, Depth & motion from S9.2, Layout from S10, Components
 * from S8.2) shows the two panes: its levers module draws the levers pane and its preview module the preview body (`NEW_PAGES`
 * below), each mounted once per visit and released, subscriptions included, when the place changes. A page a menu
 * opens (the Figma menu's Build style guides, S11.2) shows full width, in the `page` layout.
 *
 * S1.3 fills the preview header (`preview.ts`): the title of the page's one home view (V1) and the mode control (Q1),
 * on one row (Q2). The preview body names its home in `data-view`, which changes on a place change and nothing else.
 * #5095 S2 (option A, the owner, 2026-12-07) removed Inspect, which opened Contrast and Tokens over the preview and
 * closed back with "Back to <page>": the verdict opens Color › Contrast on its All pairs view (`showAllPairs`), and the
 * token list is the Tokens rail area, a menu page like Export. `main.ts` lends the list as `tokens`, whose body lives
 * there, so `test-shell-imports.ts` cannot see what it calls; that limit is stated in its header. The same holds for
 * S1.4's lends below, `activity` (the host session's writes) and `figma` (the write functions).
 *
 * S1.4 adds the Activity drawer (`activity.ts`) at the bottom of the frame, the Activity button and, in the
 * plugin, the Figma menu (`figma.ts`) and the Agent tile's slot (IA-3; T7) on the top bar, at the rail's foot since #5866. The bar (`bar.ts`) places
 * those three where concept v6 draws them, as it places the verdict. Since S11 the drawer draws every write's
 * result itself, from the host session `main.ts` lends it, so it lends no slot. The plugin's own entry mounts the
 * Agent tile into its slot (`apps/plugin/src/agent-link-ui.ts`); the slot is never cleared.
 *
 * THE PRODUCT MARK (owner, 2026-10-04; on the plugin too since the owner's top-bar decision of 2026-10-05) starts
 * the top bar: the logo, then "Prism3 Studio", ahead of the brand switcher. It names the product and goes nowhere,
 * so it is not a control. Its logo is `main.ts`'s, lent as `logo`: it is `styles.css`'s `.logo`, a fixed conic
 * gradient, and this stylesheet may hold no raw color. The bar places it, first among its controls, so a second row
 * starts at the bar's own edge. Narrow keeps the logo and drops the name, which the mark's accessible name still
 * carries.
 *
 * NARROW MODE (Q7) is a width class, `data-w="narrow"`, set from the frame's own width, because the chrome
 * stylesheet may not hold a raw length and a media or container query needs one. Under it the tab row
 * becomes a select, only the top row stays sticky, and the bar's text buttons drop to their glyphs.
 *
 * THE BAR'S FIT (#2214, the owner's BL1 A+B, BL2 A, BL3 A). Above the narrow tier, when the full bar would not fit on
 * one row, the brand name is cut short (Q83 A), by a measured check that sets `data-bar-fit`. The narrow tier (#2262,
 * the owner's A) does the same. See `fitBar`.
 */
import { redrawKept, setText } from '../ui/lever-kit';
import { brandState, currentMode, firstRun, page, rp, searchHits, searchQuery, searchSets, setCurrentMode, setPage, setSearch, subscribe, theme as builtTheme } from '../state/store';
import { appearanceSegments, brandLabel, inSentence, MODE_NOTE, modeGroups } from '../state/mode-label';
import { isDerived, madeFrom } from '../state/verdict';
import { shownName } from '../state/brand-input';
import { DOCS_HREF, THEME_TABS, TABS, areaOfPage, railAreas, homeOf, isMenuPage, newPageOf, pageOfTab, placeId, placeOfPage, placeOfTab, viewLabel, type AreaId, type Host, type NewPageKey, type PageKey, type Place, type TabId } from './pages';
import { escapeTip, glyph, h, hook, linkTile, menuButton, pageHead, tile } from './dom';
import { messageCards, type MessageCards } from './message-cards';
import { mountRail } from './rail';
import { mountDocumentation, type DocumentationLend } from './documentation';
import { mountRemap, type RemapLend } from './remap';
import { mountUpdateFile, type UpdateFileLend } from './update-file';
import { mountReport, type ReportLend } from './report';
import { REPORT_COPY } from '../state/report';
import { mountCollisions, type CollisionsLend } from './collisions';
import { mountBrandMoved, type BrandMovedLend } from './brand-moved';
import type { StatusLend } from '../state/status-strip';
import { stepKey, aboutFoot, modeControl, modeLabel, verdictButton, type TokenList } from './preview';
import { mountActivity, type ActivityLend } from './activity';
import { mountBar, type BarLend } from './bar';
import { mountHome, type HomeView } from './home';
import { mountLibraryDocs } from './library-docs';
import { THEME_CHOICES, onThemeChange, setThemePref, themeChoice } from './theme';
import { mountPalettesLevers } from '../domains/color-palettes';
import { PALETTES_LIGHT_NOTE_ID, mountPalettesPreview } from '../preview/palettes';
import { mountBrandLevers } from '../domains/brand';
import { mountBrandPreview, type PageLends } from '../preview/brand';
import { settingOf } from '../preview/press';
import { markSetting, openSetting, settingRow, showHit } from './open-setting';
import { mountFillsLevers } from '../domains/color-fills';
import { mountSurfacesPreview } from '../preview/surfaces';
import { mountInteractiveLevers } from '../domains/color-interactive';
import { mountInteractivePreview } from '../preview/interactive';
import { mountContrastLevers } from '../domains/color-contrast';
import { mountContrastPreview, showAllPairs, showNearLimit } from '../preview/contrast';
import { mountTypeLevers } from '../domains/type';
import { mountTypePreview } from '../preview/type';
import { motionSlot } from './motion-slot';
import type { Slot } from './on-demand-slot';
import { mountShapeLevers } from '../domains/shape';
import { mountShapePreview } from '../preview/shape';
import { mountLayoutLevers } from '../domains/layout';
import { mountLayoutPreview } from '../preview/layout';
import { mountComponentsLevers } from '../domains/components';
import { mountStart, type StartLend } from './start-area';
import { mountComponentsPreview } from '../preview/components';
import { chooseSide, onSideChange, showsList } from '../state/preview-side';
import { cancelEasedScroll, dropEdits, revealEdit, takeSectionEdit, trackLeverSections } from '../preview/follow-edit';
import { afterFrame } from '../ui/next-task';

/** #5484 (Q-CT8 A): the line that says which mode the settings edit. Every string is DRAFT for the owner. */
/** #5484: the way back from a setting a press on the sample opened, where one pane shows at a time. DRAFT, from the drawing. */
export const SAMPLE_BACK = 'Back to the sample';

export const MODE_LINE_COPY = {
  lead: (m: string): string => `You’re editing ${m}.`,
  colors: (m: string): string => `Most color picks apply to ${m} only. Gradients, glass, the link palette, link steps and the action palette apply to every mode.`,
  contrast: (m: string): string => `The background contrast is measured on applies to ${m} only.`,
  // In an added brand these three are the brand's, written to every mode of it (#5734, `setModeLever`), so the line names it.
  type: (m: string, brand: string | null): string => `Fonts, desktop sizes and weight numbers you set apply to ${brand === null ? `${m} only` : `every mode of ${brand}`}.`,
  same: 'The same in every mode.',
  sameWhy: 'These colors are set once, and every mode draws from them.',
  back: 'Back to Light',
} as const;

/** The moved pages (S2 on): what each draws in the levers pane and in the preview body. A slice that moves
 *  a page adds its row; `NewPageKey` comes from the page data, so a page set to `new` with no row here is a
 *  compile error. Each mount subscribes to the store and hands back its cleanups. */
const NEW_PAGES: Record<NewPageKey, {
  /** `lend`: as the preview's (S6.2: Type's levers read the host's font list through it; S6.3 retired the
   *  legacy "Scale and weights" region it also lent). */
  readonly levers: (host: HTMLElement, cleanups: (() => void)[], lend: PageLends) => void;
  /** `lend`: the legacy renderers `main.ts` lends a preview until its slice replaces them (S3: Brand's
   *  Style guide), as the Tokens area is lent the token list. */
  readonly preview: (host: HTMLElement, cleanups: (() => void)[], lend: PageLends) => void;
  /** N-3 A (#1984): the page edits the previewed mode, so while the preview shows a derived mode its whole levers
   *  panel is read-only (`syncDerivedReadOnly` below). Brand and Palettes are brand-wide and stay editable. */
  readonly derivedReadOnly?: true;
  /** PM1 B (owner, 2026-10-08; #2321): the page always shows Light, and the mode control is held disabled while it is
   *  up, described by the page's line at `why` (`syncModePin` below). `why: ''` holds it with no line: Components
   *  draws no mode control (#3129 R4), so there is nothing for a line to describe. */
  readonly pinsLight?: { readonly why: string };
  /** #4869: the page the web fetches on its own, by the name it is told by while it is on its way (`openLater`). */
  readonly later?: { readonly slot: Pick<Slot<unknown>, 'get' | 'load'>; readonly name: string };
  /** #5484 (Q-CT8 A): what a change here applies to while the previewed mode isn't Light, from the mode's name and the added
   *  brand it belongs to (null for none). The line at the top of the settings says it (`syncModeLine` below). Color and Type only. */
  readonly perMode?: (mode: string, brand: string | null) => string;
  /** #5484 (Q-CT11 A): the preview has two sides, the sample and this, its full list. DRAFT for the owner. */
  readonly list?: string;
}> = {
  brand: { levers: mountBrandLevers, preview: mountBrandPreview },
  palettes: { levers: mountPalettesLevers, preview: mountPalettesPreview, pinsLight: { why: PALETTES_LIGHT_NOTE_ID }, list: 'All colors' },
  fills: { levers: mountFillsLevers, preview: mountSurfacesPreview, derivedReadOnly: true, perMode: MODE_LINE_COPY.colors, list: 'All colors' },
  interactive: { levers: mountInteractiveLevers, preview: mountInteractivePreview, derivedReadOnly: true, perMode: MODE_LINE_COPY.colors, list: 'All colors' },
  // #4804: the contrast floor edits the previewed mode, as it did on Surfaces & fills, so the page is held in a derived mode.
  contrast: { levers: mountContrastLevers, preview: mountContrastPreview, derivedReadOnly: true, perMode: MODE_LINE_COPY.contrast, list: 'All checks' },
  type: { levers: mountTypeLevers, preview: mountTypePreview, derivedReadOnly: true, perMode: MODE_LINE_COPY.type, list: 'All sizes' },
  motion: { levers: (host, cl) => motionSlot.get()!.mountMotionLevers(host, cl), preview: (host, cl) => motionSlot.get()!.mountMotionPreview(host, cl), derivedReadOnly: true, later: { slot: motionSlot, name: 'Motion' } },
  shape: { levers: mountShapeLevers, preview: mountShapePreview, derivedReadOnly: true },
  layout: { levers: mountLayoutLevers, preview: mountLayoutPreview, derivedReadOnly: true },
  // #2700: not held in a derived mode. Its levers pane is the list of sets and the action bar, which edit no brand
  // setting, so building stays available there as it always was. The Button options in that pane (after the Buttons
  // sets, #2815) do edit the brand, so they hold themselves read-only in a derived mode, in this frame's words
  // (`domains/button-options.ts`).
  // #3129 Q3129.14 B (the owner, 2026-10-29): Components always previews Light, as Palettes does (PM1 B), by the same
  // pin; the mode Theme had comes back on leaving. Dark components are checked on Theme's pages.
  components: { levers: mountComponentsLevers, preview: mountComponentsPreview, pinsLight: { why: '' } },
};

/** #5095 S2: the Tokens area's heading and line. Approved by the owner, 2026-12-08 (O6). */
export const TOKENS_COPY = { title: 'Tokens', intro: 'Every token this brand exports, by category, with its value in each mode.' } as const;

/** #4869: a page the web fetches on its own, opened before it is here, and when it can't be had. `outdated` is a page left
 *  open over a deploy: only a reload helps. DRAFT for the owner. */
export const LATER_COPY = {
  opening: (page: string): string => `Opening ${page}`,
  missing: (page: string): string => `${page} didn’t load. Check your connection, then open ${page} again.`,
  outdated: (page: string): string => `${page} didn’t load. Reload the page, then open ${page} again.`,
} as const;

/** RX1 A (owner, 2026-10-07): what stays usable in a derived mode's read-only levers panel, because it edits nothing:
 *  the ⓘ help buttons, the Show advanced folds (each names its body `p3-advb-…`), Type's Jump to links, the "way to" links
 *  between pages, and Continue. Everything else in the panel that a keyboard or a pointer can operate is a setting.
 *  #5484: Motion's tiles, their "more" and the Tracks section's pattern choose what is shown, All details and its way back
 *  are navigation, and its tables are read-only: none writes.
 *  #5484: the filters over Surfaces & fills and Interactive only hide rows, and a closed section's line only opens it.
 *  #4872: an ⓘ's open tip (`.p3-tip`) and its × close help, so they stay live as the ⓘ does.
 *  #5484: a status color's tile on Palettes only opens its choices. */
const STAYS_LIVE = ['.p3-stile', '.p3-filters', '.p3-secfold', '.p3-mo-tile', '.p3-mo-more', '.p3-mo-nav', '.p3-mo-pattern', '.p3-mo-ref', '.p3-info', '.p3-tip', '[aria-controls^="p3-advb-"]', '.p3-jump-link', '.p3-deplink', '.p3-next'].join(', ');
/** Everything a keyboard or a pointer can operate (#1991's reach: native controls, ARIA widgets, editable regions and
 *  anything in the tab order). */
const OPERABLE = ['button', 'select', 'textarea', 'input:not([type="hidden"])', 'a[href]', '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])', ...['button', 'switch', 'checkbox', 'radio', 'slider', 'spinbutton', 'tab', 'menuitem', 'menuitemradio',
    'menuitemcheckbox', 'option', 'combobox', 'textbox'].map((r) => `[role="${r}"]`)].join(', ');

/** The frame width at or below which it lays out as one narrow column (concept v6's `appNarrow`). */
export const NARROW_MAX = 560;
/** Q5484.7 A: up to this frame width one pane shows at a time. The frame is the window less the 60px rail, so an 820px window. */
export const ONE_PANE_MAX = 760;
/** #6328 (Q-AX1 A): in a window under this height with one pane showing, everything under the top bar scrolls together
 *  (`data-short`). At 400% zoom the title row and Color's sub-pages held 143 of 256px, and the settings had 80. */
export const SHORT_BELOW = 400;
/** #1975: the levers pane width below which it is `data-fit="snug"`, a width class for the same reason as narrow mode.
 *  #3553 M2 A raised it from 360 to 480: a fill row (swatch | name | step picker) does not fit one line until the pane is
 *  about 480 wide, so between 360 and 480 the picker squeezed the name to 20–40px. The two panes reach 480 at a 1200 web
 *  window (the 42% column is 404 at 1024 and 478 at 1200), so from 1024 to 1200 a row's picker now sits under its name. */
export const LEVERS_SNUG_MAX = 480;

export type Frame = {
  /** The sticky region: the bar, the notices and the tab row. */
  readonly head: HTMLElement;
  /** The bar's slot, which holds `barMain`. */
  readonly bar: HTMLElement;
  /** The bar's controls (`bar.ts`), the `brand-bar` chrome surface `main.ts` declares. */
  readonly barMain: HTMLElement;
  /** The shell's own bar nodes, which the bar places (S1.3, S1.4): the verdict (Contrast), the Activity button and the
   *  Figma menu (plugin only). Kept on the frame beside `barMain`, as main has them. */
  readonly verdict: HTMLElement;
  /** Slot: the notices row, under the top bar: the error strip (`notices.ts`). */
  readonly notices: HTMLElement;
  /** The message cards (#5484): `put` a message, or `drop` it by its id. */
  readonly cards: MessageCards;
  /** Publish the sticky region's height as `--chrome-h`. */
  readonly syncSticky: () => void;
  /** The layer a window opens in, over everything the frame draws (S12: the start window and its guard). Empty, and
   *  drawn as nothing, while no window is open. */
  readonly layer: HTMLElement;
  /** Show a home in place of the tab row and the two panes (#2879: the library home, the minimal home, reading), or
   *  `null` for the studio. `main.ts` decides which, and the bar is told through its own view. */
  readonly setHome: (v: HomeView | null) => void;
};

/** The levers pane, the panel the tabs control. */
const PANEL_ID = 'p3-levers';

/** Arrow keys, Home and End move along a tablist and select as they go (automatic activation, as in
 *  concept v6). Returns the tab to select, or null for any other key. */
const nextTab = (list: readonly HTMLElement[], from: HTMLElement, key: string): HTMLElement | null => {
  const i = list.indexOf(from);
  if (i < 0) return null;
  if (key === 'Home') return list[0];
  if (key === 'End') return list[list.length - 1];
  if (key === 'ArrowRight') return list[(i + 1) % list.length];
  if (key === 'ArrowLeft') return list[(i - 1 + list.length) % list.length];
  return null;
};

/** One tab button. Selection is `aria-selected` plus a roving `tabindex`, set by the caller. */
const tabButton = (cls: 'p3-tab' | 'p3-seg-tab', id: string, role: string, label: string, controls: string): HTMLButtonElement => {
  const b = hook(h('button', cls, label), role);
  b.type = 'button';
  b.id = id;
  b.setAttribute('role', 'tab');
  b.setAttribute('aria-controls', controls);
  return b;
};

const select = (tabs: readonly HTMLElement[], on: HTMLElement | null): void => {
  for (const t of tabs) {
    const yes = t === on;
    t.setAttribute('aria-selected', String(yes));
    t.tabIndex = yes || (!on && t === tabs[0]) ? 0 : -1;
  }
};

export const mountFrame = (app: HTMLElement, opts: {
  readonly host: Host;
  /** #5095 S2: the token list, the Tokens area's page (it was Inspect's second view). */
  readonly tokens: TokenList;
  /** Q5484.4 A: which half of the token list shows, the Tokens page's tabs. */
  readonly tokenTier: { readonly read: () => 'primitive' | 'semantic'; readonly pick: (t: 'primitive' | 'semantic') => void };
  /** The host session's writes, as the Activity drawer reads them, and how it answers a request to show one (S1.4, S11),
   *  or null where there is no Figma file: the studio runs no write, so it mounts no drawer (#3011, Q121 A). */
  readonly activity: ActivityLend | null;
  /** #2909 IA v2 phase 1: Update file's reads and writes, or null where there is no Figma file (the studio). */
  readonly updateFile: UpdateFileLend | null;
  /** #2069: Report a problem's reads and its link opener, or null for none. */
  readonly report: ReportLend | null;
  /** #1909: the collision choice a refused Apply Theme opens, or null where there is no Figma file. */
  readonly collisions: CollisionsLend | null;
  /** #6009: the choice an Update file opens when the file's brand changed under the panel, or null as above. */
  readonly brandMoved: BrandMovedLend | null;
  /** #6310: an agent's brand waiting while Start holds what was typed: the other areas open it. Null on the web. */
  readonly waitingBrand: { readonly waits: () => boolean; readonly open: () => void } | null;
  /** #2909: Documentation's reads and writes, or null where there is no Figma file. */
  readonly documentation: DocumentationLend | null;
  /** #5563: Remap's reads and its scan, or null where there is no Figma file. */
  readonly remap: Omit<RemapLend, 'openUpdates' | 'openHistory'> | null;
  /** #2075 S2: Start's reads and acts, in both hosts (Q-SR1 A). */
  readonly start: StartLend;
  /** #3170 part 2: the status strip's reading and its Stop, or null where there is no Figma file. #4992 S4: read by the
   *  Updates drawer; nothing draws the strip itself any more. */
  readonly status: StatusLend | null;
  /** The rail's Help (#2637 Q384): the main thread opens the docs in the browser. Null on the web, a link there. */
  readonly openDocs: (() => void) | null;
  /** The legacy renderers lent to the moved pages (S3: the Style guide, to Brand's preview), and the host's font
   *  list (S6.2, Type). */
  readonly lend: PageLends;
  /** The product logo (`styles.css`'s `.logo`), for the product mark, on both hosts. */
  readonly logo: () => HTMLElement;
  /** The top bar's controls' state and actions (S13.1, `bar.ts`). */
  readonly bar: BarLend;
  /** #2879: the library home's "Set up a brand in this file…": open Start from it. */
  readonly startBrand: () => void;
}): Frame => {
  const { host } = opts;
  const cleanups: (() => void)[] = [];
  let place: Place | null = placeOfPage(page);

  app.classList.add('p3-app');
  const root = hook(h('div', 'p3-frame'), 'frame');
  const head = hook(h('header', 'p3-head'), 'frame-head');

  // ── the top bar ────────────────────────────────────────────────────────────────────────────────
  const bar = hook(h('div', 'p3-bar'), 'top-bar');
  const barSlot = h('div', 'p3-bar-slot');
  // The product mark is the rail's logo on both hosts since Q2909.9 A (`rail.ts`), so the bar carries none.
  bar.append(barSlot);

  // The Settings / Preview switch (Q7), where one pane shows at a time (`data-panes="one"`, Q5484.7 A). It ends the page's
  // title row, after the tabs, and stays there in both panes. Where its words don't fit it draws two icons (`fitSwitch`),
  // the words then its buttons' names and tooltips.
  const paneToggle = hook(h('div', 'p3-seg p3-pane-toggle'), 'pane-toggle');
  paneToggle.setAttribute('role', 'group');
  paneToggle.setAttribute('aria-label', 'Show');
  let pane: 'settings' | 'preview' = 'settings';
  const paneButtons = (['settings', 'preview'] as const).map((p) => {
    const word = p === 'settings' ? 'Settings' : 'Preview';
    const b = hook(h('button', 'p3-seg-tab'), `pane-toggle-${p}`);
    b.type = 'button';
    b.setAttribute('aria-label', word);
    const tip = hook(h('span', 'p3-tile-tip', word), `pane-toggle-${p}-tip`);
    tip.setAttribute('aria-hidden', 'true');
    escapeTip(b, () => tip.getClientRects().length > 0, (on) => { if (on) b.append(tip); else tip.remove(); });
    b.append(glyph(p === 'settings' ? 'sliders' : 'eye'), h('span', 'p3-pane-word', word), tip);
    b.onclick = () => { pane = p; wayBack = null; render(); syncBack(); };
    return b;
  });
  paneToggle.append(...paneButtons);

  // The theme menu (F3; on the plugin too since the owner's top-bar decision of 2026-10-05, with Match Figma first).
  // The bar places it, before Activity and Export.
  // On the rail it is Appearance (round 4), so it does not collide with the Theme area.
  const appearance = themeToggle(cleanups, 'Appearance');
  const theme = appearance.node;

  // ── the tab row and Color's sub-row ─────────────────────────────────────────────────────────────
  const nav = hook(h('div', 'p3-nav'), 'tab-row');
  const tabList = h('div', 'p3-tabs');
  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', 'Settings domains');
  // Components is a rail area of its own: the tab row is Theme's pages (Q2909.1 A, Q2909.21 A).
  const tabData = THEME_TABS;
  const tabs = tabData.map((t) => {
    const b = tabButton('p3-tab', `p3-tab-${t.id}`, `tab-${t.id}`, t.label, PANEL_ID);
    b.onclick = () => go(placeOfTab(t.id));
    return b;
  });
  tabList.append(...tabs);
  tabList.addEventListener('keydown', (e) => {
    const to = nextTab(tabs, e.target as HTMLElement, e.key);
    if (!to) return;
    e.preventDefault();
    to.focus();
    go(placeOfTab(tabData[tabs.indexOf(to as HTMLButtonElement)].id));
  });

  // At narrow widths the tabs become a select (Q7).
  const domRow = h('div', 'p3-domrow');
  const domSelect = hook(h('select', 'p3-select'), 'tab-select');
  domSelect.setAttribute('aria-label', 'Settings domain');
  for (const t of tabData) {
    const o = h('option');
    o.value = t.id; o.textContent = t.label;
    domSelect.append(o);
  }
  domSelect.onchange = () => go(placeOfTab(domSelect.value as TabId));
  const domWrap = h('div', 'p3-selwrap');
  domWrap.append(domSelect, glyph('chev'));
  domRow.append(domWrap);

  // Q3 (the owner's QA notes, 2026-10-01): search sits behind an icon in the levers header.
  const search = searchControl(cleanups);
  // Search filters the settings, so opening it from the preview shows them.
  search.querySelector('.p3-search-open')!.addEventListener('click', () => { if (pane === 'preview' && root.dataset.panes === 'one') { pane = 'settings'; render(); } });
  nav.append(tabList, domRow, search, paneToggle);

  // Q1: Color's sub-pages sit UNDER the tab row's divider, at the top of the levers panel, never above
  // the line. So they are their own row, after the tab row, rather than part of it.
  const subRow = hook(h('div', 'p3-subnav'), 'sub-nav');

  // ── notices, the panes ──────────────────────────────────────────────────────────────────────────
  // The notices row sits under the top bar, full width (S13.1): the error strip, in the chrome's theme.
  const notices = hook(h('div', 'p3-notices'), 'notices');
  // #2212: the page's one h1, for a reader who moves by headings: the page's name, as its tab (or Color's sub-page tab)
  // shows it, so no new words. Visually hidden (the preview's title is the visible one), and ahead of the tab row and both panes, so the
  // levers' h2 sections and the preview's h2 follow it at every width, whichever narrow pane shows. The Build style
  // guides page draws its own h1, so this one is out of the document there.
  const pageHeading = hook(h('h1', 'p3-sr'), 'page-heading');
  head.append(bar, notices, pageHeading, nav, subRow);

  // D5 (#2487): the levers and the preview are the page's main content, so the panes are its one `main` landmark. A
  // role, not the element: the Build style guides page is a `<main>` of its own (below), and the two are never shown
  // together. Inside it no region is named (Q197): only the Activity pane carries a landmark name (#5095 S2: Inspect's went).
  const panes = hook(h('div', 'p3-panes'), 'panes');
  panes.setAttribute('role', 'main');
  const levers = hook(h('section', 'p3-levers'), 'levers-pane');
  levers.id = PANEL_ID;
  // N-3 A (owner, 2026-10-05; #1984) and RX1 A, RX2 A (owner, 2026-10-07): ONE read-only state for the levers panel
  // while the preview shows a derived mode (HC light, HC dark, wireframe), in place of each page disabling its own
  // controls. The page's levers are mounted inside `leversRegion` (`display: contents`, so it adds no box). In a derived
  // mode `holdSettings` disables every setting in it, the pages' own redraws included (a MutationObserver re-applies it),
  // and leaves help and navigation usable (`STAYS_LIVE`, RX1 A). A native control gets its own `disabled`, so it keeps
  // Prism3's disabled skin (F1 A, X4 A), leaves the tab order and reads disabled to assistive technology; any other
  // widget gets `aria-disabled` and leaves the tab order. One source of truth: a new lever is held without doing
  // anything, and only what this frame held is released. The line that says why, `leversNote`, sits OUTSIDE the region,
  // first in the pane, in the studio's boxed note (Build style guides' `.p3-sg-note.p3-sg-warn`, its own warning glyph;
  // RX2 A, RX3 A), and takes focus; in an editable mode it is not in the document. The writes keep their own guards (#2096).
  const leversRegion = hook(h('div', 'p3-levers-region'), 'levers-region');
  const leversNote = hook(h('p', 'p3-sg-note p3-sg-warn p3-levers-note'), 'levers-derived-note');
  const leversNoteText = h('span', 'p3-sg-warn-text');
  // #5484 step 6: the way to the mode it is made from. A link, as the mode line's Back is, and outside the held region.
  const leversNoteGo = hook(h('button', 'p3-btn p3-btn-ghost p3-deplink'), 'levers-derived-go');
  leversNoteGo.type = 'button';
  leversNote.append(glyph('warn'), leversNoteText, leversNoteGo);
  leversNote.tabIndex = -1;
  // #5484 (Q-CT8 A): one line, first in the pane, whenever a Color or Type page edits a mode that isn't its brand's Light, with
  // the way back. On Palettes, which pins Light, it says the colors are the same in every mode, to someone who was in another.
  const modeLine = hook(h('div', 'p3-sg-note p3-levers-note p3-modeline'), 'mode-line');
  const modeLineText = h('p', 'p3-modeline-text');
  const modeLineLead = h('b'), modeLineWhy = h('span');
  modeLineText.append(modeLineLead, ' ', modeLineWhy);
  const modeLineBack = hook(h('button', 'p3-btn p3-btn-ghost p3-deplink'), 'mode-line-back');
  modeLineBack.type = 'button';
  modeLineBack.append(h('span', 'p3-btn-label', MODE_LINE_COPY.back));
  modeLine.append(modeLineText);
  let holding = false;
  /** Hold every setting in the region that is not already off: a native control by its `disabled`, any other widget by
   *  `aria-disabled` and out of the tab order. Marked `data-held`, so a release frees only what this held. */
  const holdSettings = (): void => {
    for (const n of leversRegion.querySelectorAll<HTMLElement>(OPERABLE)) {
      if (n.closest(STAYS_LIVE)) continue;
      const native = n instanceof HTMLButtonElement || n instanceof HTMLInputElement || n instanceof HTMLSelectElement || n instanceof HTMLTextAreaElement;
      const held = n.getAttribute('data-held');
      // Held already: skipped only while it is still held. A page that toggles a control in place (Depth's tint hue on
      // a brand change, #2284 review) lifts the hold, and it is put back here, its first recorded state kept.
      if (held !== null) {
        if (held === 'native' ? (n as HTMLButtonElement).disabled : n.getAttribute('aria-disabled') === 'true' && n.tabIndex === -1) continue;
        if (held === 'native') (n as HTMLButtonElement).disabled = true;
        else { n.setAttribute('aria-disabled', 'true'); n.tabIndex = -1; }
        continue;
      }
      if (native) {
        if (n.disabled) continue;
        n.disabled = true;
        n.setAttribute('data-held', 'native');
      } else {
        n.setAttribute('data-held', n.getAttribute('tabindex') ?? '');
        n.setAttribute('aria-disabled', 'true');
        n.tabIndex = -1;
      }
    }
  };
  const releaseSettings = (): void => {
    for (const n of leversRegion.querySelectorAll<HTMLElement>('[data-held]')) {
      const was = n.getAttribute('data-held')!;
      n.removeAttribute('data-held');
      if (was === 'native') { (n as HTMLButtonElement).disabled = false; continue; }
      n.removeAttribute('aria-disabled');
      if (was === '') n.removeAttribute('tabindex'); else n.setAttribute('tabindex', was);
    }
  };
  // A page redraws its levers whole on most edits and on its own subscriptions, and toggles some controls in place; what
  // it draws or re-enables while held is held again. The hold sets the same attributes it watches, so the records it
  // makes itself are taken and dropped, never fed back (and a second pass would change nothing: it is idempotent).
  const leversHold = new MutationObserver(() => {
    if (!holding) return;
    holdSettings();
    leversHold.takeRecords();
  });
  /** What the hold watches: nodes drawn, and the three attributes a page can lift a hold with. */
  const HOLD_WATCH: MutationObserverInit = { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'tabindex'] };
  cleanups.push(() => leversHold.disconnect());
  const preview = hook(h('section', 'p3-preview'), 'preview-pane');
  // Q2: the preview's title row shares one header height with the tab row, so the two dividers meet at
  // one y across the split. So the title, the verdict and the mode control sit on ONE row (S1.3): concept v6
  // put the modes on a second row, which is what offset the two dividers. #5095 S2: Inspect left the row.
  // Components shows no mode control (#3129 R4), so there the row is empty: it stays at wide widths for the divider,
  // and collapses at the narrow tier (`chrome.css`).
  const previewHead = hook(h('div', 'p3-preview-head'), 'preview-head');
  const previewTitle = hook(h('h2', 'p3-preview-title'), 'preview-title');
  previewTitle.id = 'p3-preview-title';
  const modes = modeControl(cleanups);
  // #5484 (Q-CT11 A, Q-CT12 A): the switch between a preview's two sides, two words where the title was, underlined as the
  // tabs are so it can't be taken for the Settings and Preview switch or the mode control. The title stays for a screen
  // reader and names the switch. A page opens on the sample until the person chooses its list (`state/preview-side.ts`).
  const sides = hook(h('div', 'p3-sides'), 'preview-sides');
  sides.setAttribute('role', 'tablist');
  sides.setAttribute('aria-labelledby', 'p3-preview-title');
  const sideButtons = (['sample', 'list'] as const).map((side) => {
    const b = hook(h('button', 'p3-tab', 'Sample'), `preview-side-${side}`);
    b.type = 'button';
    b.id = `p3-side-${side}`;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', 'p3-preview-body');
    b.onclick = () => { if (mounted === null) return; visit = null; chooseSide(mounted, side === 'list'); cancelEasedScroll(previewBody); previewBody.scrollTo({ top: 0, behavior: 'instant' }); };
    return b;
  });
  sides.addEventListener('keydown', (e) => {
    const to = stepKey(sideButtons, e.target as HTMLElement, e.key);
    if (to) { e.preventDefault(); to.focus(); to.click(); }
  });
  sides.append(...sideButtons);
  /** The side this visit shows whatever was chosen there, never kept: Contrast's checks, opened from the count of what fails, or
   *  the sample, on a page a press on it led to. */
  let visit: 'sample' | 'list' | null = null;
  function syncSides(): void {
    const words = mounted !== null ? NEW_PAGES[mounted].list : undefined;
    previewTitle.classList.toggle('p3-sr', words !== undefined);
    if (mounted === null || words === undefined) {
      sides.remove();
      delete previewBody.dataset.side;
      previewBody.setAttribute('role', 'group');
      previewBody.setAttribute('aria-labelledby', 'p3-preview-title');
      return;
    }
    if (!sides.isConnected) previewTitle.after(sides);
    const list = visit ? visit === 'list' : showsList(mounted);
    sideButtons[1].textContent = words;
    sideButtons.forEach((b, i) => { const on = list === (i === 1); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    previewBody.dataset.side = list ? 'list' : 'sample';
    previewBody.setAttribute('role', 'tabpanel');
    previewBody.setAttribute('aria-labelledby', `p3-side-${previewBody.dataset.side}`);
  }
  cleanups.push(onSideChange(syncSides));
  previewHead.append(previewTitle, modes.el);
  // V1: the body shows the page's one home view, named by `data-view`. It changes on a tab or sub-page
  // change and on nothing else. Each domain slice draws its view here (S2 first).
  const previewBody = hook(h('div', 'p3-preview-body'), 'preview-body');
  // A group, not a region (Q197): it keeps the preview's title as its name, since the scroller can take focus, and
  // stays out of the landmarks.
  previewBody.id = 'p3-preview-body';
  previewBody.setAttribute('role', 'group');
  previewBody.setAttribute('aria-labelledby', 'p3-preview-title');
  preview.append(previewHead, previewBody);
  // #4223: a keyboard must be able to scroll the body. Chromium (from v130) and Firefox make a scroller a Tab stop by
  // themselves when it overflows and holds nothing focusable; Safari does not. So the body is given that same stop
  // under that same rule, and only then: a stop on a body that holds controls, or does not scroll, would move every
  // page's Tab order for nothing.
  let bodyStopQueued = false;
  const syncBodyStop = (): void => {
    bodyStopQueued = false;
    // The body's own box rarely changes size when its content does, so the observer watches its children too.
    for (const c of previewBody.children) bodyStopSize.observe(c);
    const scrolls = previewBody.scrollHeight > previewBody.clientHeight + 1 || previewBody.scrollWidth > previewBody.clientWidth + 1;
    const holdsStop = scrolls && [...previewBody.querySelectorAll<HTMLElement>(OPERABLE)]
      .some((n) => n.tabIndex >= 0 && !(n as HTMLButtonElement).disabled && n.getClientRects().length > 0);
    const stop = scrolls && !holdsStop;
    if (stop && previewBody.getAttribute('tabindex') !== '0') previewBody.tabIndex = 0;
    else if (!stop && previewBody.hasAttribute('tabindex')) previewBody.removeAttribute('tabindex');
  };
  const queueBodyStop = (): void => { if (!bodyStopQueued) { bodyStopQueued = true; requestAnimationFrame(syncBodyStop); } };
  const bodyStopSize = new ResizeObserver(queueBodyStop);
  bodyStopSize.observe(previewBody);
  const bodyStopDraw = new MutationObserver(queueBodyStop);
  bodyStopDraw.observe(previewBody, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'disabled'] });
  document.fonts.addEventListener('loadingdone', queueBodyStop);
  cleanups.push(() => bodyStopSize.disconnect(), () => bodyStopDraw.disconnect(), () => document.fonts.removeEventListener('loadingdone', queueBodyStop));
  panes.append(levers, preview);

  // ── History (#4992 S4), the Figma menu and the Agent tile's slot (S1.4) ───────────────────────────
  // #4992 S4: Activity is the Updates drawer's History tab, and the full-width bar at the frame's foot, with the status
  // strip under it, is gone (the owner, 2026-12-05). The rows are mounted here and the Updates drawer shows them.
  // #3011 (Q121 A): plugin only. The studio runs no write, so it mounts none.
  // #2069, #3524: Report a problem opens from the rail's foot, beside Help, on both hosts since S4, in its own layer.
  const report = opts.report ? mountReport(opts.report, cleanups) : null;
  const activity = PRISM3_HOST === 'figma' && opts.activity ? mountActivity({ lend: opts.activity }, cleanups) : null;
  // #5866 (the owner, 2026-12-22): the Agent toggle's stable, empty slot, at the rail's foot over its divider, plugin only (on
  // the top bar from Q731 until then). The plugin's entry mounts the toggle into it; nothing ever clears it.
  const agent = host === 'figma' ? hook(h('div', 'p3-agent-slot'), 'rail-agent') : null;

  // The Build style guides page (S11.2): a full-width page of the shell's own, shown in the `page` layout.
  const menuPage = hook(h('main', 'p3-sgpage'), 'menu-page');
  menuPage.id = 'p3-menu-page';
  menuPage.tabIndex = -1;
  // #2879: the homes, in the `home` layout in place of the tab row and the two panes. Mounted once, so the plugin's agent
  // link finds its slot as the frame mounts, and painted from the view `main.ts` lends.
  const docsLend = opts.documentation;
  const home = mountHome(opts.startBrand, PRISM3_HOST === 'figma' && docsLend ? (at, cl) => mountLibraryDocs(at, docsLend, cl) : null);
  let homeView: HomeView | null = null;
  // S12: the window layer, last, so a window is drawn over the drawer too. It is appended once more below, after the
  // drawer's and the other windows' layers, so it is last in the DOM as well as in paint (#5210).
  const layer = hook(h('div', 'p3-layer'), 'layer');
  root.append(head, panes, menuPage, home.node, layer);
  app.append(root);

  // The verdict, in the Theme area's preview header (round 4: Contrast moved off the global bar into Theme). Then the
  // bar's controls (S13.1), which place the shell's nodes.
  // #5095 S2: the verdict opens Color › Contrast on All pairs (the owner: "the verdict pill … opens Color › Contrast").
  const verdict = verdictButton(() => toAllPairs(), cleanups);
  // #2909: the rail and what it and the reduced bar hold, on both hosts since Q2909.9 A. Minimize's slot sits at the
  // plugin's rail foot (Q731), and the plugin's entry fills it; Update file is the plugin's too. The web has neither (Q2909.9 A).
  const minimize = host === 'figma' ? hook(h('div', 'p3-agent-slot p3-min-slot'), 'rail-minimize') : null;
  const update = PRISM3_HOST === 'figma' && opts.updateFile ? mountUpdateFile(opts.updateFile, cleanups, activity, opts.status?.read ?? null) : null;
  const collisions = PRISM3_HOST === 'figma' && opts.collisions ? mountCollisions(opts.collisions, cleanups) : null;
  const brandMoved = PRISM3_HOST === 'figma' && opts.brandMoved ? mountBrandMoved(opts.brandMoved, cleanups) : null;
  const exportPage = hook(h('div', 'p3-export-host'), 'export-host');
  /** #5095 S2: the token a Color › Contrast link asked for, read once as the Tokens area mounts. */
  let tokenTarget: string | null = null;
  let lastTheme: PageKey = isMenuPage(page) || page === 'components' ? pageOfTab('brand') : page;
  const goArea = (a: AreaId): void => {
    if (firstRun() && a !== 'start') {   // #5345 1b: held until a brand loads
      if (!opts.waitingBrand?.waits()) return;
      opts.waitingBrand.open();   // #6310: the file has one, so it opens
    }
    if (a === 'theme') setPage(lastTheme);
    else if (a === 'components') setPage(pageOfTab('components'));
    else { if (a === 'tokens') tokenTarget = null; setPage(a); }
  };
  // Help (round 4): the old bar's Docs, renamed so it does not collide with Documentation. On the web a link to the
  // site's docs (#2637 Q384), opened in a new tab so the brand being edited stays put.
  // #3083 (the owner, 2026-10-28): Help, Minimize and Appearance draw their icon alone; the name and the tooltip stay.
  const help = opts.openDocs ? tile('docs-open', null) : linkTile('docs-open', null, DOCS_HREF);
  help.mark.append(glyph('help'));
  help.tip.textContent = 'Help';
  help.btn.setAttribute('aria-label', 'Help');
  if (opts.openDocs) help.btn.onclick = () => opts.openDocs!();
  help.btn.classList.add('p3-rail-tile');
  // #3524 (Q151 A follow-up): Report a problem sits beside Help at the rail's foot and opens the same dialog. Icon alone,
  // like Help (#3083); its name and tooltip are the dialog's own words. #4992 S4: the plugin's too, since the Activity
  // drawer's foot it sat in is gone. The placement is approved by the owner, 2026-12-07 (owner call 6).
  let reportTile: HTMLButtonElement | null = null;
  if (report) {
    const rep = tile('report-open', null);
    rep.mark.append(glyph('report'));
    rep.tip.textContent = REPORT_COPY.open;
    rep.btn.setAttribute('aria-label', REPORT_COPY.open);
    rep.btn.onclick = () => report.open(rep.btn);
    rep.btn.classList.add('p3-rail-tile');
    reportTile = rep.btn;
  }
  theme.querySelector('.p3-tile')?.classList.add('p3-rail-tile');
  // Q2909.9 A: the web's rail holds Theme, Components and Export, and no Minimize.
  // #5095 S2 (the owner's O1 A, 2026-12-08): below the height the rail needs, Help, Report a problem and Appearance fold
  // into one More tile (`moreMenu`). #2075 S2 (the owner, 2026-12-11): with Start in the rail, Minimize folds too, first,
  // so the folded rail keeps the logo at 420 and every tile inside the window at 380, as it did before Start.
  const more = moreMenu(cleanups, {
    minimize: minimize ? () => minimize.querySelector<HTMLElement>('[data-p3="agent-minimize"]')?.click() : null,
    help: () => help.btn.click(), report: report ? (opener) => report.open(opener) : null, chose: appearance.paint,
  });
  const folds = [minimize, help.btn, reportTile, theme].filter((n): n is HTMLElement => !!n);
  const onFold = (folded: boolean): void => { if (folded) appearance.close(false); else more.close(false); };
  const rail = mountRail({ logo: opts.logo(), areas: railAreas(host), go: goArea, foot: folds, pinned: agent, fold: { folds, more: more.node, onFold } });
  root.prepend(rail.node);
  root.dataset.shell = 'rail';
  previewHead.insertBefore(verdict, previewHead.children[1] ?? null);
  // #5484: before the drawer's and the windows' layers, so each covers the cards and holds them inert with the page.
  const cards = messageCards(cleanups, host === 'figma');
  root.append(cards.node);
  document.body.append(...cards.lines);
  if (update) root.append(update.layer, update.toast);
  // #6323, #6329: the writes' polite lines sit on the body, as the levers' do (`choice-live-holder`): the open Updates drawer
  // holds the frame before it inert, and the minimized strip hides the frame whole, and either would silence a line inside.
  for (const line of [activity?.live, update?.status]) if (line) { document.body.append(line); cleanups.push(() => line.remove()); }
  if (report) root.append(report.layer);
  // #1909: over Update file's, since a refused theme step can open it while that run ends.
  if (collisions) root.append(collisions.layer);
  if (brandMoved) root.append(brandMoved.layer);
  // #5210: the window layer after every other layer. The drawer holds inert what comes before its own layer, which was
  // this one too, so a start window open with the drawer was unreachable: drawn over it and inert.
  root.append(layer);
  const barMain = mountBar(opts.bar, { update: update?.button ?? null, exportPage }, cleanups);
  barSlot.append(barMain);

  // ── the ways into Color › Contrast and Tokens (#5095 S2) ──────────────────────────────────────────────────
  /** The verdict: Color › Contrast on its All pairs view, Roles, failures first (`showAllPairs`), the preview pane shown
   *  (the one a narrow window draws it in), and focus on the first row: the pair with the lowest margin. */
  function toAllPairs(): void {
    showAllPairs();
    pane = 'preview';
    if (page !== 'contrast') setPage('contrast'); else render();
    visit = 'list';
    syncSides();
    const row = previewBody.querySelector<HTMLElement>('[data-p3="contrast-row"]');
    row?.scrollIntoView({ block: 'nearest' });
    row?.focus({ preventScroll: true });
  }
  /** #5484: Color › Contrast's "Close to the limit": the preview on those pairs, its pane shown in a narrow window. */
  function toNearLimit(): void {
    showNearLimit();
    pane = 'preview';
    render();
    visit = 'list';
    syncSides();
    previewBody.querySelector<HTMLElement>('[data-p3="contrast-filter-near"]')?.focus();
  }
  // ── a press on the sample (#5484, Q-CT9 A) ───────────────────────────────────────────────────────────────
  /** Where the last press was made, while its setting is open: the way back, where one pane shows at a time. */
  let wayBack: { readonly page: typeof page; readonly target: string; readonly nth: number } | null = null;
  const backRow = hook(h('div', 'p3-smpback'), 'sample-back-row');
  const back = hook(h('button', 'p3-btn p3-btn-ghost p3-deplink'), 'sample-back');
  back.type = 'button';
  back.append(glyph('chev'), h('span', 'p3-btn-label', SAMPLE_BACK));
  backRow.append(back);
  function syncBack(): void { if (!wayBack) backRow.remove(); else if (!backRow.isConnected) levers.insertBefore(backRow, leversRegion); }
  const partsFor = (target: string): HTMLElement[] => [...previewBody.querySelectorAll<HTMLElement>('[data-opens]')].filter((n) => n.dataset.opens === target);
  /** The setting a press opened and the part that was pressed, marked until the person moves to another setting or leaves the
   *  page. A page redraws its rows whole, on an edit, a mode change or a font's answer, so what it draws is marked again. */
  let pressed: { readonly sel: string; readonly target: string; readonly nth: number } | null = null;
  const marks = new MutationObserver(() => markPressed());
  cleanups.push(() => marks.disconnect());
  function markPressed(): void {
    markSetting(levers, pressed?.sel ?? null);
    const part = pressed ? partsFor(pressed.target)[pressed.nth] : undefined;
    for (const n of previewBody.querySelectorAll<HTMLElement>('[data-picked]')) if (n !== part) delete n.dataset.picked;
    if (part) part.dataset.picked = 'true';
  }
  function setPressed(next: typeof pressed): void {
    pressed = next;
    marks.disconnect();
    if (next) for (const n of [levers, previewBody]) marks.observe(n, { childList: true, subtree: true });
    markPressed();
  }
  levers.addEventListener('focusin', (e) => {
    const row = pressed && settingRow(levers, pressed.sel);
    if (row && !row.contains(e.target as Node) && !backRow.contains(e.target as Node)) setPressed(null);
  });
  /** Open the setting `part` names: its page, its group, its row. On another page the sample stays beside it, the part where it
   *  was, so the two still read together. */
  function toSetting(part: HTMLElement): void {
    const target = part.dataset.opens!, to = settingOf(target);
    const from = { page, target, nth: partsFor(target).indexOf(part) }, y = part.getBoundingClientRect().top;
    if (searchQuery.trim()) search.querySelector<HTMLElement>('.p3-search-close')!.click();   // a search hides what it doesn't match
    pane = 'settings';
    if (page !== to.page) setPage(to.page); else render();
    visit = 'sample';
    syncSides();
    if (!openSetting(levers, to.sel, () => { if (holding) holdSettings(); })) { leversRegion.querySelector<HTMLElement>(':is(button, select, input):not(:disabled)')?.focus(); }
    setPressed({ sel: to.sel, target, nth: from.nth });
    const now = partsFor(target)[from.nth];
    if (now && drawn(now) && from.page !== page) { cancelEasedScroll(previewBody); previewBody.scrollTop += now.getBoundingClientRect().top - y; }
    wayBack = from;
    syncBack();
    // A pane that was hidden takes its width class a frame after it is shown, and its rows change height with it.
    afterFrame(() => showHit(levers));
  }
  back.onclick = () => {
    const to = wayBack!;
    wayBack = null;
    setPressed(null);
    pane = 'preview';
    if (page !== to.page) setPage(to.page); else render();
    visit = 'sample';
    syncSides();
    syncBack();
    const n = partsFor(to.target)[to.nth];
    (n ?? sideButtons[0]).focus({ preventScroll: true });
    n?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    if (n) afterFrame(() => { if (n.isConnected) n.scrollIntoView({ block: 'nearest', behavior: 'instant' }); });
  };
  /** A Color › Contrast token link: the Tokens area, opened on that token's row. */
  function toTokens(target: string): void {
    tokenTarget = target;
    if (page !== 'tokens') setPage('tokens'); else { menuFor = null; render(); }
  }
  previewTitle.tabIndex = -1;

  // ── selection ───────────────────────────────────────────────────────────────────────────────────
  let subFor: TabId | null = null;
  let subTabs: HTMLButtonElement[] = [];

  /** Select a place: its page is the store's page itself. */
  const go = (p: Place): void => {
    place = p;
    const moved = newPageOf(p);
    if (moved && page !== moved) setPage(moved); else render();
  };

  const buildSubRow = (): void => {
    const tab = place ? TABS.find((t) => t.id === place!.tab) : undefined;
    const want = tab?.subs ? tab.id : null;
    if (want === subFor) return;
    subFor = want;
    subRow.replaceChildren();
    subTabs = [];
    if (!tab?.subs) return;
    const seg = hook(h('div', 'p3-seg p3-subseg'), `${tab.id}-sub-row`);
    seg.setAttribute('role', 'tablist');
    seg.setAttribute('aria-label', `${tab.label} pages`);
    subTabs = tab.subs.map((s) => {
      const b = tabButton('p3-seg-tab', `p3-sub-${s.id}`, `${tab.id}-sub-${s.id}`, s.label, PANEL_ID);
      b.onclick = () => go({ tab: tab.id, sub: s.id });
      return b;
    });
    seg.addEventListener('keydown', (e) => {
      const to = nextTab(subTabs, e.target as HTMLElement, e.key);
      if (!to) return;
      e.preventDefault();
      to.focus();
      go({ tab: tab.id, sub: tab.subs![subTabs.indexOf(to as HTMLButtonElement)].id });
    });
    seg.append(...subTabs);
    subRow.append(seg);
  };

  // ── the moved page in the two panes (S2 on) ─────────────────────────────────────────────────────
  let mounted: NewPageKey | null = null;
  let paneCleanups: (() => void)[] = [];
  /** QA-I11: each page's two scroll positions, for this session, keyed by page. Saved as a page is released
   *  and put back, without animating, as it is mounted again. A pane not drawn when its page is released (the
   *  hidden one at narrow widths reads 0) keeps what it had. Nothing persists it: a reload starts afresh. */
  const scrollMemo = new Map<NewPageKey, { levers: number; preview: number }>();
  const drawn = (n: HTMLElement): boolean => n.getClientRects().length > 0;
  /** #6328: how far a pane is scrolled. In a short window the frame scrolls in its place, so it is how far the pane's top
   *  has gone up past the bar. */
  const paneTop = (n: HTMLElement): number => ('short' in root.dataset ? Math.max(0, bar.getBoundingClientRect().bottom - n.getBoundingClientRect().top) : n.scrollTop);
  /** Turn the short layout on or off, and keep the chosen pane where it was. The frame scrolls for as long as `data-short`
   *  is on, so the place can still be read once the window shows both panes. Both are drawn by then, so it asks for the
   *  pane the person chose, never the first one drawn. */
  const syncShort = (): void => {
    if (!drawn(root)) return;   // minimized: the strip's own window is short, and the frame is not in it
    const short = root.dataset.panes === 'one' && innerHeight < SHORT_BELOW;
    if (short === 'short' in root.dataset) return;
    const n = pane === 'preview' ? previewBody : levers, top = drawn(n) ? paneTop(n) : 0;
    root.scrollTop = 0;
    root.toggleAttribute('data-short', short);
    syncSticky();
    if (top) if (short) root.scrollTop = top + n.getBoundingClientRect().top - bar.offsetHeight; else n.scrollTop = top;
  };
  const unmountPanes = (): void => {
    if (mounted) {
      const was = scrollMemo.get(mounted);
      scrollMemo.set(mounted, {
        levers: drawn(levers) ? paneTop(levers) : was?.levers ?? 0,
        preview: drawn(previewBody) ? paneTop(previewBody) : was?.preview ?? 0,
      });
    }
    // A movement in flight belongs to the page being released, and so does any edit note.
    cancelEasedScroll(levers);
    cancelEasedScroll(previewBody);
    dropEdits();
    for (const c of paneCleanups) c();
    paneCleanups = [];
    levers.replaceChildren();
    leversRegion.replaceChildren();
    previewBody.replaceChildren();
    mounted = null;
    syncDerivedReadOnly();
    syncModeLine();
  };
  /** N-3 A (#1984): the levers panel read-only, with its one line, exactly while a page that edits the previewed mode
   *  shows a derived mode. Run on every mount, release and mode change. */
  function syncDerivedReadOnly(): void {
    const on = mounted !== null && NEW_PAGES[mounted].derivedReadOnly === true && isDerived(currentMode);
    holding = on;
    if (on) {
      holdSettings();
      leversHold.observe(leversRegion, HOLD_WATCH);
      const from = modeLabel(madeFrom(currentMode));
      leversNoteText.textContent = MODE_NOTE.derived(modeLabel(currentMode), from);
      leversNoteGo.replaceChildren(h('span', 'p3-btn-label', MODE_NOTE.go(from)));
      if (leversNote.parentNode !== levers || levers.firstChild !== leversNote) levers.prepend(leversNote);
    } else {
      leversHold.disconnect();
      releaseSettings();
      leversNote.remove();
    }
  }
  cleanups.push(subscribe('mode', syncDerivedReadOnly));
  /** The Light the mode in view goes back to: its own brand's, so an added brand's Dark goes to that brand's Light. */
  const lightOf = (mode: string): string => {
    const custom = builtTheme.customModes, groups = modeGroups(rp.modes, custom, '') ?? [{ brand: '', modes: rp.modes.map((m) => ({ mode: m as string, label: '' })) }];
    const mine = groups.find((g) => g.modes.some((x) => x.mode === mode));
    return (mine && appearanceSegments(mine, custom).find((s) => s.slot === 'light')?.mode) ?? 'light';
  };
  function syncModeLine(): void {
    const pageNow = mounted !== null ? NEW_PAGES[mounted] : null;
    // The brand as the INPUT holds it, which is what `setModeLever` writes by: an older custom mode names none there.
    const brand = brandState.customModes?.find((m) => m.name === currentMode)?.brand;
    const why = pageNow?.perMode && !isDerived(currentMode) && currentMode !== lightOf(currentMode)
      ? pageNow.perMode(modeLabel(currentMode), brand === undefined ? null : inSentence(brandLabel(brand, builtTheme.customModes, shownName(brandState)))) : null;
    const same = mounted === 'palettes' && keptMode !== null;
    if (why === null && !same) { modeLine.remove(); return; }
    setText(modeLineLead, why !== null ? MODE_LINE_COPY.lead(modeLabel(currentMode)) : MODE_LINE_COPY.same);
    setText(modeLineWhy, why ?? MODE_LINE_COPY.sameWhy);
    if (why === null) modeLineBack.remove(); else if (!modeLineBack.isConnected) modeLine.append(modeLineBack);
    if (levers.firstChild !== modeLine) levers.prepend(modeLine);
  }
  // Going back takes the line away, so focus goes to the first control in the settings rather than nowhere.
  const editIn = (mode: string): void => {
    setCurrentMode(mode as typeof currentMode);
    levers.scrollTop = 0;
    leversRegion.querySelector<HTMLElement>(':is(button, select, input):not(:disabled)')?.focus({ preventScroll: true });
  };
  modeLineBack.onclick = () => editIn(lightOf(currentMode));
  leversNoteGo.onclick = () => editIn(madeFrom(currentMode));
  cleanups.push(subscribe('mode', syncModeLine));
  // PM1 B (owner, 2026-10-08; #2321): a page that pins Light (Palettes; Components, #3129 Q3129.14 B). On the way in, the preview is switched to
  // Light, the mode the person had is kept, and the mode control is held in the disabled skin. On the way out, the
  // kept mode is put back, if the brand still ships it. The pin writes the store's own mode, so everything that reads
  // it (the page and the verdict) agrees with what the held control shows. A mode written by anything else
  // while pinned (a brand loaded, which starts at the brand's first mode) is the new starting point: the kept mode is
  // dropped, and nothing is put back.
  let pinned = false;
  let keptMode: typeof currentMode | null = null;
  let pinWriting = false;
  const pinWrite = (m: typeof currentMode): void => { pinWriting = true; try { setCurrentMode(m); } finally { pinWriting = false; } };
  /** Run as the place changes, before the next page is mounted, so it mounts in the mode it will show. */
  const syncModePin = (next: NewPageKey | null): void => {
    const pin = next !== null ? NEW_PAGES[next].pinsLight ?? null : null;
    if (pin && !pinned) {
      pinned = true;
      keptMode = currentMode === 'light' ? null : currentMode;
      if (keptMode !== null) pinWrite('light');
    } else if (!pin && pinned) {
      pinned = false;
      const back = keptMode;
      keptMode = null;
      if (back !== null && back !== currentMode && (rp.modes as readonly string[]).includes(back)) pinWrite(back);
    }
    modes.hold(pin ? pin.why : null);
  };
  cleanups.push(subscribe('mode', () => { if (pinned && !pinWriting) keptMode = null; }));
  cleanups.push(unmountPanes, () => { for (const c of menuCleanups ?? []) c(); menuCleanups = null; });
  // QA-B9: record which lever section each interaction is in. Records only; an edit handler turns a record
  // into a note, and nothing else moves the preview (V1).
  cleanups.push(trackLeverSections(levers));

  /** Mount a page's levers and preview, where they were left. */
  const mountPanes = (moved: NewPageKey): void => {
    const row = NEW_PAGES[moved];
    row.levers(levers, paneCleanups, { ...opts.lend, nearLimit: toNearLimit });
    // The page mounted into the pane (its scroll container, which it reads as `host`); its nodes move into the
    // read-only region (N-3 A), which then becomes the pane's content.
    leversRegion.replaceChildren(...levers.childNodes);
    levers.replaceChildren(leversRegion);
    row.preview(previewBody, paneCleanups, { ...opts.lend, tokens: (t) => toTokens(t), openSetting: toSetting });
    // QA-B9: an edit the levers noted (`noteSectionEdit`, called by Surfaces & fills' and Interactive's edit
    // handlers) reveals the preview section its lever section pairs with. A page whose levers never note one
    // (Palettes reveals its palette itself; Brand has no pairs) is never moved by this. Subscribed after the
    // preview, so the reveal measures the preview this edit repainted.
    paneCleanups.push(subscribe('brand', () => { const s = takeSectionEdit(); if (s) revealEdit(previewBody, s); }));
    // QA-I11: back where this page was, at once (a restore is not an edit, and draws no movement).
    const at = scrollMemo.get(moved);
    levers.scrollTo({ top: at?.levers ?? 0, behavior: 'instant' });
    previewBody.scrollTo({ top: at?.preview ?? 0, behavior: 'instant' });
  };
  /** #4869: a page the web is still fetching. A line stands in both panes until it is here, then the page mounts in its place.
   *  If it can't be had, the line says so, and opening the page again asks again. */
  const openLater = (moved: NewPageKey, later: { readonly slot: Pick<Slot<unknown>, 'get' | 'load'>; readonly name: string }): void => {
    const lines = ([[leversRegion, 'p3-levers-body'], [previewBody, 'p3-stack p3-preview-stack']] as const).map(([pane, cls]) => {
      const line = hook(h('p', 'p3-review-line', LATER_COPY.opening(later.name)), 'page-opening');
      const body = h('div', cls);   // the pane's own padding, as a page's
      body.append(line);
      pane.replaceChildren(body);
      return line;
    });
    levers.replaceChildren(leversRegion);
    (drawn(levers) ? lines[0] : lines[1]).setAttribute('role', 'status');   // said once, by the pane that shows
    let left = false;
    paneCleanups.push(() => { left = true; });
    later.slot.load().then(() => { if (!left) { unmountPanes(); mountPanes(moved); mounted = moved; syncDerivedReadOnly(); } }, (e) => {
      console.error(`${later.name} did not load`, e);
      if (left) return;
      // A page from before a deploy can't link the new file, and asking again won't change that: only a reload does.
      for (const line of lines) line.textContent = e instanceof SyntaxError ? LATER_COPY.outdated(later.name) : LATER_COPY.missing(later.name);
      mounted = null;   // so the next draw of this place asks again
    });
  };

  let lastLayout: string | null = null;
  // The menu page, mounted while it is the page and released, subscriptions included, when it is not.
  let menuCleanups: (() => void)[] | null = null;
  /** The menu page mounted now, or null. */
  let menuFor: PageKey | null = null;
  const render = (): void => {
    const onMenu = !homeView && isMenuPage(page);
    // Written only when the layout a place calls for changes, never on every render. A home (#2879) takes the place of
    // whatever page is current, which stays mounted under it.
    const layout = homeView ? 'home' : onMenu ? 'page' : 'panes';
    const want = onMenu ? page : null;
    if (want !== menuFor) {
      if (menuCleanups) for (const c of menuCleanups) c();
      menuCleanups = null;
      menuPage.replaceChildren();
      // Export's content is the bar's (the export dialog's model is `main.ts`'s): it opens as the area does and closes
      // as the area is left.
      if (menuFor === 'export' && opts.bar.read().exportOpen) opts.bar.act.closeExport();
      menuFor = want;
      if (want === 'documentation' && PRISM3_HOST === 'figma' && opts.documentation) {
        menuCleanups = [];
        mountDocumentation(menuPage, opts.documentation, menuCleanups);
      } else if (PRISM3_HOST === 'figma' && typeof PRISM3_DEV === 'boolean' && PRISM3_DEV && want === 'remap' && opts.remap) {
        // #5563: development builds only, until the match and Apply steps exist (`REMAP_AREA`, `pages.ts`).
        menuCleanups = [];
        mountRemap(menuPage, { ...opts.remap, openUpdates: () => update?.button.click(), openHistory: () => update?.openHistory() }, menuCleanups);
      } else if (want === 'export' && exportPage) {
        menuCleanups = [];
        menuPage.append(exportPage);
        if (!opts.bar.read().exportOpen) opts.bar.act.toggleExport();
      } else if (want === 'tokens') {
        menuCleanups = [];
        mountTokens(menuCleanups);
      } else if (want === 'start') {
        // #2075 S2: Start, its review kept across visits (`start-area.ts` holds it for the session).
        menuCleanups = [];
        mountStart(menuPage, opts.start, menuCleanups);
      }
    }
    rail.paint(homeView ? null : areaOfPage(page), firstRun() && !homeView && !opts.waitingBrand?.waits());
    // #7032: the short window's first row is for the panes alone, so it is set again as they come and go.
    if (layout !== lastLayout) { root.dataset.layout = layout; lastLayout = layout; syncSticky(); }
    root.dataset.pane = pane;
    for (const b of paneButtons) b.setAttribute('aria-pressed', String(b === paneButtons[pane === 'settings' ? 0 : 1]));

    select(tabs, place ? tabs[tabData.findIndex((t) => t.id === place!.tab)] ?? null : null);
    domSelect.value = place?.tab ?? '';
    buildSubRow();
    select(subTabs, place?.sub ? subTabs[TABS.find((t) => t.id === place!.tab)!.subs!.findIndex((s) => s.id === place!.sub)] : null);
    // The moved page's levers and preview are mounted once per visit, and released when the place changes.
    const moved = place && !onMenu ? newPageOf(place) : null;
    if (moved !== mounted) {
      unmountPanes();
      syncModePin(moved);
      if (moved) {
        const { later } = NEW_PAGES[moved];
        if (later && !later.slot.get()) openLater(moved, later); else mountPanes(moved);
      }
      mounted = moved;
      visit = null;
      wayBack = null;
      setPressed(null);
      syncSides();
      syncBack();
      syncDerivedReadOnly();
      syncModeLine();
    }

    // The levers pane is the panel the tabs control. With nothing selected (a page no tab shows, the menu page) it
    // is a plain region.
    const labelledBy = place ? (place.sub ? `p3-sub-${place.sub}` : `p3-tab-${place.tab}`) : null;
    levers.setAttribute('aria-label', 'Settings');
    if (labelledBy) { levers.setAttribute('role', 'tabpanel'); levers.setAttribute('aria-labelledby', labelledBy); }
    else { levers.removeAttribute('role'); levers.removeAttribute('aria-labelledby'); }
    for (const t of [...tabs, ...subTabs]) t.setAttribute('aria-controls', PANEL_ID);
    root.dataset.place = place ? placeId(place) : '';

    // V1: the preview names the page's one home view. Nothing but a place change moves it.
    const home = place ? homeOf(place) : null;
    previewTitle.textContent = home ? viewLabel(home) : '';
    // #3129 R3 (the owner, 2026-10-28): on Components the page's title sits at the left of the levers header, where the
    // search sat, and the search goes flush right in that row, where Theme's tab row keeps it (Q835 A). The same node
    // moves, so the preview body keeps its name.
    const titleHome = root.dataset.place === 'components' ? nav : previewHead;
    if (previewTitle.parentElement !== titleHome) titleHome.prepend(previewTitle);
    const tabOf = place ? TABS.find((t) => t.id === place!.tab) : undefined;
    const pageName = (place?.sub ? tabOf?.subs?.find((x) => x.id === place!.sub)?.label : tabOf?.label) ?? '';
    pageHeading.textContent = pageName;
    if (onMenu || homeView || !pageName) pageHeading.remove();
    else if (!pageHeading.isConnected) head.insertBefore(pageHeading, nav);
    if (home) previewBody.dataset.view = home; else delete previewBody.dataset.view;
    fitSwitch();
    cards.fit();
  };

  /** #5095 S2: the Tokens area, full width in the menu page: its heading, then the token list (`main.ts`), in a host
   *  pinned light (D2: the list draws in `styles.css`, which has no dark theme), as Inspect drew it. The list's own
   *  controls redraw it in place, and so does every rebuild; a token a Color › Contrast link named opens on its row. */
  function mountTokens(cl: (() => void)[]): void {
    const wrap = hook(h('div', 'p3-tokens-page'), 'tokens-page');
    const tabList = h('div', 'p3-tabs');
    tabList.setAttribute('role', 'tablist');
    tabList.setAttribute('aria-label', TOKENS_COPY.title);
    const tiers = ([['primitive', 'Primitives'], ['semantic', 'Semantics']] as const).map(([k, label]) => {
      const b = tabButton('p3-tab', `p3-tokens-tab-${k}`, `token-tier-${k}`, label, 'p3-tokens-list');
      b.onclick = () => { if (opts.tokenTier.read() !== k) { opts.tokenTier.pick(k); paint(); } };
      return b;
    });
    tabList.append(...tiers);
    tabList.addEventListener('keydown', (e) => {
      const to = nextTab(tiers, e.target as HTMLElement, e.key);
      if (!to) return;
      e.preventDefault();
      to.focus();
      to.click();
    });
    const list = hook(h('div', 'p3-legacy-card'), 'token-list');
    list.dataset.theme = 'light';
    list.id = 'p3-tokens-list';
    list.setAttribute('role', 'tabpanel');
    wrap.append(h('p', 'p3-note p3-tokens-intro', TOKENS_COPY.intro), list);
    menuPage.append(pageHead(hook(h('h1', undefined, TOKENS_COPY.title), 'tokens-title'), tabList), wrap);
    let painting = false;
    let target = tokenTarget;
    tokenTarget = null;
    const paint = (): void => {
      if (painting) return;
      painting = true;   // the list can rebuild the theme as it draws, which notifies `brand` again
      try {
        const keep = menuPage.scrollTop;
        redrawKept(list, () => { list.replaceChildren(); opts.tokens(list, paint, target); });
        // Read after the draw: a token a link named opens on the half that holds it.
        const on = tiers[opts.tokenTier.read() === 'primitive' ? 0 : 1];
        select(tiers, on);
        list.setAttribute('aria-labelledby', on.id);
        if (!target) menuPage.scrollTop = keep;
      } finally { painting = false; }
      if (target) {
        target = null;
        // After the render that shows the page: the menu page is drawn only once the frame's layout is `page`. On the
        // task after that frame, not in its callback: a script scroll inside a frame callback is #4465's stall.
        afterFrame(() => {
          const row = list.querySelector<HTMLElement>('[data-p3="token-row-target"]');
          if (!row?.isConnected) return;
          row.scrollIntoView({ block: 'center' });
          row.focus({ preventScroll: true });
        });
      }
    };
    cl.push(subscribe('brand', paint));
    paint();
  }

  // A page change from anywhere: a tab, the Pages menu, a Continue button, a brand load.
  // #6310: an agent's brand that starts waiting while Start shows lets the other areas go.
  if (opts.waitingBrand) cleanups.push(subscribe('host', () => { if (firstRun()) render(); }));
  cleanups.push(subscribe('page', () => {
    if (areaOfPage(page) === 'theme') lastTheme = page;
    place = placeOfPage(page);
    // A change no tab started (Layout's Continue, style guides' Close) unmounts the control that had focus, which
    // would leave it on BODY (#2487 A5). Focus moves to what now says where the user is: the selected sub-tab or
    // tab, the tab select when narrow hides the row, or the menu page.
    const wasIn = panes.contains(document.activeElement) || menuPage.contains(document.activeElement);
    render();
    if (!wasIn || (document.activeElement && document.activeElement !== document.body)) return;
    if (root.dataset.layout === 'page') { if (!menuPage.contains(document.activeElement)) menuPage.focus({ preventScroll: true }); return; }
    const shown = (n: HTMLElement | undefined): n is HTMLElement => !!n && n.getClientRects().length > 0;
    const sel = (xs: HTMLElement[]): HTMLElement | undefined => xs.find((t) => t.getAttribute('aria-selected') === 'true');
    // #2909: on a rail area with no tab row (Components), the area's own tile says where the user is.
    [sel(subTabs), sel(tabs), domSelect, rail.node.querySelector<HTMLElement>('[aria-current="page"]') ?? undefined].find(shown)?.focus({ preventScroll: true });
  }));

  // ── width class and the sticky height ───────────────────────────────────────────────────────────
  const syncSticky = (): void => {
    const sticky = getComputedStyle(head).display === 'contents' ? bar : head;
    document.documentElement.style.setProperty('--chrome-h', `${sticky.offsetHeight}px`);
    // #6328: the short layout's first row, and what a scroll into view stops under, are the bar's own height.
    const short = 'short' in root.dataset && root.dataset.layout === 'panes';
    root.style.scrollPaddingTop = short ? `${bar.offsetHeight + 8}px` : '';   // and room for the focus ring
    root.style.gridTemplateRows = short ? `${bar.offsetHeight}px repeat(5, max-content)` : '';
  };
  // ── the bar's fit (#2214; the owner's BL1 A+B, BL2 A and BL3 A, 2026-10-06) ─────────────────────────────────────
  // The bar is one row whenever it fits. When it would not, by a measured check, the brand switcher's name is cut short
  // with an ellipsis (`data-bar-fit="trim"`, the owner's Q83 A; at the narrow tier too, #2262). While it is cut, the full
  // name stays its accessible name (its text) and its tooltip (`title`). The width is derived from ONE measurement of the
  // full bar, so it never depends on what is drawn and the state cannot flap; it is taken once per content change (a
  // mutation in the bar's controls, a font load, a change of tier) and reused while only the width moves. A breakpoint
  // would not hold: a longer brand name needs the cut sooner. (The steps before it dropped the tiles' labels, the product
  // name and a second row, and left with them, #3010.)
  let fullWidth: number | null = null;
  const measureFit = (): number => {
    delete root.dataset.barFit;   // everything shown; the step is set again before anything is drawn
    let full = 0, n = 0;
    for (const c of barMain.children) {
      if (c.getClientRects().length === 0) continue;   // not drawn, or a box-less layer (`display: contents`)
      const cs = getComputedStyle(c);
      if (cs.position === 'absolute' || cs.position === 'fixed') continue;
      n++;
      // A spacer grows into the free space and asks for none, so it adds only its gaps, less any margin that takes one
      // back (#4808: the narrow bar's spacer, `chrome.css`).
      full += (parseFloat(cs.flexGrow) > 0 ? 0 : c.getBoundingClientRect().width) + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight);
    }
    return full + Math.max(0, n - 1) * parseFloat(getComputedStyle(barMain).columnGap);
  };
  const fitBar = (): void => {
    const room = barMain.getBoundingClientRect().width;
    if (!room) return;   // not laid out yet: the observer calls again once it is
    fullWidth ??= measureFit();
    const trim = fullWidth > room + 0.01;
    if (trim) root.dataset.barFit = 'trim'; else delete root.dataset.barFit;
    const sw = barMain.querySelector<HTMLElement>('[data-p3="brand-switcher"]');
    const nameEl = sw?.querySelector<HTMLElement>('.p3-brand-name');
    const full = nameEl?.textContent ?? '';
    // The tooltip follows the cut, not the step (#2272). A `trim` can leave the name whole, when the measurement it was
    // picked from runs wider than the bar now draws, and then nothing is cut and nothing needs repeating. Read on the
    // drawn name, `trim` already set: its text's own width (a Range) past its box, beyond one layout unit, to the
    // fraction of a pixel that whole-pixel `scrollWidth` and `clientWidth` round away.
    let cut = false;
    if (nameEl && trim) {
      const r = document.createRange();
      r.selectNodeContents(nameEl);
      cut = r.getBoundingClientRect().width > nameEl.getBoundingClientRect().width + 1 / 64;
    }
    if (sw && cut && full) sw.title = full; else sw?.removeAttribute('title');
  };
  /** Q5484.7 A: the switch draws its words where they fit beside the row's tabs, or its menu's chosen page, and its icons
   *  where they don't. Measured with the words in, each time, so it depends on nothing drawn before it. */
  const fitSwitch = (): void => {
    delete paneToggle.dataset.icons;
    if (!paneToggle.getClientRects().length) return;
    const spare = (n: HTMLElement): number => n.clientWidth - n.scrollWidth;
    let fits = true;
    if (tabList.getClientRects().length) fits = spare(tabList) >= 0;
    else if (domRow.getClientRects().length) {
      const s = getComputedStyle(domSelect);
      const ink = measure.getContext('2d')!;
      ink.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      fits = ink.measureText(domSelect.selectedOptions[0]?.textContent ?? '').width <= domSelect.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    }
    if (fits) fits = spare(nav) >= 0;
    if (!fits) paneToggle.dataset.icons = 'true';
  };
  const measure = document.createElement('canvas');
  const refit = (): void => { fullWidth = null; fitBar(); fitSwitch(); };
  const mo = new MutationObserver(refit);
  mo.observe(barMain, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-busy', 'disabled'] });
  document.fonts.addEventListener('loadingdone', refit);
  cleanups.push(() => mo.disconnect(), () => document.fonts.removeEventListener('loadingdone', refit));
  const ro = new ResizeObserver(() => {
    // #5823: up to the window's edge, so the 60 the frame gives the run's rail is not counted against it: the rail comes and
    // goes by itself, and must not turn the page to the other layout as it does.
    const w = app.getBoundingClientRect().right - root.getBoundingClientRect().left;
    const tier = w <= NARROW_MAX ? 'narrow' : 'wide';
    // #6592: a change of tier swaps the area tabs and their select, so focus on the one that goes moves to the other.
    const held = root.dataset.w !== tier ? [...tabs, domSelect].find((n) => n === document.activeElement) : undefined;
    if (root.dataset.w !== tier) { root.dataset.w = tier; fullWidth = null; }
    if (held && !held.getClientRects().length) {
      [domSelect, tabs.find((t) => t.getAttribute('aria-selected') === 'true')].find((n) => !!n && n.getClientRects().length > 0)?.focus({ preventScroll: true });
    }
    root.dataset.panes = w <= ONE_PANE_MAX ? 'one' : 'two';
    syncShort();
    fitBar();
    fitSwitch();
    syncSticky();
    cards.fit();
  });
  ro.observe(root);
  ro.observe(head);
  ro.observe(bar);
  cleanups.push(() => ro.disconnect());
  const leversFit = new ResizeObserver(() => {
    const fit = levers.clientWidth > 0 && levers.clientWidth < LEVERS_SNUG_MAX ? 'snug' : 'full';
    if (levers.dataset.fit !== fit) levers.dataset.fit = fit;
  });
  leversFit.observe(levers);
  cleanups.push(() => leversFit.disconnect());
  root.dataset.w = app.getBoundingClientRect().width <= NARROW_MAX ? 'narrow' : 'wide';
  root.dataset.panes = app.getBoundingClientRect().width <= ONE_PANE_MAX ? 'one' : 'two';
  syncShort();

  render();

  /** #2879: show a home, or the studio again. */
  const setHome = (v: HomeView | null): void => {
    const same = JSON.stringify(v) === JSON.stringify(homeView);
    if (same) return;
    homeView = v;
    home.paint(v);
    render();
  };

  return {
    head, bar: barSlot, barMain, notices, cards, verdict, syncSticky, layer,
    setHome,
  };
};

/** The theme choices as menu radio items (concept v6): Light, Dark and System on the studio, Match Figma, Light and Dark
 *  on the plugin (`theme.ts`). The Appearance menu draws one set; the rail's More menu (#5095 S2, O1 A) another, under
 *  its own hooks, so both stay painted from the one choice. `done` closes the menu that holds them. */
const themeItems = (prefix: string, done: () => void): { readonly items: HTMLButtonElement[]; readonly paint: () => void } => {
  const items = THEME_CHOICES.map((c) => {
    const it = hook(h('button', 'p3-menu-item'), `${prefix}-${c.pref}`);
    it.type = 'button';
    it.setAttribute('role', 'menuitemradio');
    it.tabIndex = -1;
    const label = h('span', 'p3-menu-label', c.label);
    it.append(glyph(c.glyph), label);
    if (c.note) it.append(h('span', 'p3-menu-note', c.note));
    it.append(glyph('check'));
    it.onclick = () => { setThemePref(c.pref); done(); };
    return it;
  });
  const paint = (): void => {
    const cur = themeChoice();
    for (const [i, c] of THEME_CHOICES.entries()) items[i].setAttribute('aria-checked', String(c.pref === cur.pref));
  };
  return { items, paint };
};

/** The theme menu: a bar tile, "Theme", that opens a menu of radio items (`themeItems`). The tile shows the current
 *  choice's glyph, the rail's Appearance tile too (Q2995.3 B); its name and tooltip say the choice ("Theme: System"). */
const themeToggle = (cleanups: (() => void)[], label: string): { readonly node: HTMLElement; readonly close: (refocus: boolean) => void; readonly paint: () => void } => {
  const wrap = h('div', 'p3-popwrap');
  const { btn, mark, tip } = tile('theme-toggle', null);
  btn.setAttribute('aria-haspopup', 'menu');
  btn.setAttribute('aria-controls', 'p3-theme-menu');
  const menu = hook(h('div', 'p3-menu'), 'theme-menu');
  menu.id = 'p3-theme-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Theme');
  const { items, paint: paintItems } = themeItems('theme-option', () => { close(true); paint(); });
  menu.append(...items);
  // #5095 S2: the privacy note and the build stamp, which ended the Inspect menu, end this one (the owner's O5, 2026-12-08).
  menu.append(...aboutFoot());

  const paint = (): void => {
    const cur = themeChoice();
    mark.replaceChildren(glyph(cur.glyph));
    btn.setAttribute('aria-label', `${label}: ${cur.label}`);
    tip.textContent = `${label}: ${cur.label}`;
    paintItems();
  };
  cleanups.push(onThemeChange(paint));
  // Open, close and keys: the shared menu button (#2487 B5), which now opens on ArrowDown and keeps Escape here.
  const { close } = menuButton({ wrap, btn, menu, list: () => items, first: () => items.find((i) => i.getAttribute('aria-checked') === 'true') ?? items[0], cleanups });
  paint();
  wrap.append(btn);
  return { node: wrap, close, paint };
};

/** #5095 S2 (the owner's O1 A, 2026-12-08): the rail's More tile, drawn only while the rail is folded (`rail.ts` `fit`).
 *  Its menu holds what the foot folded, in the foot's order and with the same actions: Minimize (the plugin's, #2075 S2),
 *  Help, Report a problem, then
 *  everything the Appearance menu holds (the theme choices, the privacy note and the build stamp, O5). A menu button
 *  (`aria-haspopup`, `aria-expanded`), arrow keys, Home and End through the items, Escape closes it and focus returns to
 *  the tile (`menuButton`). "More" is approved by the owner, 2026-12-08. The tile draws its icon alone, like the foot's
 *  others (#3083), its name and tooltip "More". */
const moreMenu = (cleanups: (() => void)[], o: {
  readonly minimize: (() => void) | null;
  readonly help: () => void; readonly report: ((opener: HTMLElement) => void) | null;
  /** Repaints the Appearance tile, which a choice made here renames: choosing writes the preference, which notifies no one. */
  readonly chose: () => void;
}): { readonly node: HTMLElement; readonly close: (refocus: boolean) => void } => {
  const wrap = h('div', 'p3-popwrap');
  const { btn, mark, tip } = tile('rail-more', null);
  mark.append(glyph('more'));
  tip.textContent = 'More';
  btn.setAttribute('aria-label', 'More');
  btn.setAttribute('aria-haspopup', 'menu');
  btn.setAttribute('aria-controls', 'p3-more-menu');
  btn.classList.add('p3-rail-tile');
  const menu = hook(h('div', 'p3-menu'), 'more-menu');
  menu.id = 'p3-more-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'More');
  const item = (role: string, g: 'collapse' | 'help' | 'report', text: string, act: () => void): HTMLButtonElement => {
    const it = hook(h('button', 'p3-menu-item'), role);
    it.type = 'button';
    it.setAttribute('role', 'menuitem');
    it.tabIndex = -1;
    it.append(glyph(g), h('span', 'p3-menu-label', text));
    it.onclick = act;
    return it;
  };
  const min = o.minimize ? item('more-minimize', 'collapse', 'Minimize', () => { close(false); o.minimize!(); }) : null;
  const help = item('more-help', 'help', 'Help', () => { close(true); o.help(); });
  const rep = o.report ? item('more-report', 'report', REPORT_COPY.open, () => { close(false); o.report!(btn); }) : null;
  // The theme choices, a group named as the tile they came from. The caption, "Appearance", is approved by the owner, 2026-12-08.
  const group = h('div', 'p3-menu-group');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Appearance');
  const cap = h('div', 'p3-menu-cap', 'Appearance');
  cap.setAttribute('aria-hidden', 'true');
  const { items: themes, paint } = themeItems('more-theme-option', () => { close(true); paint(); o.chose(); });
  group.append(cap, ...themes);
  const div = h('div', 'p3-menu-div');
  div.setAttribute('role', 'separator');
  menu.append(...(min ? [min] : []), help, ...(rep ? [rep] : []), div, group, ...aboutFoot());
  const list = (): HTMLElement[] => [...(min ? [min] : []), help, ...(rep ? [rep] : []), ...themes];
  cleanups.push(onThemeChange(paint));
  // `before`: a choice made in the Appearance menu while the rail was unfolded is shown checked here.
  const { close } = menuButton({ wrap, btn, menu, list, first: () => min ?? help, before: paint, cleanups });
  paint();
  wrap.append(btn);
  return { node: wrap, close };
};

/** Settings search (the owner's QA note Q3, for review: keep or remove). A magnifier in the levers header
 *  opens a field in place; Escape closes it, clears the query and returns focus to the magnifier.
 *
 *  THE FIELD IS BUILT ONCE AND NEVER REBUILT. Typing writes the query to the store (`setSearch`); the page
 *  in view filters itself to it and reports its count (`search:hits`), which only the status line beside
 *  the field reads. Nothing a keystroke causes touches the input element, so the caret and the typed order
 *  hold. (Concept v6's search typed backwards because it re-rendered the field on every keystroke.)
 *
 *  What it searches in S1.2: the settings of the page in view, by name, description and key. Search
 *  across every page, and results that say which page a setting lives on, arrive with the levers panel,
 *  page by page, from S2. */
const searchControl = (cleanups: (() => void)[]): HTMLElement => {
  const wrap = hook(h('div', 'p3-search'), 'search');
  const open = hook(h('button', 'p3-btn p3-btn-ghost p3-btn-icon p3-search-open'), 'search-open');
  open.type = 'button';
  open.setAttribute('aria-label', 'Search settings');
  open.setAttribute('aria-expanded', 'false');
  open.setAttribute('aria-controls', 'p3-search-box');
  open.append(glyph('search'));
  const box = h('div', 'p3-search-box');
  box.id = 'p3-search-box';
  const input = hook(h('input', 'p3-search-input'), 'search-input');
  input.type = 'search';
  input.placeholder = 'Search settings';
  input.setAttribute('aria-label', 'Search settings');
  input.setAttribute('aria-describedby', 'p3-search-status');
  input.autocomplete = 'off';
  input.spellcheck = false;
  const status = hook(h('span', 'p3-search-status'), 'search-status');
  status.id = 'p3-search-status';
  status.setAttribute('role', 'status');
  // Closing is Escape in the field, or this button for a pointer. Either clears the query.
  const closeBtn = hook(h('button', 'p3-btn p3-btn-ghost p3-btn-icon p3-search-close'), 'search-close');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close search');
  closeBtn.append(glyph('x'));
  box.append(glyph('search'), input, status, closeBtn);
  wrap.append(open, box);

  const show = (yes: boolean): void => {
    wrap.dataset.open = String(yes);
    open.setAttribute('aria-expanded', String(yes));
  };
  open.onclick = () => { show(true); input.focus(); };
  const close = (): void => {
    input.value = '';
    setSearch('');
    show(false);
    open.focus();
  };
  input.addEventListener('input', () => setSearch(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    close();
  });
  closeBtn.onclick = close;
  const paint = (): void => {
    // #6350, DRAFT where it says "set": Components counts the sets its list shows, and settings where one matched. Both
    // together leave "match" out, so the line is no longer than it was and the field keeps its room.
    const n = searchHits, sets = searchSets;
    const found = ([[sets, 'set'], [n, 'setting']] as const).flatMap(([k, word]) => (k ? [`${k} ${word}${k === 1 ? '' : 's'}`] : []));
    status.textContent = !searchQuery.trim() || n === null ? ''
      : found.length > 1 ? found.join(', ') : found[0] ? `${found[0]} match${n + (sets ?? 0) === 1 ? 'es' : ''}` : `No ${sets === null ? 'setting' : 'set'} on this page matches`;
  };
  cleanups.push(subscribe('search:hits', paint));
  // A query left from an earlier frame (the start screen and back) reopens with it, rather than filtering
  // a page behind a closed field.
  if (searchQuery) { input.value = searchQuery; show(true); } else show(false);
  // #7203: a search belongs to the rail area it was typed in. Carried to another, it filtered a page nobody searched.
  let area = areaOfPage(page);
  cleanups.push(subscribe('page', () => {
    const was = area;
    area = areaOfPage(page);
    if (area === was || !searchQuery) return;
    input.value = '';
    show(false);
    setSearch('');
  }));
  paint();
  return wrap;
};
