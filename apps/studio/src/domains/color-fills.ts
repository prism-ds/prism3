/**
 * Color › Surfaces & fills, the levers panel (UI redesign S4a; concept v6's Surfaces & fills page, V8, V9,
 * V10, R2, R5; S4c, the owner's decisions Q22 to Q30; S4d, Q44 to Q50).
 *
 * WHAT IT DRAWS, from the page's sections in `shell/pages.ts`: the intro and jump links to each section (Q49);
 * **Background fills** (one set for the mode the preview shows, Q22, as rows in the Foreground rows' pattern since
 * S4f, QA-B1: under "Default" Primary, Secondary and Tertiary, QA-B3 (the contrast floor sat there until #4804 moved it
 * to Color › Contrast, `domains/color-contrast.ts`); under "Inverse" the inverse fill's palette select, then Inverse primary,
 * secondary and tertiary; each row names its token, Q41, and opens the step picker, Q45); **Scrim** (S4f, QA-B10:
 * the scrim's strength, Standard / Strong (#3050), and its read-only row, out of Background fills; then, #3093, the panel
 * over it, `foreground.raised`, read-only, with a link that opens Dialog surface, its one home in Components › Dialog);
 * **Foreground** (the neutral ladder,
 * page and inverse, Q44); **Foreground fills** (a row per fill: a small swatch, its name and role, and a button
 * that opens the step picker under the row, with the ratio on it; then the subtle fills, the on-color inks and
 * the inverse fills, Q49); **Text color** (the same rows for the text inks, page and inverse: the permanent,
 * primary text editor, owner decision Q20; no link row, Q28: links are edited on Interactive only); **Border**
 * (page and inverse, the focus rings read-only, #1966); **Icon** (the icon contrast lever's block, as Color ›
 * Interactive drew it, holding the note and the button that unpairs icons, Q50, or pairs them again, Q61, with a
 * padlock that says which, QA-I10, QA-B12; then every icon role, locked to its text role while icons match text);
 * **Fields** (a row per `field.*` role, page and inverse, Q29); **Gradients** (the switch at the far end of the
 * section's title row, HP5, then an editor per gradient with editable stops and no bar of its own, QA-B13 to QA-B16). A section's
 * inverse rows sit under the preview's "Inverse" sub-heading. Every lever is shown (R2: this page shows every
 * lever). Last, the way on to Interactive.
 *
 * WRITES. Every write goes through `state/fills-input.ts`. Each control writes what the S4a page's control
 * for that mode wrote, byte for byte on the persisted brand: since S4c the surface controls write the
 * previewed mode's `surfaces` key, where S4a drew a Light group and a Dark group. The Fields rows are new
 * writes (`setRoleOverride`, the one `field.fill` always had), and so are S4d's rows. The Primary (was Page) and
 * band step pickers write what the selects they replace wrote (Q45). Where this page differs from concept v6, it is
 * by the owner's decision (`docs/superpowers/ui-redesign/decisions-2026-10-01-qa.md`):
 *   · every control edits the mode the preview shows (Q19, Q22), not light only as v6's R5 had it;
 *   · the options are the legacy page's: every neutral step for the page, the inverse band as
 *     a palette and a step, one palette per row in the step picker (Q21).
 *
 * HOW IT REPAINTS: by store subscription only (plan §5). A control writes through `fills-input.ts` and calls
 * `rebuild()`; the `brand` topic repaints this panel, the preview and the chrome, and `mode` repaints both.
 * The panel is redrawn whole, keeping focus on the element that had it (by hook and position), so a picker
 * stays open on its row and a choice in it keeps its focus. It never names a legacy repaint tier and never
 * imports `main.ts` (`test-shell-imports.ts`).
 */
import { lastError, brandState, currentMode, inMode, rebuild, searchQuery, setPage, setSearchHits, subscribe, theme } from '../state/store';
import { composite, contrast, hexToRgb } from '@prism3/engine';
import { isDerived } from '../state/verdict';
import {
  BORDER_ROWS, FIELD_ROWS, FILL_ROWS, FOCUS_ROLES, FOREGROUND_ROWS, ICON_ROWS, PAIR_ICONS_CONFIRM, TEXT_ROWS, addGradient, addStop, bandOf, bandPalettes, editGradient, gradStopHex,
  iconOverrideCount, iconsPaired, lockedTo, overrideOf, pageOf, pagePalettes, pairIcons, paletteOf, readGradients, removeGradient, removeStop, renameGradient, rolesIn,
  setBandPalette, setBandStep, setCenter, gradientLine, ownGradients, setGradientsOn, setRowOverride, setStopPalette, setStopPosition, setStopStep,
  SCRIM_ROLE, SURFACE_TOKENS, alsoGroundsOf, brandScrimStrength, setScrimStrength, brandInteractiveGround, setInteractiveGround, clearFloorReset, groundHexOf, setInverseTier, setSurfaceBase, setSurfaceTier, stepOfPath, stepsOf, surfaceSourceOf, tierOf, unpairIcons, washReadOf,
  type FillRow, type InverseTier, type PageTier,
} from '../state/fills-input';
import { resetChoice } from '../state/interactive-input';
import { GLASS_NAME_HINT, GLASS_SOURCES, addGlassRole, glassLabel, glassNameRefusal, readGlassRoles, removeGlassRole, setGlassAlpha, setGlassSource, sourceOf } from '../state/glass-input';
import { DOMAINS, ICONS_DESC, pageOfTab, type PageData, type Section } from '../shell/pages';
import { componentsPage, setComponentsPage } from '../state/components-page';
import type { BlockKey } from '../state/component-groups';
import { leverHook } from '../levers/controls';
import { modeLabel } from '../shell/preview';
import { glyph, h, hook } from '../shell/dom';
import { choice, infoTip, inlineConfirm, jumpLabel, leverBlock, leverOf, onCommitted, promoteLever, paintSwatch, selectField, setText, switchButton, plainLabel, type LeverBlock, keepFocus, markRefused } from '../ui/lever-kit';
import { noteSectionEdit, scrollToStart } from '../preview/follow-edit';
import { tokenNote } from '../ui/token-line';
import { FOLD_COPY, allHead, foldSection, searchFolds } from '../ui/section-fold';
import { applyShow, drawCount, filterBar, focusAnchor, markLevers, leverChanged, resolvedShade, rowValue, shadeName, type Leaf, type Show } from '../ui/changed';
import { baselineRoleOf, unoverridden } from '../state/interactive-input';
import { fmtRatio, stepPicker, worstRatio, type StepPickerOpts } from '../ui/step-picker';

/** The sections that stay open: Page background fills and Scrim. Every one after them is a fold (#5484, Q-CT1 A). */
const FIRST_FOLD = 2;
const PAGE = (DOMAINS.find((d) => d.id === 'color') as { subpages: readonly PageData[] }).subpages.find((p) => p.id === 'fills')!;
/** The page the Continue button opens: the next Color sub-page, by the store's page key. */
const NEXT = { label: 'Interactive', page: 'interactive' } as const;

/** #3093: the panel over the scrim, set by Dialog surface (`raisedSurface`), whose one home is Components › Dialog. */
const RAISED_ROLE = 'foreground.raised';
/** The read-only row's words. DRAFT for the owner (#3093). */
const RAISED_COPY = {
  label: 'Dialog panel',
  link: (lever: string): string => `Set by ${lever}`,
} as const;

/** The question the Gradients switch asks before it takes the brand's own gradients out (#6058). DRAFT for the owner, in
 *  the mode-off confirm's words. */
const GRADIENTS_OFF = {
  title: (n: number): string => `Turn off Gradients: drops ${n} gradient${n === 1 ? '' : 's'}`,
  back: 'Turning Gradients on again in this session brings them back.',
  action: 'Turn off Gradients',
} as const;

/** Something drawn that search can hide and a refusal can mark. */
type Item = { el: HTMLElement; said: string; key: string; block?: LeverBlock; refmark?: HTMLElement; changed?: boolean; below?: boolean; open?: boolean;
  reset?: () => void; resetUnder?: Element | null };

/** A row's name on its own, away from its section's title: "Primary border", "Danger icon, inverse", "Icon on brand",
 *  "Primary foreground". A label that already says what it is ("Field border") is left as it is. */
const pickerName = (r: FillRow): string => {
  const kind = /(?:^|\.)(border|icon)\./.exec(r.role)?.[1] ?? (/(?:^|\.)foreground\.(primary|secondary|tertiary)$/.test(r.role) ? 'foreground' : undefined);
  let name = r.label;
  if (kind && !name.toLowerCase().includes(kind)) {
    name = name.startsWith('On ') ? `${kind.charAt(0).toUpperCase()}${kind.slice(1)} on ${name.slice(3)}` : name.replace(/^(\w+)/, `$1 ${kind}`);
  }
  return r.role.startsWith('inverse.') && !/inverse/i.test(name) ? `${name}, inverse` : name;
};
/** The plain name of the text color an icon follows, as it reads inside a sentence. An inverse one says so. */
const plainNameOf = (role: string): string => {
  const l = [...TEXT_ROWS, ...FILL_ROWS].find((r) => r.role === role)?.label ?? role;
  return `${l.charAt(0).toLowerCase()}${l.slice(1)}${role.startsWith('inverse.') ? ', inverse' : ''}`;
};

/** The hook a fill or text row carries for `role`, and its picker button's. */
const rowHook = (role: string): string => `fill-row-${role.replace(/\./g, '-')}`;

/** Mount the Surfaces & fills levers into `host`. Subscriptions are released through `cleanups`. */
export const mountFillsLevers = (host: HTMLElement, cleanups: (() => void)[]): void => {
  const root = hook(h('div', 'p3-levers-body'), 'fills-levers');
  host.replaceChildren(root);
  /** The role whose step picker is open, or null. One at a time, under its row (v6). */
  let openRole: string | null = null;
  /** The key the last edit wrote, so an engine refusal marks the lever or row that caused it. */
  let lastEdited: string | null = null;
  /** True while the re-pair confirm is open under the Icon section's Pair button (Q52, Q61). */
  let confirmPair = false;
  /** True while the Gradients switch asks before it takes the brand's own gradients out (#6058). */
  let confirmGradients = false;
  let items: Item[] = [];
  /** The background rows, which one lever block holds, so each is counted and filtered on its own (#5484). */
  let surfLeaves: Leaf[] = [];
  /** Which rows show: every one, what a person changed, or what is below its contrast floor. */
  let show: Show = 'all';
  /** The open picker's focus, by role, from the last draw. */
  const pickers = new Map<string, () => void>();
  /** A glass fill being named (#3106, Q827 A): null while there is none, else the name typed so far, kept across
   *  redraws. Its refusal shows once Add was tried. `focusGlassName` puts focus in the field on the next draw. */
  let glassDraft: string | null = null;
  let glassTried = false;
  let focusGlassName = false;

  const edit = (key: string, write: () => void): void => {
    lastEdited = key;
    clearFloorReset();   // a floor reset's notice lasts until the next edit (Q69 A)
    write();
    noteSectionEdit(key, key.startsWith('row:') ? key.slice(4) : undefined);   // QA-B9: the edit, and only an edit, reveals its preview section
    rebuild();
  };

  // ── Background fills: the page, its tiers and the inverse fill, for the previewed mode ──
  // One set of controls (owner decision Q22), where S4a drew a Light group and a Dark group: each control
  // writes `surfaces.<the previewed mode>`, as that mode's group did. A custom mode, which has no surfaces of its own,
  // shows the ones it is drawn from, disabled, with its own line. A derived mode shows them too, and the frame holds
  // the whole panel read-only under its one line (N-3 A, #1984).
  // S4f (the owner's QA-B1, QA-B3, QA-B6, QA-B7): the controls are rows in the Foreground rows' pattern, a swatch,
  // the name with its token under it, then the step picker, under two sub-headings at the rows' sub-heading size:
  // "Default" (Primary, which was "Page", Secondary and Tertiary; the contrast floor sat here too, and moved to Color ›
  // Contrast in #4804) and
  // "Inverse" (the inverse fill's palette, then its three tiers; BG1 A shortened both). Every control
  // writes exactly what the control it replaces wrote (the floor's step picker the floor select's value).
  const surfaces = (): Item[] => {
    // The lever's name is the section's (owner decision Q26), not the manifest's "Page surfaces", so the section
    // title says it once (BG1 A, `promoteLever`), as Gradients' does. Its info text is the owner's (approved 2026-10-02), for this page
    // only: the manifest's description is the engine's, shared with MCP and the emission, and stays as it is.
    const b = leverBlock('surfaces', {
      label: 'Page background fills',
      desc: 'The page, its tiers and the inverse.',
    });
    const { source: m, family, editable } = surfaceSourceOf(currentMode);
    const roles = rolesIn(m);
    const nPal = inMode('neutral', m);
    const rampOf = (p: string): StepPickerOpts['palettes'][number] => ({ palette: p, steps: (theme.palettes.find((x) => x.palette === p)?.steps ?? []).map((s) => ({ key: s.key, hex: s.hex })) });
    /** `role` with the mode's own `field` cleared, as Reset clears it. The set contrast floor goes too: Reset drops one
     *  the page can no longer hold (Q69 A), and the engine would refuse it here. */
    const automaticSurface = (field: string, role: string): string => resolvedShade(baselineRoleOf(role, m, (t) =>
      ({ ...t, surfaces: { ...t.surfaces, [m]: { ...t.surfaces?.[m], [field]: undefined, floorStep: undefined } } })));
    /** One background row (QA-B1): the swatch, the name with its token under it (a `label` for the button, so the
     *  control is named by what it sets), the button that opens the step picker (owner decision Q45), and the
     *  picker under the row while it is open. `key` is the picker's slot in `openRole`. `info` adds the row's own
     *  info button beside its name, its note drawn under the row (QA-B6). */
    const surfRow = (o: { key: string; id: string; hk: string; label: string; token: string | null; rowRole: string; hex: string; changed: boolean; shade: string; info?: string;
      /** Its key under `surfaces.<mode>`: what Automatic is once changed is read with it cleared. */
      field: string; picker: Omit<StepPickerOpts, 'modeLabel' | 'onClose' | 'name' | 'token'> }): HTMLElement => {
      const wrap = h('div', 'p3-fillrow-wrap');
      const val = rowValue(o.changed, o.shade);
      // Every row is the one grid: swatch, name, and the picker on the right (#2179: the contrast floor's picker sat
      // under its name).
      const row = hook(h('div', 'p3-fillrow'), 'surface-row');
      row.dataset.role = o.rowRole;
      const sw = h('span', 'p3-fill-sw');
      sw.dataset.content = '';
      sw.style.background = o.hex;
      // The name with its token under it is the shared `plainLabel` (QA-B2, #2041), a `label` for the button. A row with
      // its own info button (the contrast floor, a setting with no token) keeps a wrapper: its label first, the button
      // beside it.
      let nm: HTMLElement;
      let tip: HTMLElement | null = null;
      if (o.info || !o.token) {
        const lab = h('label', 'p3-fill-label', o.label);
        lab.htmlFor = o.id;
        nm = h('div', 'p3-fill-name');
        const line = h('div', 'p3-fill-nameline');
        line.append(lab);
        if (o.info) {
          const t = infoTip(`p3-tip-${o.id}`, o.label, o.info);
          tip = t.tip;
          line.append(t.button);
        }
        nm.append(line);
      } else nm = plainLabel(o.token, o.label, o.id);
      const btn = hook(h('button', 'p3-btn p3-btn-page p3-pick'), o.hk);
      btn.type = 'button';
      btn.id = o.id;
      const open = openRole === o.key && editable;
      btn.setAttribute('aria-expanded', String(open));
      // The accessible name starts with the visible label, word for word (WCAG 2.5.3). An Auto floor on a tier's step adds
      // the role it follows (owner, option 1 on #2193): "Contrast floor, Light: Auto · neutral 050, follows
      // background.secondary. Pick a step". `full` is the tooltip (FL1 A: the floor's full sentence, or its step).
      btn.setAttribute('aria-label', `${o.label}, ${modeLabel(currentMode)}: ${val.full}. Pick a step`);
      btn.title = val.full;
      if (o.changed) btn.dataset.changed = 'true';
      btn.append(h('span', 'p3-btn-label', val.text), glyph('chev'));
      btn.disabled = !editable;
      btn.onclick = () => {
        const opening = openRole !== o.key;
        openRole = opening ? o.key : null;
        render();
        if (opening) pickers.get(o.key)?.();
      };
      row.append(sw, nm, btn);
      wrap.append(row);
      if (tip) wrap.append(tip);
      if (open) {
        const pk = stepPicker({ name: `${o.label} background`, ...(o.token ? { token: `color.${o.token}` } : {}), ...o.picker, modeLabel: modeLabel(currentMode),
          ...(o.changed ? { autoShade: automaticSurface(o.field, o.rowRole) } : {}),
          onClose: () => { openRole = null; render(); root.querySelector<HTMLElement>(`#${o.id}`)?.focus(); } });
        wrap.append(pk.el);
        pickers.set(o.key, pk.focusCurrent);
      }
      surfLeaves.push({ el: wrap, changed: o.changed, below: false, open });
      return wrap;
    };
    /** A background tier (#1972): unset, it reads Auto and the step the engine derived (the ladder's own); a pick
     *  writes the input, and Return to Auto clears it. The page tiers pick from the Page's palettes (White, the neutral
     *  steps, Black, and in a light mode the brand's others, #5976), the inverse tiers from every palette the inverse fill can draw from, browsed in the picker's
     *  own palette select (a palette is chosen by picking a step on it, so choosing one writes nothing by itself). */
    const tierRow = (tier: PageTier | InverseTier, label: string, hk: string, palettes: StepPickerOpts['palettes'],
      write: (palette: string, step: string | undefined) => void): HTMLElement => {
      const token = SURFACE_TOKENS[tier];
      const set = tierOf(m, tier);
      const res = roles[token];
      const at = stepOfPath(res?.path);
      const fixed = res?.path?.split('.').pop() ?? '';
      return surfRow({
        key: `surface:${tier}`, id: `p3-surf-${tier}`, hk, label, token, rowRole: token, field: tier, hex: res?.hex ?? '#ffffff',
        changed: set != null, shade: shadeName(set ?? at ?? { palette: '', step: fixed }),
        picker: {
          palettes,
          current: set ?? (at ? { palette: at.palette, step: at.step } : fixed === 'white' || fixed === 'black' ? { palette: nPal, step: fixed } : null),
          against: null, overridden: set != null,
          onPick: (p, step) => edit('surfaces', () => write(p, step)), onAuto: () => edit('surfaces', () => write(nPal, undefined)),
        },
      });
    };
    const grp = hook(h('div', 'p3-modegroup'), 'surfaces-group');
    grp.dataset.mode = m;

    // ── Default (BG1 A, approved copy: the section title already says "background fills") ──
    const def = hook(h('div', 'p3-fillrows'), 'surface-default-rows');
    def.append(h('h3', 'p3-rows-sub p3-rows-sub-first', 'Default'));
    // Primary (QA-B3: "Page" was its name; it is `background.primary`): white, black, or a neutral step, in the step
    // picker (Q45), and in a light mode a light step of any palette the inverse fill can use (#5976). No Auto: an unset base reads as the step the engine resolves (dark's is neutral 900, #5792). A pick writes the key exactly as the Page
    // control wrote it (`setSurfaceBase`).
    const at = stepOfPath(roles[SURFACE_TOKENS.base]?.path);
    const page = pageOf(m) ?? { palette: at?.palette ?? nPal, step: at?.step ?? (family === 'dark' ? 'black' : 'white') };
    // Set by hand when it isn't the page the mode starts on. Reset clears it (#5484, Q-CT4 A); it had no way back (Q21, Q45).
    const baseChanged = pageOf(m) != null && !(page.palette === nPal && page.step === (family === 'dark' ? '900' : 'white'));
    def.append(surfRow({
      key: 'surface:base', field: 'base', id: 'p3-surf-base', hk: 'surface-base-pick', label: 'Primary', token: SURFACE_TOKENS.base, rowRole: SURFACE_TOKENS.base,
      hex: roles[SURFACE_TOKENS.base]?.hex ?? '#ffffff', changed: baseChanged,
      // A page on another palette (#5976) names that palette, not the grays.
      shade: shadeName(page),
      picker: {
        palettes: pagePalettes(m, true), current: page,
        against: null, overridden: baseChanged,
        onPick: (p, step) => edit('surfaces', () => setSurfaceBase(m, step, p)), onAuto: () => edit('surfaces', () => setSurfaceBase(m, undefined)),
      },
    }));
    for (const [tier, label] of [['secondary', 'Secondary'], ['tertiary', 'Tertiary']] as const) {
      def.append(tierRow(tier, label, `surface-${tier}-pick`, pagePalettes(m, false), (p, step) => setSurfaceTier(m, tier, step, p)));
    }
    // ── Inverse (BG1 A, approved copy) ──
    const inv = hook(h('div', 'p3-fillrows'), 'surface-inverse-rows');
    inv.append(h('h3', 'p3-rows-sub', 'Inverse'));
    // The inverse fill's palette first (#898; Q55: it stays a select). Choosing one is its own write: it seeds the
    // darkest step (`setBandPalette`).
    const band = bandOf(m);
    const pf = h('div', 'p3-field');
    const pl = h('label', 'p3-field-label', 'Inverse fill palette');
    pl.htmlFor = 'p3-surf-band';
    const ps = selectField('p3-surf-band', `Inverse fill palette, ${modeLabel(currentMode)}`, 'surface-band-palette', (v) => edit('surfaces', () => setBandPalette(m, v)));
    ps.set(bandPalettes().map((p) => ({ v: p, l: p === nPal ? 'Neutral' : p })), band.palette);
    ps.select.disabled = !editable;
    pf.append(pl, ps.el);
    inv.append(pf);
    // Inverse primary: the step on the fill's palette (Q45), writing what the step control wrote, Auto included.
    const curSteps = stepsOf(band.palette);
    const bandAuto = band.palette === nPal ? stepOfPath(roles[SURFACE_TOKENS.inverseBase]?.path)?.step ?? '' : String(curSteps[curSteps.length - 1] ?? '');
    // The stored step is a number (`50`); the ramp's key is padded (`050`).
    const bandKey = band.step == null ? null : curSteps.find((s) => Number(s) === Number(band.step)) ?? band.step;
    inv.append(surfRow({
      key: 'surface:band', field: 'inverseBase', id: 'p3-surf-bandstep', hk: 'surface-band-step-pick', label: 'Inverse primary', token: SURFACE_TOKENS.inverseBase, rowRole: SURFACE_TOKENS.inverseBase,
      hex: roles[SURFACE_TOKENS.inverseBase]?.hex ?? '#000000', changed: bandKey != null, shade: shadeName({ palette: band.palette, step: bandKey ?? bandAuto }),
      picker: {
        palettes: [rampOf(band.palette)], current: { palette: band.palette, step: bandKey ?? bandAuto },
        against: null, overridden: bandKey != null,
        onPick: (_p, step) => edit('surfaces', () => setBandStep(m, step)), onAuto: () => edit('surfaces', () => setBandStep(m, undefined)),
      },
    }));
    const bandSteps = bandPalettes().map(rampOf);
    for (const [tier, label] of [['inverseSecondary', 'Inverse secondary'], ['inverseTertiary', 'Inverse tertiary']] as const) {
      inv.append(tierRow(tier, label, `surface-${tier === 'inverseSecondary' ? 'inverse-secondary' : 'inverse-tertiary'}-pick`, bandSteps, (p, step) => setInverseTier(m, tier, p, step)));
    }
    grp.append(def, inv);
    b.ctl.append(grp);
    return [{ el: b.el, said: `${b.said} default inverse background fills primary secondary tertiary inverse fill palette ${Object.values(SURFACE_TOKENS).join(' ')}`, key: 'surfaces', block: b }];
  };

  /** A choice's own way back to automatic (#5484, Q-CT25 A), under it once changed. */
  const resetting = (key: string) => (): void => edit(key, () => resetChoice(key));

  /** The Scrim section (S4f, QA-B10): out of Background fills into its own section, as the preview's Scrim section is.
   *  Since #3050 (owner Q825 B) it is the `scrimStrength` lever's block: Standard / Strong as chips (the label and
   *  option names are DRAFTS), then the scrim's read-only row, which reads out the step the choice gives this mode. */
  const scrim = (): Item[] => {
    const b = leverBlock('scrimStrength', { group: true });
    const L = leverOf('scrimStrength');
    const opts = (L?.options ?? []).map((o) => ({ v: String(o.value) as ReturnType<typeof brandScrimStrength>, l: o.label }));
    const c = choice(L?.label ?? 'Scrim strength', 'scrim-strength-choice', opts, (v) => edit('scrimStrength', () => setScrimStrength(v)));
    c.set(brandScrimStrength());
    b.ctl.append(c.el);
    const r = scrimRow();
    if (r) {
      const wrap = h('div', 'p3-fillrow-wrap');
      wrap.append(r);
      b.ctl.append(wrap);
    }
    // #3093: the panel over the scrim follows it. A section draws its first item, so the block and the row share one box.
    const raised = raisedRow();
    const item: Item = { el: b.el, said: `${b.said} scrim ${SCRIM_ROLE}`, key: 'scrimStrength', block: b, changed: leverChanged('scrimStrength'), reset: resetting('scrimStrength') };
    if (!raised) return [item];
    const box = hook(h('div', 'p3-fillrows'), 'scrim-rows');
    box.append(b.el, raised.el);
    return [{ el: box, said: '', key: 'scrim-rows' }, item, raised];
  };

  /** #3339 (owner C): the darkest ground the brand's controls may sit on, `interactiveGround`, as two chips under the
   *  contrast floor it narrows. Marked advanced in the manifest. The label, option names and description are DRAFTS. */
  const controlGround = (): Item[] => {
    const b = leverBlock('interactiveGround', { group: true });
    const L = leverOf('interactiveGround');
    const opts = (L?.options ?? []).map((o) => ({ v: String(o.value) as ReturnType<typeof brandInteractiveGround>, l: o.label }));
    const c = choice(L?.label ?? 'Controls sit on', 'interactive-ground-choice', opts, (v) => edit('interactiveGround', () => setInteractiveGround(v)));
    c.set(brandInteractiveGround());
    b.ctl.append(c.el);
    return [{ el: b.el, said: `${b.said} controls interactive ground page floor`, key: 'interactiveGround', block: b, changed: leverChanged('interactiveGround'), reset: resetting('interactiveGround') }];
  };

  /** #3093: the panel over the scrim, `foreground.raised`, read-only: a fill row's swatch, name and role, and in place
   *  of the picker a link to its control, Dialog surface (`raisedSurface`), whose one home is Components › Dialog. The
   *  link opens that block and puts focus on the lever's checked chip, as Field options' way to Control shape does. */
  const raisedRow = (): Item | null => {
    const res = rolesIn(currentMode)[RAISED_ROLE];
    if (!res) return null;
    const L = leverOf('raisedSurface');
    const lever = L?.label ?? 'Dialog surface';
    const el = hook(h('div', 'p3-fillrow'), 'raised-row');
    el.dataset.role = RAISED_ROLE;
    const sw = h('span', 'p3-fill-sw');
    sw.dataset.content = '';
    paintSwatch(sw, res);
    const go = hook(h('button', 'p3-btn p3-btn-ghost p3-deplink'), 'raised-surface-link');
    go.type = 'button';
    go.append(h('span', 'p3-btn-label', RAISED_COPY.link(lever)), glyph('chevr'));
    go.onclick = () => {
      const dialogs: BlockKey = 'dialogs';
      setComponentsPage({ optsOpen: new Set([...componentsPage().optsOpen, dialogs]) });
      setPage(pageOfTab('components'));
      const home = document.querySelector<HTMLElement>(`[data-p3="${leverHook('raisedSurface')}"]`);
      home?.scrollIntoView({ block: 'start' });
      home?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
    };
    el.append(sw, tokenNote(RAISED_ROLE, RAISED_COPY.label), go);
    const wrap = h('div', 'p3-fillrow-wrap');
    wrap.append(el);
    return { el: wrap, said: `${RAISED_COPY.label} ${RAISED_ROLE} ${lever} raisedSurface`.toLowerCase(), key: `row:${RAISED_ROLE}`, changed: false };
  };

  /** The scrim, read-only (owner decision, 2026-10-02): a fill row's swatch, name and role, and in place of the
   *  picker its primitive and opacity in the previewed mode. A wash has no ramp step to swap in, so there is
   *  nothing to pick (the reasons are on `washSourceRead` in `main.ts`). Its swatch composites the wash over the
   *  mode's page, as the preview's scrim card does. */
  const scrimRow = (): HTMLElement | null => {
    const roles = rolesIn(currentMode);
    const r = roles[SCRIM_ROLE];
    if (!r) return null;
    const { primitive, opacity } = washReadOf(r);
    const el = hook(h('div', 'p3-fillrow'), 'scrim-row');
    el.dataset.role = SCRIM_ROLE;
    // The owner's A6 (2026-10-03): the wash sits over the chrome's transparency checkerboard (`p3-checker`, Palettes'
    // alpha swatches), so the swatch reads as translucent, in either chrome theme.
    const sw = hook(h('span', 'p3-fill-sw p3-checker'), 'scrim-swatch');
    const wsh = hook(h('span', 'p3-scrim-wash'), 'scrim-wash');
    wsh.dataset.content = '';
    const n = parseInt(r.hex.slice(1), 16);
    wsh.style.background = `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${r.alpha ?? 1})`;
    sw.append(wsh);
    const nm = tokenNote(SCRIM_ROLE, 'Scrim');
    const read = hook(h('span', 'p3-fill-read', `${primitive} · ${opacity}%`), 'scrim-readout');
    read.title = 'A translucent wash has no ramp step to swap in — a step of the neutral ramp is opaque, and would replace the wash rather than retint it.';
    el.append(sw, nm, read);
    return el;
  };

  /** The Glass section (#3073, owner Q806, Q807 A; every string a DRAFT for the owner): the shipped white glass,
   *  read-only as the scrim is, then each glass fill the brand adds (`glassRoles`), and a button that adds one. The
   *  engine checks a source, and a refusal marks the block.
   *
   *  #3106: an added fill's row is the shipped glass's, its swatch, its readable name over its token and, on the right,
   *  a small remove button (the gradient's), with its color and opacity on a line under the name. Its name is not a
   *  field any more. That field was the cause of the picker reading "Page color" after Card color was chosen: a
   *  rename commits a task after the field's `change`, so a click on the picker redrew the row under the open menu,
   *  and the pick landed on the replaced select, whose handler named the fill's old name and wrote nothing. A name is
   *  typed once, when the fill is added (Q827 A): a field that starts empty, with a hint, the token it will make, and
   *  the reason a name can't be used, checked as it is typed and drawn in place, so typing never redraws the page. */
  const glass = (): Item[] => {
    const b = leverBlock('glassRoles', { label: 'Glass', group: true });
    const roles = rolesIn(currentMode);
    const list = hook(h('div', 'p3-list'), 'glass-list');
    const shipped = roles['glass.surface'];
    if (shipped) list.append(washRow('glass.surface', 'Glass surface', 'glass-surface', shipped));
    const added = readGlassRoles();
    Object.entries(added).forEach(([name, g], i) => {
      const token = `glass.${name}`;
      const r = hook(h('div', 'p3-glassrow'), 'glass-role-row');
      r.dataset.role = token;
      const head = h('div', 'p3-glasshead');
      const sw = hook(h('span', 'p3-fill-sw p3-checker'), 'glass-role-swatch');
      const res = roles[token];
      if (res) {
        const wsh = h('span', 'p3-scrim-wash');
        wsh.dataset.content = '';
        const n = parseInt(res.hex.slice(1), 16);
        wsh.style.background = `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${res.alpha ?? 1})`;
        sw.append(wsh);
      }
      const rm = hook(h('button', 'p3-btn p3-btn-page p3-btn-icon'), 'glass-role-remove');
      rm.type = 'button';
      rm.setAttribute('aria-label', `Remove glass fill ${name}`);
      rm.append(glyph('x'));
      rm.onclick = () => edit('glassRoles', () => removeGlassRole(name));
      head.append(sw, hook(tokenNote(token, glassLabel(name)), 'glass-role-name'), rm);
      const ctl = h('div', 'p3-glassctl');
      const src = selectField(`p3-glass-src-${i}`, `${glassLabel(name)} color`, 'glass-role-source', (v) => edit('glassRoles', () => setGlassSource(name, v)));
      const cur = sourceOf(g);
      src.set([...GLASS_SOURCES, ...(GLASS_SOURCES.some((o) => o.v === cur) ? [] : [{ v: cur, l: cur.slice(cur.indexOf(':') + 1) }])], cur);
      const pf = h('div', 'p3-colorfield p3-numfield');
      const al = hook(h('input', 'p3-hex-input p3-num-input'), 'glass-role-alpha');
      al.type = 'number'; al.min = '1'; al.max = '99'; al.step = '1';
      al.value = String(g.alpha);
      al.setAttribute('aria-label', `${glassLabel(name)} opacity, percent`);
      // An empty field puts its value back rather than writing nothing (#2487 A6).
      onCommitted(al, (v) => {
        if (!v.trim()) { al.value = String(g.alpha); return; }
        edit('glassRoles', () => setGlassAlpha(name, Number(v)));
      });
      pf.append(al, h('span', 'p3-colorfield-meta', '%'));
      ctl.append(src.el, pf);
      r.append(head, ctl);
      list.append(r);
    });
    if (glassDraft === null) {
      const add = hook(h('button', 'p3-btn p3-addrow'), 'glass-role-add');
      add.type = 'button';
      add.append(glyph('plus'), h('span', 'p3-btn-label', 'Add glass fill'));
      add.onclick = () => { glassDraft = ''; glassTried = false; focusGlassName = true; render(); };
      list.append(add);
    } else list.append(glassNameRow(Object.keys(added)));
    b.ctl.append(list);
    return [{ el: b.el, said: `${b.said} glass surface ${Object.keys(added).map((n) => `glass.${n}`).join(' ')}`, key: 'glassRoles', block: b, changed: Object.keys(added).length > 0 }];
  };

  /** The name of the glass fill being added (#3106, Q827 A): the field, empty at first and required, its hint, the token
   *  the name makes (`color.glass.<name>`), Add and Cancel, and under them why the name can't be used. Each keystroke
   *  updates the token and the reason in place; Add (or Enter) adds the fill only under a name `glassNameRefusal`
   *  takes, and Escape or Cancel closes the row and writes nothing. */
  const glassNameRow = (taken: readonly string[]): HTMLElement => {
    const wrap = hook(h('div', 'p3-glassdraft'), 'glass-draft');
    const lab = h('label', 'p3-field-label', 'Name');
    lab.htmlFor = 'p3-glass-name';
    const line = h('div', 'p3-faceadd-row');
    const nf = h('div', 'p3-colorfield');
    const input = hook(h('input', 'p3-hex-input p3-name-input'), 'glass-name-input');
    input.type = 'text';
    input.id = 'p3-glass-name';
    input.spellcheck = false;
    input.autocomplete = 'off';
    input.required = true;
    input.placeholder = GLASS_NAME_HINT;
    input.value = glassDraft ?? '';
    input.setAttribute('aria-describedby', 'p3-glass-name-tok p3-glass-name-why');
    nf.append(input);
    const add = hook(h('button', 'p3-btn p3-btn-page'), 'glass-name-add');
    add.type = 'button';
    add.append(glyph('plus'), h('span', 'p3-btn-label', 'Add'));
    const cancel = hook(h('button', 'p3-btn p3-btn-page p3-btn-icon'), 'glass-name-cancel');
    cancel.type = 'button';
    cancel.setAttribute('aria-label', 'Cancel adding a glass fill');
    cancel.append(glyph('x'));
    const btns = h('div', 'p3-glassdraft-btns');
    btns.append(add, cancel);
    line.append(nf, btns);
    const tok = hook(h('span', 'p3-fill-tok'), 'glass-name-token');
    tok.id = 'p3-glass-name-tok';
    const why = hook(h('p', 'p3-state p3-state-warn'), 'glass-name-refusal');
    why.id = 'p3-glass-name-why';
    why.setAttribute('aria-live', 'polite');
    const paint = (): void => {
      const v = input.value.trim();
      setText(tok, `color.glass.${v || '<name>'}`);
      const no = glassNameRefusal(input.value, taken);
      // Empty is refused only once Add was tried: a field that has not been typed in yet is not an error.
      const shown = no && (glassTried || v) ? no : null;
      why.hidden = !shown;
      why.replaceChildren(...(shown ? [glyph('warn'), h('span', undefined, shown)] : []));
      if (shown) { input.setAttribute('aria-invalid', 'true'); nf.dataset.refused = 'true'; }
      else { input.removeAttribute('aria-invalid'); delete nf.dataset.refused; }
    };
    const close = (): void => { glassDraft = null; glassTried = false; focusGlassName = false; render(); root.querySelector<HTMLElement>('[data-p3="glass-role-add"]')?.focus(); };
    const submit = (): void => {
      glassTried = true;
      if (glassNameRefusal(input.value, taken)) { paint(); input.focus(); return; }
      const name = input.value;
      glassDraft = null;
      glassTried = false;
      edit('glassRoles', () => addGlassRole(name));
    };
    input.addEventListener('input', () => { glassDraft = input.value; paint(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    });
    add.onclick = submit;
    cancel.onclick = close;
    paint();
    wrap.append(lab, line, tok, why);
    return wrap;
  };

  /** A translucent role, read-only: the scrim row's swatch over the checkerboard, its name and token, and its
   *  primitive and opacity in the previewed mode (#3073, the shipped glass). */
  const washRow = (role: string, label: string, prefix: string, r: NonNullable<ReturnType<typeof rolesIn>[string]>): HTMLElement => {
    const { primitive, opacity } = washReadOf(r);
    const el = hook(h('div', 'p3-fillrow'), `${prefix}-row`);
    el.dataset.role = role;
    const sw = hook(h('span', 'p3-fill-sw p3-checker'), `${prefix}-swatch`);
    const wsh = h('span', 'p3-scrim-wash');
    wsh.dataset.content = '';
    const n = parseInt(r.hex.slice(1), 16);
    wsh.style.background = `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${r.alpha ?? 1})`;
    sw.append(wsh);
    el.append(sw, tokenNote(role, label), hook(h('span', 'p3-fill-read', `${primitive} · ${opacity}%`), `${prefix}-readout`));
    return el;
  };

  // ── fill and text rows, each with the step picker under it (V9, V10) ──────────────────────────────
  /** One overridable row: the swatch, the name and role, and the button that opens the step picker. */
  const row = (r: FillRow, groundHex?: string): Item | null => {
    const mode = currentMode;
    const roles = rolesIn(mode);
    const res = roles[r.role];
    if (!res) return null;
    const palette = paletteOf(r);
    const steps = stepsOf(palette);
    if (!steps.length) return null;
    // An icon row is locked to its text row while icons match text (Q50, #1968): read-only, naming what it follows.
    const follows = lockedTo(mode, r);
    const locked = follows !== null;
    const ov = overrideOf(mode, r.role);
    const at = stepOfPath(res.path);
    // A role on a fixed primitive (an on-color ink on `white` or `black`) has no step; its Auto names the primitive.
    // A see-through one (a quiet status background in dark, #5792) says its opacity, as the scrim's readout does.
    const wash = res.alpha !== undefined && res.alpha > 0 && res.alpha < 1;
    const atName = resolvedShade(res);
    // A field fill that is transparent draws on the checkerboard (#5479), so it reads as no fill, not as white.
    const tf = r.transparent;
    const transparent = !!tf && ov === undefined;
    // What the role is measured against, and its floor. A field fill is judged by its value ink on it.
    // A role held to its floor on more grounds than its own (`border.tertiary`, #5185) passes them as `also`, so the
    // picker rates each step at its worst across all of them and says so, and the row's ratio is that worst too.
    const also = tf ? [] : alsoGroundsOf(res, roles);
    const against = tf
      ? (roles[tf.ink] ? { hex: roles[tf.ink]!.hex, name: tf.ink, floor: tf.floor } : null)
      : res.against && res.against !== 'self' && (res.min ?? 0) > 0
        ? { hex: groundHexOf(roles, res.against) ?? '#ffffff', name: res.against, floor: res.min!, ...(also.length ? { also } : {}) }
        : null;
    const ratio = !tf && res.against && res.against !== 'self' && typeof res.ratio === 'number'
      ? (against?.also?.length ? worstRatio(res.hex, against) : res.ratio) : null;
    // #4187.3 A: a row in a group that has a contrast target, but none of its own, reads its ratio on the group's ground, so
    // the list keeps one rhythm. It has no floor, so it is never below one.
    const shownRatio = ratio ?? (!tf && res.against === 'self' && groundHex ? contrast(composite(hexToRgb(groundHex), hexToRgb(res.hex), res.alpha ?? 1), hexToRgb(groundHex)) : null);
    const below = ratio !== null && (res.min ?? 0) > 0 && ratio + 1e-9 < res.min!;

    const el = hook(h('div', 'p3-fillrow'), rowHook(r.role));
    el.dataset.role = r.role;
    const sw = h('span', 'p3-fill-sw');
    sw.dataset.content = '';
    paintSwatch(sw, transparent ? null : res);
    const nm = (locked ? tokenNote : plainLabel)(r.role, r.label);
    const btn = hook(h('button', 'p3-btn p3-btn-page p3-pick'), 'fill-pick');
    btn.type = 'button';
    btn.id = `p3-pick-${r.role.replace(/\./g, '-')}`;
    btn.dataset.role = r.role;
    // No picker is drawn open over a derived mode's read-only panel (N-3 A).
    const open = openRole === r.role && !locked && !isDerived(mode);
    btn.setAttribute('aria-expanded', String(open));
    const follow = follows !== null ? `Follows ${plainNameOf(follows)}` : null;
    const val = follow !== null ? { text: follow, full: follow } : rowValue(ov !== undefined, transparent ? 'Transparent' : atName);
    btn.title = val.full;
    if (ov !== undefined) btn.dataset.changed = 'true';
    btn.append(h('span', 'p3-btn-label', val.text));
    if (shownRatio !== null) {
      const rr = h('small', 'p3-pick-ratio', fmtRatio(shownRatio));
      if (below) { rr.dataset.below = 'true'; rr.append(glyph('x')); }
      btn.append(rr);
    }
    btn.append(glyph('chev'));
    btn.setAttribute('aria-label', `${r.label}: ${val.full}${shownRatio !== null ? `, ${fmtRatio(shownRatio)}` : ''}${below ? ', below floor' : ''}${follows !== null ? '' : '. Pick a step'}`);
    btn.disabled = locked;
    if (follows !== null) btn.dataset.follows = follows;
    btn.onclick = () => {
      const opening = openRole !== r.role;
      openRole = opening ? r.role : null;
      render();
      // Opening a picker puts focus on its current step; closing it leaves focus on this button.
      if (opening) pickers.get(r.role)?.();
    };
    el.append(sw, nm, btn);
    const refmark = h('p', 'p3-refmark');
    refmark.setAttribute('role', 'note');
    refmark.append(glyph('x'), h('span', undefined, 'Refused. The preview keeps the last valid theme.'));
    refmark.hidden = true;
    const wrap = h('div', 'p3-fillrow-wrap');
    wrap.append(el, refmark);
    if (open) {
      const key = `row:${r.role}`;
      const pk = stepPicker({
        name: pickerName(r), token: `color.${r.role}`,
        modeLabel: modeLabel(mode),
        palettes: [{ palette, steps: (theme.palettes.find((p) => p.palette === palette)?.steps ?? []).map((s) => ({ key: s.key, hex: s.hex })) }],
        current: transparent || wash || !at || at.palette !== palette ? null : { palette, step: at.step },
        against,
        overridden: ov !== undefined,
        autoShade: transparent ? undefined : ov === undefined ? atName : resolvedShade(baselineRoleOf(r.role, mode, unoverridden(r.role, mode))),
        onPick: (_p, step) => edit(key, () => setRowOverride(mode, r, step)),
        onAuto: () => edit(key, () => setRowOverride(mode, r, undefined)),
        onClose: () => { openRole = null; render(); root.querySelector<HTMLElement>(`#${btn.id}`)?.focus(); },
      });
      wrap.append(pk.el);
      pickers.set(r.role, pk.focusCurrent);
    }
    return { el: wrap, said: `${r.label} ${r.role}${r.alsoSays ? ` ${r.alsoSays}` : ''}`.toLowerCase(), key: `row:${r.role}`, refmark, changed: ov !== undefined, below, open };
  };

  /** A focus ring, read-only until #1966: a fill row's swatch, name and role, and in place of the picker the step
   *  it resolves to in the previewed mode. */
  const focusRow = (role: string, label: string): Item | null => {
    const res = rolesIn(currentMode)[role];
    if (!res) return null;
    const el = hook(h('div', 'p3-fillrow'), 'focus-row');
    el.dataset.role = role;
    const sw = h('span', 'p3-fill-sw');
    sw.dataset.content = '';
    paintSwatch(sw, res);
    const nm = tokenNote(role, label);
    const at = stepOfPath(res.path);
    el.append(sw, nm, hook(h('span', 'p3-fill-read', at ? `${at.palette} ${at.step}` : (res.path ?? '')), 'focus-readout'));
    const wrap = h('div', 'p3-fillrow-wrap');
    wrap.append(el);
    return { el: wrap, said: `${label} ${role}`.toLowerCase(), key: `row:${role}`, changed: false };
  };

  /** A section's rows, under the line that says which mode they edit. A row that starts a group (`sub`) is drawn
   *  under that group's sub-heading, the preview section's own ("Inverse"). */
  /** The ground each group of `list` is measured on (#4187.3 A): the ground of the group's rows that have a contrast target,
   *  by the group's sub-heading (`''` for the first). A group with no target has none, and a group whose targets disagree has none. */
  const groundsOf = (list: readonly FillRow[]): Map<string, string> => {
    const roles = rolesIn(currentMode);
    const found = new Map<string, Set<string>>();
    let sub = '';
    for (const r of list) {
      if (r.sub) sub = r.sub;
      const x = roles[r.role];
      if (x?.against && x.against !== 'self' && (x.min ?? 0) > 0) {
        const hex = roles[x.against]?.hex;
        if (hex) found.set(sub, (found.get(sub) ?? new Set()).add(hex));
      }
    }
    const out = new Map<string, string>();
    for (const [k, v] of found) if (v.size === 1) out.set(k, [...v][0]!);
    return out;
  };
  const rows = (key: string, list: readonly FillRow[], lead: HTMLElement[] = [], tail: (sub: string | undefined) => Item[] = () => [], groupRatio = false): Item[] => {
    const box = hook(h('div', 'p3-fillrows'), `${key === 'fills' ? 'fill' : key === 'fields' ? 'field' : key}-rows`);
    const out: Item[] = [];
    box.append(...lead);
    let sub: string | undefined;
    const close = (): void => { for (const it of tail(sub)) { box.append(it.el); out.push(it); } };
    const grounds = groupRatio ? groundsOf(list) : new Map<string, string>();
    for (const r of list) {
      if (r.sub) { close(); sub = r.sub; box.append(h('h3', 'p3-rows-sub', r.sub)); }
      const it = row(r, grounds.get(sub ?? ''));
      if (it) { box.append(it.el); out.push(it); }
    }
    close();
    return [{ el: box, said: '', key }, ...out];
  };
  const foreground = (): Item[] => rows('foreground', FOREGROUND_ROWS, [], () => [], true);
  const fills = (): Item[] => rows('fills', FILL_ROWS);
  const text = (): Item[] => rows('text', TEXT_ROWS);
  // The focus rings close their group, page and inverse, as the preview's Border section pairs them.
  const border = (): Item[] => rows('border', BORDER_ROWS, [], (sub) => {
    const f = focusRow(sub ? FOCUS_ROLES[1] : FOCUS_ROLES[0], 'Focus');
    return f ? [f] : [];
  });
  /** The Icon section (Q50, Q61): while icons match text, one note and the button that unpairs them, above rows
   *  that each say which text role they follow (tertiary follows none, #6693; the note's words for it are DRAFT). Unpaired, the rows edit, and the note and its button say the
   *  other way: "Pair icons with text" re-pairs through `pairIcons`, as every control that sets `iconContrast` to
   *  `'text'` does, writing at once with no icon override to lose and otherwise asking first, in place, in
   *  `PAIR_ICONS_CONFIRM`'s words (Q52, Q60). Cancel writes nothing.
   *
   *  S4f (the owner's QA-I10 and QA-B12): the note and its button sit in the icon contrast lever's own block, as
   *  Color › Interactive drew that lever (its name and info button, the info text Interactive's Icons copy,
   *  `ICONS_DESC`, APPROVED), at the top of the section. The button carries a padlock that says the state: shut
   *  while icons are paired (the rows are locked to their text), open while they are not. The glyph is decorative;
   *  the button keeps its words as its name, and the note beside it says the state in words. */
  const icon = (): Item[] => {
    const b = leverBlock('iconContrast', { desc: ICONS_DESC });
    const paired = iconsPaired();
    const note = hook(h('div', 'p3-icon-pair'), paired ? 'icons-paired' : 'icons-unpaired');
    const btn = hook(h('button', 'p3-btn p3-btn-page p3-icon-lock'), paired ? 'icons-unpair' : 'icons-pair');
    btn.type = 'button';
    btn.dataset.locked = String(paired);
    btn.append(glyph(paired ? 'lock' : 'unlock'), h('span', 'p3-btn-label', paired ? 'Unpair icons from text' : 'Pair icons with text'));
    // Read-only in a derived mode with the rest of the panel (Q56, Q59; held by the frame since N-3 A, #1984): HC and
    // wireframe follow Light and Dark, so the pairing is edited there.
    note.append(h('p', 'p3-icon-pair-note', paired
      ? 'Icons follow their text color, except tertiary. Unpair them to set icons on their own.'
      : 'Icons are set on their own. Pair them to follow their text color again.'), btn);
    // Pairing again is this choice's automatic (Q-CT25 A), so its Reset asks exactly as Pair does.
    const pair = (): void => {
      if (!iconOverrideCount()) { edit('icons', () => pairIcons()); return; }
      confirmPair = true;
      render();
    };
    if (paired) {
      btn.onclick = () => edit('icons', () => unpairIcons());
      confirmPair = false;
    } else {
      btn.onclick = pair;
      const n = iconOverrideCount();
      if (confirmPair && n && !isDerived(currentMode)) {
        note.append(inlineConfirm('icons-pair-confirm', {
          title: PAIR_ICONS_CONFIRM.title, body: [PAIR_ICONS_CONFIRM.body(n)], action: PAIR_ICONS_CONFIRM.action(n),
          onConfirm: () => { confirmPair = false; edit('icons', () => pairIcons()); },
          onCancel: () => { confirmPair = false; render(); },
          back: () => root.querySelector<HTMLElement>('[data-p3="icons-pair"], [data-p3="icons-unpair"]'),
        }));
      } else confirmPair = false;
    }
    b.ctl.append(note);
    const [box, ...rest] = rows('icon', ICON_ROWS);
    // The lever block heads the section's box, above the line that says which mode the rows edit: the pairing is
    // brand-wide, the rows are the previewed mode's.
    box.el.prepend(b.el);
    return [box, { el: b.el, said: b.said, key: 'icons', block: b, changed: leverChanged('iconContrast'), reset: pair }, ...rest];
  };
  const fields = (): Item[] => rows('fields', FIELD_ROWS);

  // ── Gradients: the switch, then an editor per gradient (v6: stops are editable) ─────────────────
  // S4f (the owner's QA-B13 to QA-B16): the switch sits at the top right of the block's header; the levers draw no
  // gradient of their own (the preview pane shows each one); each gradient is set apart from the next by a divider
  // with room on both sides, and Add gradient by its own divider and more room above it.
  const gradients = (): Item[] => {
    const b = leverBlock('gradients', { forId: 'p3-gradients-switch' });
    const on = !!brandState.gradients;
    const turn = (v: boolean): void => {
      if (v || !ownGradients().length) { edit('gradients', () => setGradientsOn(v)); return; }
      confirmGradients = true;
      render();
    };
    const sw = switchButton('p3-gradients-switch', 'Gradients', 'gradients-switch', turn);
    sw.set(on);
    b.el.querySelector('.p3-lever-head')?.append(sw.el);
    // #6058: turning off asks when the brand has gradients of its own, as turning a mode off does, and lists them.
    if (confirmGradients && ownGradients().length && !isDerived(currentMode)) {
      const ul = h('ul', 'p3-confirm-list');
      for (const g of ownGradients()) ul.append(h('li', undefined, gradientLine(g)));
      b.ctl.append(inlineConfirm('gradients-off-confirm', {
        title: GRADIENTS_OFF.title(ownGradients().length), body: [ul, GRADIENTS_OFF.back], action: GRADIENTS_OFF.action,
        onConfirm: () => { confirmGradients = false; edit('gradients', () => setGradientsOn(false)); },
        onCancel: () => { confirmGradients = false; render(); },
        back: () => root.querySelector<HTMLElement>('[data-p3="gradients-switch"]'),
      }));
    } else confirmGradients = false;
    // Read-only in a derived mode (owner decision Q59), brand-wide as they are: the frame holds the panel (N-3 A).
    if (on) {
      const list = hook(h('div', 'p3-glist'), 'gradient-list');
      const palNames = theme.palettes.map((p) => p.palette);
      readGradients().forEach((g, gi) => {
        const card = hook(h('div', 'p3-gedit'), 'gradient-editor');
        card.dataset.gradient = g.name;
        const top = h('div', 'p3-list-row');
        const nf = h('div', 'p3-colorfield');
        const name = hook(h('input', 'p3-hex-input p3-name-input'), 'gradient-name');
        name.type = 'text';
        name.spellcheck = false;
        name.value = g.name;
        name.setAttribute('aria-label', 'Gradient name');
        // Committed through the kit (#2487 A2), so Tab out of it keeps focus.
        onCommitted(name, (v) => {
          lastEdited = 'gradients';
          if (!renameGradient(gi, v)) { name.value = g.name; return; }
          noteSectionEdit();   // QA-B9, as `edit` does
          rebuild();
        });
        nf.append(name);
        const rm = hook(h('button', 'p3-btn p3-btn-page p3-btn-icon'), 'gradient-remove');
        rm.type = 'button';
        rm.setAttribute('aria-label', `Remove gradient ${g.name}`);
        rm.append(glyph('x'));
        rm.onclick = () => edit('gradients', () => removeGradient(gi));
        top.append(nf, rm);
        const set = h('div', 'p3-fieldgrid');
        const field = (label: string, id: string, ctl: HTMLElement): HTMLElement => {
          const f = h('div', 'p3-field');
          const l = h('label', 'p3-field-label', label);
          l.htmlFor = id;
          f.append(l, ctl);
          return f;
        };
        const kind = g.kind ?? 'linear';
        const ks = selectField(`p3-g-kind-${gi}`, `${g.name} kind`, 'gradient-kind', (v) => edit('gradients', () => editGradient(gi, (gg) => { gg.kind = v as 'linear' | 'radial'; })));
        ks.set([{ v: 'linear', l: 'Linear' }, { v: 'radial', l: 'Radial' }], kind);
        set.append(field('Kind', `p3-g-kind-${gi}`, ks.el));
        if (kind === 'linear') {
          const angle = g.angle ?? 135;
          const af = h('div', 'p3-field');
          const al = h('label', 'p3-field-label', `Angle · ${angle}°`);
          al.htmlFor = `p3-g-angle-${gi}`;
          const range = hook(h('input', 'p3-range'), 'gradient-angle');
          range.type = 'range';
          range.id = `p3-g-angle-${gi}`;
          range.min = '0'; range.max = '360'; range.step = '5'; range.value = String(angle);
          range.setAttribute('aria-valuetext', `${angle} degrees`);
          // The label follows the drag; the brand is written once, when the drag ends.
          range.addEventListener('input', () => {
            al.textContent = `Angle · ${range.value}°`;
            range.setAttribute('aria-valuetext', `${range.value} degrees`);
          });
          range.addEventListener('change', () => edit('gradients', () => editGradient(gi, (gg) => { gg.angle = Number(range.value); })));
          af.append(al, range);
          set.append(af);
        } else {
          const shs = selectField(`p3-g-shape-${gi}`, `${g.name} shape`, 'gradient-shape', (v) => edit('gradients', () => editGradient(gi, (gg) => { gg.shape = v as 'circle' | 'ellipse'; })));
          shs.set([{ v: 'ellipse', l: 'Ellipse' }, { v: 'circle', l: 'Circle' }], g.shape ?? 'ellipse');
          set.append(field('Shape', `p3-g-shape-${gi}`, shs.el));
          const center = g.center ?? [0.5, 0.5];
          ([['Center X %', 0], ['Center Y %', 1]] as const).forEach(([label, idx]) => {
            const id = `p3-g-c${idx}-${gi}`;
            const cf = h('div', 'p3-colorfield');
            const num = hook(h('input', 'p3-hex-input p3-num-input'), `gradient-center-${idx ? 'y' : 'x'}`);
            num.type = 'number'; num.id = id; num.min = '0'; num.max = '100'; num.step = '5';
            num.value = String(Math.round(center[idx] * 100));
            // An empty field puts its value back rather than writing 0% (#2487 A6).
            onCommitted(num, (v) => {
              if (!v.trim()) { num.value = String(Math.round(center[idx] * 100)); return; }
              edit('gradients', () => setCenter(gi, idx, Number(v)));
            });
            cf.append(num);
            set.append(field(label, id, cf));
          });
        }
        const is = selectField(`p3-g-interp-${gi}`, `${g.name} interpolation`, 'gradient-interpolation', (v) => edit('gradients', () => editGradient(gi, (gg) => { gg.interpolation = v as 'oklch' | 'srgb'; })));
        is.set([{ v: 'oklch', l: 'Even (OKLCH)' }, { v: 'srgb', l: 'Standard (sRGB)' }], g.interpolation ?? 'oklch');
        set.append(field('Blend', `p3-g-interp-${gi}`, is.el));
        const stops = h('div', 'p3-list');
        stops.append(h('span', 'p3-field-label', 'Stops'));
        g.stops.forEach((st, si) => {
          const sr = hook(h('div', 'p3-gstop'), 'gradient-stop');
          const ssw = h('i', 'p3-fill-sw');
          ssw.dataset.content = '';
          ssw.style.background = gradStopHex(st.palette, st.step);
          const pal = selectField(`p3-gs-p-${gi}-${si}`, `Stop ${si + 1} palette`, 'gradient-stop-palette', (v) => edit('gradients', () => setStopPalette(gi, si, v)));
          pal.set(palNames.map((p) => ({ v: p, l: p })), st.palette);
          const stp = selectField(`p3-gs-s-${gi}-${si}`, `Stop ${si + 1} step`, 'gradient-stop-step', (v) => edit('gradients', () => setStopStep(gi, si, Number(v))));
          stp.set((theme.palettes.find((p) => p.palette === st.palette)?.steps ?? []).map((s) => ({ v: String(s.num), l: s.key })), String(st.step));
          const pf = h('div', 'p3-colorfield p3-numfield');
          const pos = hook(h('input', 'p3-hex-input p3-num-input'), 'gradient-stop-position');
          pos.type = 'number'; pos.min = '0'; pos.max = '100'; pos.step = '5';
          pos.value = String(Math.round(st.position * 100));
          pos.setAttribute('aria-label', `Stop ${si + 1} position, percent`);
          // An empty field puts its value back rather than writing 0% (#2487 A6).
          onCommitted(pos, (v) => {
            if (!v.trim()) { pos.value = String(Math.round(st.position * 100)); return; }
            edit('gradients', () => setStopPosition(gi, si, Number(v)));
          });
          pf.append(pos);
          sr.append(ssw, pal.el, stp.el, pf);
          // A gradient needs two stops, so a stop is removable only while there are more than two (as before).
          if (g.stops.length > 2) {
            const srm = hook(h('button', 'p3-btn p3-btn-page p3-btn-icon'), 'gradient-stop-remove');
            srm.type = 'button';
            srm.setAttribute('aria-label', `Remove stop ${si + 1}`);
            srm.append(glyph('x'));
            srm.onclick = () => edit('gradients', () => removeStop(gi, si));
            sr.append(srm);
          }
          stops.append(sr);
        });
        const as = hook(h('button', 'p3-btn p3-addrow'), 'gradient-stop-add');
        as.type = 'button';
        as.append(glyph('plus'), h('span', 'p3-btn-label', 'Add stop'));
        as.onclick = () => edit('gradients', () => addStop(gi));
        stops.append(as);
        card.append(top, set, stops);
        list.append(card);
      });
      const add = hook(h('button', 'p3-btn p3-addrow'), 'gradient-add');
      add.type = 'button';
      add.append(glyph('plus'), h('span', 'p3-btn-label', 'Add gradient'));
      add.onclick = () => edit('gradients', () => addGradient());
      const addRow = hook(h('div', 'p3-gadd'), 'gradient-add-row');
      addRow.append(add);
      list.append(addRow);
      b.ctl.append(list);
    }
    return [{ el: b.el, said: `${b.said} stops`, key: 'gradients', block: b, changed: on, reset: () => turn(false), resetUnder: b.el.querySelector('.p3-lever-head') }];
  };

  const ROWS: Record<string, () => Item[]> = { surfaces, controlGround, scrim, glass, foreground, fills, text, border, icon, fields, gradients };

  // ── the page ──────────────────────────────────────────────────────────────────────────────────
  const section = (s: Section, i: number): { el: HTMLElement; items: Item[] } => {
    const el = hook(h('section', 'p3-lsec'), 'lever-section');
    el.id = `p3-lsec-fills-${i}`;
    el.tabIndex = -1;   // a jump link's target takes focus
    const head = h('div', 'p3-lsec-head');
    const title = h('h2', 'p3-lsec-title', s.title);
    title.id = `${el.id}-t`;
    // No name, so not a landmark: only Inspect and Activity carry landmark names (Q197, #2487).
    head.append(title);
    if (s.desc) head.append(h('p', 'p3-lsec-desc', s.desc));
    el.append(head);
    const out: Item[] = [];
    for (const r of s.rows) {
      const its = ROWS[r.ctl]?.() ?? [];
      // The first item is the section's own block (a lever, or the rows' box); rows are inside it.
      if (its[0]) el.append(its[0].el);
      // BG1 A, HP5: a lever named as its section (Background fills, Gradients) says its name once, in the title.
      if (its[0]?.block && its[0].block.label === s.title) promoteLever(el, its[0].block);
      out.push(...its);
    }
    return { el, items: out };
  };

  /** Jump links to each section (Q49), at the top of the levers, as Color › Interactive has to its columns. */
  const jumps = (): HTMLElement => {
    const nav = hook(h('nav', 'p3-jump'), 'fills-jump');
    nav.setAttribute('aria-label', 'Sections on this page');
    nav.append(jumpLabel());
    PAGE.sections.forEach((s, i) => {
      const a = hook(h('a', 'p3-jump-link', s.title), 'fills-jump-link');
      a.href = `#p3-lsec-fills-${i}`;
      a.onclick = (e) => {
        e.preventDefault();
        const to = root.querySelector<HTMLElement>(`#p3-lsec-fills-${i}`);
        if (to?.dataset.open === 'false') to.querySelector<HTMLElement>('[data-p3="section-fold"]')!.click();
        if (to) scrollToStart(to);   // QA-B17: eased, and at once under reduced motion
        to?.focus({ preventScroll: true });
      };
      nav.append(a);
    });
    return nav;
  };

  const render = (): void => {
    // What had focus, found again after the redraw (`keepFocus`, #2487 B5).
    const { had, key: focusKey, again } = keepFocus(root);
    const focusStep = had?.dataset.step ?? null;
    items = [];
    surfLeaves = [];
    pickers.clear();
    const parts: HTMLElement[] = [];
    PAGE.sections.forEach((s, i) => { const x = section(s, i); parts.push(x.el); items.push(...x.items); });
    const leaves = leavesNow();
    markLevers(leaves);
    for (const p of parts) drawCount(p.querySelector('.p3-lsec-title'), leaves.filter((l) => l.changed && p.contains(l.el)).length);
    parts.forEach((p, i) => { if (i >= FIRST_FOLD) foldSection(p, `fills-${i}`, leaves, mustOpen(p)); });
    parts.splice(FIRST_FOLD, 0, allHead(FOLD_COPY.all, leaves), filterBar(leaves, show, modeLabel(currentMode), (s) => { show = s; render(); }));
    parts.unshift(h('p', 'p3-intro', PAGE.intro), jumps());
    const next = hook(h('button', 'p3-btn p3-btn-page p3-next'), 'fills-continue');
    next.type = 'button';
    next.append(h('span', 'p3-btn-label', `Continue to ${NEXT.label}`), glyph('chevr'));
    next.onclick = () => setPage(NEXT.page);
    const nr = h('div', 'p3-nextrow');
    nr.append(next);
    parts.push(nr);
    const held = focusAnchor(root, had);
    root.replaceChildren(...parts);
    markRefused(items, lastEdited);   // the shared mark (#2487 B5)
    filter(held);
    if (focusGlassName) { focusGlassName = false; root.querySelector<HTMLElement>('#p3-glass-name')?.focus({ preventScroll: true }); }
    if (focusKey) {
      (again(focusStep ? (same) => same.find((n) => n.dataset.step === focusStep) : undefined)
        // Unpair and Pair are one button whose hook says its state, so pressing either lands on the other (#6064).
        ?? (/^icons-(un)?pair$/.test(focusKey) ? root.querySelector<HTMLElement>('[data-p3="icons-unpair"], [data-p3="icons-pair"]') : null))?.focus({ preventScroll: true });
      // A control that is disabled after the edit (Return to Auto, once there is nothing to return) cannot hold
      // focus; the open picker's current step takes it, so Escape still reaches the picker.
      if (!root.contains(document.activeElement) && openRole) pickers.get(openRole)?.();
    }
  };


  /** A section with something in it that can't be out of sight: a filter's match, an open picker, a refused edit. */
  const mustOpen = (sec: HTMLElement): boolean => show !== 'all' || !!sec.querySelector('[data-p3="step-picker"]') || (!!lastError && items.some((it) => it.key === lastEdited && sec.contains(it.el)));

  const leavesNow = (): Leaf[] => [...items.filter((it) => it.changed !== undefined), ...surfLeaves];

  /** Search (Q3): hide what does not match, report the count. While there is no search, the filter's own hiding (#5484). */
  const filter = (held: string | null = null): void => {
    const q = searchQuery.trim().toLowerCase();
    if (q) applyShow(root, [], 'all', '', null);   // a search looks through every row, filtered out or not
    const shown = items.filter((it) => it.said);
    for (const it of shown) it.el.hidden = !!q && !it.said.includes(q);
    for (const s of root.querySelectorAll<HTMLElement>('.p3-lsec')) {
      s.hidden = !!q && !s.querySelector(':is(.p3-lever, .p3-fillrow-wrap):not([hidden])');
    }
    for (const n of root.querySelectorAll<HTMLElement>('.p3-intro, .p3-nextrow, .p3-jump, .p3-filters, .p3-allhead, .p3-rows-sub, .p3-icon-pair')) n.hidden = !!q || (show !== 'all' && n.matches('.p3-nextrow, .p3-jump'));
    if (!q) applyShow(root, leavesNow(), show, '.p3-lsec, .p3-lever, .p3-fillrows, .p3-modegroup', held ? root.querySelector(held) : document.activeElement);
    searchFolds(root, q);
    setSearchHits(q ? shown.filter((it) => !it.el.hidden).length : null);
  };

  cleanups.push(subscribe('brand', render), subscribe('mode', () => { openRole = null; confirmPair = false; confirmGradients = false; render(); }), subscribe('search', () => filter()));
  // Leaving the page clears its count, so the next page's search starts from its own.
  cleanups.push(() => { if (searchQuery.trim()) setSearchHits(null); });
  render();
};
