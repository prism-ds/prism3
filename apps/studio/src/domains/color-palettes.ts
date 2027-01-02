/**
 * Color › Palettes, the levers panel (UI redesign S2; concept v6's Palettes page, V7, R2, R3).
 *
 * WHAT IT DRAWS, in v6's order, from the page's sections in `shell/pages.ts`: the page intro; Primary;
 * Brand colors, with a row per color and the dashed add; Neutrals (one source of three: Follow primary, Custom
 * tint or Pinned, then the pinned color while pinned, then chroma); and the four status colors as tiles (#5484), the
 * one pressed with its choices under them. Last, the way on to the next sub-page. Each manifest key homed here draws its `lever-*` block at most once, and `neutral.anchor`
 * draws its block only while pinned: unpinned, its control is the Pinned choice in the source.
 *
 * HOW IT REPAINTS: by store subscription only (plan §5). A control writes the brand through
 * `state/palette-input.ts` and calls `rebuild()`; the `brand` topic tells this panel, the preview and the
 * chrome. The panel redraws itself whole only when its SHAPE changes (a color added, removed or renamed, a
 * source switched, Show advanced opened); otherwise each control updates in place and a focused field is
 * left alone, so a drag or a caret survives every edit. It never names a legacy repaint tier and never
 * imports `main.ts` (`test-shell-imports.ts`).
 *
 * THE ENGINE'S TWO WARNINGS (#2909 Q2909.7 A, the Decisions log cut): an anchor outside the sRGB gamut, under Primary, the
 * brand color it names or the pinned neutral; and the danger hue the engine chose, under Danger (`state/engine-warnings.ts`).
 *
 * SEARCH (Q3) filters this panel in place: a lever block that does not match its label, description or
 * key is hidden, and so is a section with none that do. Advanced levers are searched too.
 */
import { ACHROMATIC_C } from '@prism3/engine';
import { brandState, lastError, rebuild, searchQuery, setPage, setSearchHits, subscribe, theme } from '../state/store';
import {
  NO_HUE, PIN_CAP, STATUS_ROLES, addBrandColor, addPin, pinRefusal, pinStepFor, pinsOf, removePin, setPin, takesPins, anchorStepFor, autoStatus, hexOf, hueName, removeBrandColor, renameBrandColor, setBrandColor,
  neutralChroma, neutralHue, neutralHueReadout, setNeutralAnchor, setNeutralChroma, setNeutralFollow, setNeutralHue, setNeutralPinned, setPrimary, setStatusColor,
  removalEffects, setStatusSource, statusSeedHex, statusSource, type StatusRole, type StatusSource,
} from '../state/palette-input';
import { DOMAINS, type PageData, type Section } from '../shell/pages';
import { dangerSubstitution, gamutWarning } from '../state/engine-warnings';
import { resolvedModes } from '../state/verdict';
import { armEnter, enterMark, glyph, h, hook } from '../shell/dom';
import { noteEdit } from '../preview/follow-edit';
import { copyButton, liveRegion } from '../preview/sections/copy';
import { choice, colorField, inlineConfirm, leverBlock, onCommitted, setText, leverOf, selectField, sliderReadout, slider, stateLine, subLine, type LeverBlock, keepFocus } from '../ui/lever-kit';

const PAGE = (DOMAINS.find((d) => d.id === 'color') as { subpages: readonly PageData[] }).subpages.find((p) => p.id === 'palettes')!;
const pad = (n: number): string => String(n).padStart(3, '0');
const oklchMeta = (o: { l: number; c: number; h: number }): string =>
  `OKLCH ${o.l.toFixed(3)} ${o.c.toFixed(3)} ${o.c < ACHROMATIC_C ? NO_HUE : `${Math.round(o.h * 10) / 10}°`}`;

/** The page the Continue button opens: the next Color sub-page, by the store's page key (S4a moved it). */
const NEXT = { label: 'Surfaces & fills', page: 'fills' } as const;
/** #2206: the pinned neutral's state line, which describes the hue and chroma readout sliders. */
const PINNED_STATE_ID = 'p3-neutral-pinned-state';

type Drawn = { block: LeverBlock; keys: readonly string[]; sync: () => void };

/** The engine's lines under a lever (`setState`), or null for none: one state line each, hooked so a check finds them. */
const lines = (texts: readonly string[], kind: 'hint' | 'warn', role: string): HTMLElement | null => {
  if (!texts.length) return null;
  const box = h('div');
  for (const t of texts) box.append(hook(stateLine(t, kind), role));
  return box;
};
/** The gamut warnings under a lever, the anchors that have none left out. */
const warnLines = (texts: readonly (string | null)[]): HTMLElement | null => lines(texts.filter((t): t is string => !!t), 'warn', 'gamut-note');

/** The open status color's choices, under the tiles. */
const STATUS_BODY = 'p3-status-choices';

/** The Grays choices' lines and the ramp's words (#5484, DRAFT: the drawing's words). */
const GRAYS_LINES = {
  follow: 'Grays lean slightly toward your brand color.',
  custom: 'You choose the color grays lean toward, and how strongly.',
  pinned: 'One gray you enter is kept exactly. The rest are built around it.',
} as const;
const GRAYS_COPY_HINT = 'Press a step to copy its hex.';
const GRAYS_PINNED_KEY = '● The gray you entered.';
const GRAYS_RAMP = 'Gray ramp';
/** Steps to a row, as `.p3-gramp-steps` draws them. */
const GRAYS_ACROSS = 5;

/** Mount the Palettes levers into `host`. Returns nothing; everything it subscribes to is released through
 *  `cleanups`, which the frame runs when the page goes. */
export const mountPalettesLevers = (host: HTMLElement, cleanups: (() => void)[]): void => {
  const root = hook(h('div', 'p3-levers-body'), 'palettes-levers');
  host.replaceChildren(root);
  /** The status color whose choices are open under its tile, or null. */
  let openStatus: StatusRole | null = null;
  /** The key the last edit wrote, so an engine refusal marks the lever that caused it. */
  let lastEdited: string | null = null;
  let drawn: Drawn[] = [];
  let shapeKey = '';
  /** The brand color whose removal is being confirmed, by name, or null. Part of the shape, so the confirm
   *  survives a repaint and closes with one. */
  let confirmRemove: string | null = null;
  const removeBtn = (name: string): HTMLElement | null =>
    [...root.querySelectorAll<HTMLElement>('[data-p3="brand-color-remove"]')].find((n) => n.getAttribute('aria-label') === `Remove ${name}`) ?? null;
  /** The remove confirm: what else the removal changes, then Remove and Cancel. Focus goes back to the
   *  color's remove button on Cancel, and to Add brand color once the color is gone. */
  const removeConfirm = (i: number, name: string): HTMLElement => {
    const effects = removalEffects(name);
    const ul = h('ul', 'p3-confirm-list');
    for (const e of effects.length ? effects : ['Nothing else uses it.']) ul.append(h('li', undefined, e));
    return inlineConfirm('brand-color-confirm', {
      title: `Remove ${name}?`,
      body: [ul],
      action: `Remove ${name}`,
      onConfirm: () => {
        confirmRemove = null;
        // Atomic (#3697 M1): a removal the engine refuses (a role or a glass still drawn from the color) leaves the
        // brand as it was, and the lever says it was refused.
        if (removeBrandColor(i) === null) { edit('brandColors', () => {}, name); return; }
        lastEdited = 'brandColors';
        refusedHere = 'brandColors';
        render();
      },
      onCancel: () => { confirmRemove = null; render(); },
      back: () => removeBtn(name) ?? root.querySelector<HTMLElement>('[data-p3="brand-color-add"]'),
    });
  };

  /** The palette an edit to `key` changes, for the Q4 trial (`preview/follow-edit.ts`). */
  const paletteOf = (key: string, name?: string): string | null =>
    key === 'primary' || key === 'primaryPins' ? 'primary' : key.startsWith('neutral.') ? 'neutral' : key.startsWith('status.') ? key.slice('status.'.length)
      : key === 'brandColors' ? name ?? null : null;
  /** A lever whose last edit the engine refused before it reached the brand (a removal while a role still draws from
   *  the color, #3697 M1): the brand is untouched, and the lever says it was refused. */
  let refusedHere: string | null = null;
  /** #6145: the brand color whose new name was refused, and why, until the brand next changes. */
  let nameRefused: { readonly at: number; readonly why: string } | null = null;
  const edit = (key: string, write: () => void, name?: string): void => {
    lastEdited = key;
    refusedHere = null;
    write();
    noteEdit(paletteOf(key, name));   // Q4 trial: the edit, and only an edit, reveals its palette
    rebuild();
  };

  const shape = (): string => JSON.stringify([
    openStatus, confirmRemove, (brandState.brandColors ?? []).map((b) => b.name), !!brandState.neutral.auto, !!brandState.neutral.anchor,
    STATUS_ROLES.map(statusSource), (brandState.brandColors ?? []).length,
    pinsOf('primary').length, pinsOf('neutral').length, (brandState.brandColors ?? []).map((b) => pinsOf(b.name).length),
  ]);

  // ── "Add a color" (#5534) ─────────────────────────────────────────────────────────────────────
  /** A palette's extra pins: a row per pin (its color, the step it landed on, a remove button), the Add a color button
   *  below, and the engine's refusal in its own words when it refuses the list. `key` is the lever the edit marks.
   *  Every user-facing string here is DRAFT (#5534) until the owner sees it on screen: "Add a color" (the manifest's
   *  label) and "Step <n>". A row's "Added color <n>" and "Remove added color <n>" are approved by the owner, 2027-01-01. The refusal is the
   *  engine's text, unchanged. */
  const pinList = (palette: string, key: string, block?: LeverBlock): { el: HTMLElement; sync: () => void } => {
    const el = hook(h('div', 'p3-list'), 'pin-list');
    const refusal = hook(h('div'), 'pin-refusal');
    const rowsEl = h('div', 'p3-list');
    const label = leverOf('primaryPins')!.label;   // DRAFT (#5534): "Add a color"
    const add = hook(h('button', 'p3-btn p3-btn-ghost p3-addquiet'), 'pin-add');
    add.type = 'button';
    add.append(glyph('plus'), h('span', 'p3-btn-label', label));
    add.onclick = () => edit(key, () => { addPin(palette); }, palette);
    // Q5484.5 A: the button names the control, so a lever's own block drops its heading of the same words and keeps the ⓘ here.
    const head = block?.el.querySelector('.p3-lever-head'), info = head?.querySelector('button');
    head?.remove();
    const line = h('div', 'p3-addline');
    line.append(add, ...(info ? [info] : []));
    el.append(rowsEl, line, refusal);
    const syncs: (() => void)[] = [];
    pinsOf(palette).forEach((_, i) => {
      const row = hook(h('div', 'p3-list-row'), 'pin-row');
      const cf = colorField(`p3-pin-${palette}-${i}`, `Added color ${i + 1}`, 'pin', (v) => edit(key, () => setPin(palette, i, v), palette));
      const rm = hook(h('button', 'p3-btn p3-btn-page p3-btn-icon'), 'pin-remove');
      rm.type = 'button';
      rm.setAttribute('aria-label', `Remove added color ${i + 1}`);
      rm.append(glyph('x'));
      rm.onclick = () => edit(key, () => removePin(palette, i), palette);
      row.append(cf.el, rm);
      rowsEl.append(row);
      syncs.push(() => {
        const cur = pinsOf(palette)[i];
        if (!cur) return;
        const at = pinStepFor(palette, i);
        // Placed: the step it landed on. Refused: no step, and the refusal below says why.
        cf.set(hexOf(cur), at === null ? '' : `Step ${pad(at)}`);   // DRAFT (#5534)
      });
    });
    return { el, sync: () => {
      syncs.forEach((f) => f());
      add.disabled = pinsOf(palette).length >= PIN_CAP;
      const why = pinRefusal(palette, lastError);
      refusal.replaceChildren(...(why ? [hook(stateLine(why, 'warn'), 'pin-refusal-text')] : []));
    } };
  };

  // ── the rows, by their `ctl` in the page data ─────────────────────────────────────────────────
  const rows: Record<string, (keys: readonly string[]) => Drawn[]> = {
    primary: () => {
      const b = leverBlock('primary', { forId: 'p3-primary-color' });
      const cf = colorField('p3-primary-color', leverOf('primary')!.label, 'primary', (v) => edit('primary', () => setPrimary(v)));
      const sub = subLine('');
      b.ctl.append(cf.el, sub);
      // #5534: the primary's extra pins, in their own "Add a color" block under it.
      const pb = leverBlock('primaryPins');
      const pl = pinList('primary', 'primaryPins', pb);
      pb.ctl.append(pl.el);
      return [{ block: b, keys: ['primary'], sync: () => {
        cf.set(hexOf(brandState.primary), oklchMeta(brandState.primary));
        const steps = theme.palettes.find((p) => p.palette === 'primary')?.steps.length ?? 0;
        const a = anchorStepFor('primary');
        setText(sub, a !== null ? `Pinned at step ${pad(a)} of the primary ramp. The other ${steps - 1} steps are derived.` : '');
        b.setState(warnLines([gamutWarning(theme.notes, 'primary', hexOf(brandState.primary))]));
      } }, { block: pb, keys: ['primaryPins'], sync: pl.sync }];
    },

    brandColors: () => {
      const b = leverBlock('brandColors');
      const list = h('div', 'p3-list');
      const syncs: (() => void)[] = [];
      const bc = brandState.brandColors ?? [];
      bc.forEach((c, i) => {
        const row = hook(h('div', 'p3-list-row'), 'brand-color-row');
        const name = hook(h('input', 'p3-hex-input p3-name-input'), 'brand-color-name');
        const refusal = hook(h('div'), 'brand-color-refusal');
        refusal.id = `p3-brand-color-refusal-${i}`;
        refusal.setAttribute('role', 'alert');
        name.type = 'text';
        name.spellcheck = false;
        name.value = c.name;
        name.setAttribute('aria-label', 'Brand color name');
        // Committed through the kit (#2487 A2), so Tab out of it keeps focus.
        onCommitted(name, (v) => {
          // A refused name puts the old one back, writes nothing, and says why under the row (#6145).
          const why = renameBrandColor(i, v);
          if (why !== null) name.value = brandState.brandColors?.[i]?.name ?? c.name;
          if (why === '') return;
          lastEdited = 'brandColors';
          refusedHere = why === null ? null : 'brandColors';
          nameRefused = why === null ? null : { at: i, why };
          if (why === null) rebuild(); else sync();
        });
        // #6787: the swatch and a typed hex, as Primary has them.
        const cf = colorField(`p3-brand-color-${i}`, `${c.name} color`, 'brand-color', (hx) => edit('brandColors', () => setBrandColor(i, hx), brandState.brandColors?.[i]?.name), name);
        const rm = hook(h('button', 'p3-btn p3-btn-page p3-btn-icon'), 'brand-color-remove');
        rm.type = 'button';
        rm.setAttribute('aria-label', `Remove ${c.name}`);
        rm.append(glyph('x'));
        // Removing asks first, in place (owner, 2026-10-01), with S3's confirm (`inlineConfirm`). It names what
        // else the removal changes (`removalEffects`, the cascade `removeBrandColor` runs). Cancel writes
        // nothing; the action is the same removal and cascade as before.
        rm.onclick = () => { confirmRemove = c.name; render(); };
        row.append(cf.el, rm);
        list.append(row);
        if (confirmRemove === c.name) list.append(removeConfirm(i, c.name));
        // #5534: a brand color's extra pins, drawn under its row. An added brand's status color takes none (#4472).
        if (takesPins(c.ramp)) {
          const pl = pinList(c.name, 'brandColors');
          list.append(pl.el);
          syncs.push(pl.sync);
        }
        syncs.push(() => {
          const cur = brandState.brandColors?.[i];
          if (!cur) return;
          cf.set(hexOf(cur.oklch), '');
          const why = nameRefused?.at === i ? nameRefused.why : null;
          if (why === null) { refusal.remove(); name.removeAttribute('aria-describedby'); return; }
          if (refusal.isConnected && refusal.textContent === why) return;
          refusal.replaceChildren(stateLine(why, 'warn'));
          row.after(refusal);
          name.setAttribute('aria-describedby', refusal.id);
        });
      });
      if (!bc.length) list.append(subLine('No additional colors. The brand uses primary and the neutrals.'));
      const add = hook(h('button', 'p3-btn p3-addrow'), 'brand-color-add');
      add.type = 'button';
      add.append(glyph('plus'), h('span', 'p3-btn-label', 'Add brand color'));
      add.onclick = () => {
        edit('brandColors', () => addBrandColor());
        // The new row's name field takes focus, so the color can be named straight away.
        const rowsNow = root.querySelectorAll<HTMLInputElement>('[data-p3="brand-color-name"]');
        rowsNow[rowsNow.length - 1]?.focus();
      };
      list.append(add);
      b.ctl.append(list);
      return [{ block: b, keys: ['brandColors'], sync: () => {
        syncs.forEach((f) => f());
        b.setState(warnLines((brandState.brandColors ?? []).map((c) => gamutWarning(theme.notes, c.name, hexOf(c.oklch)))));
      } }];
    },

    neutral: () => {
      const hueL = leverOf('neutral.hue')!, chL = leverOf('neutral.chroma')!;
      const follow = !!brandState.neutral.auto;
      const pinned = !!brandState.neutral.anchor;
      // Unpinned, `neutral.anchor` draws no block of its own: its control is the Pinned choice here. So this block
      // answers a search for it, by the anchor lever's label and key (searchable text only; nothing visible changes).
      const ancL = leverOf('neutral.anchor');
      const a = leverBlock('neutral.hue', { group: true, alsoSays: pinned || !ancL ? undefined : `${ancL.label} ${ancL.key}` });
      // #2175 (owner, PN1 B): Pinned is the third source. The engine builds the ramp from exactly one of the three
      // (a pinned anchor wins over Follow primary and the custom hue), so exactly one is selected, and Pinned is
      // selected exactly when `neutral.anchor` is set. Choosing Pinned does what the old switch did on; choosing
      // Follow primary or Custom tint while pinned unpins and then sets that source, which is the old switch off
      // followed by that choice. The saved value keeps its shape: `auto` and `hue` are never touched by pinning.
      const src = choice('Neutral source', 'neutral-source',
        [{ v: 'follow', l: 'Follow primary' }, { v: 'custom', l: 'Custom tint' }, { v: 'pinned', l: 'Pinned' }] as const,
        (v) => {
          if (v === 'pinned') { edit('neutral.anchor', () => setNeutralPinned(true)); return; }
          edit('neutral.hue', () => { if (brandState.neutral.anchor) setNeutralPinned(false); setNeutralFollow(v === 'follow'); });
        });
      // #5484 (the owner's Grays A, 2026-12-24): three plain choices, each with one line saying what it does, and one full
      // ramp under them that changes with the pick and the sliders. Every word is DRAFT.
      src.el.classList.add('p3-choice-lines');
      for (const b of [...src.el.querySelectorAll<HTMLElement>('[role="radio"]')]) {
        const line = h('span', 'p3-choice-line', GRAYS_LINES[b.dataset.value as keyof typeof GRAYS_LINES]);
        line.id = `p3-neutral-source-${b.dataset.value}-line`;
        b.setAttribute('aria-describedby', line.id);
        b.after(line);
      }
      const ramp = hook(h('div', 'p3-gramp'), 'neutral-ramp');
      liveRegion();   // in the page before a step is pressed, so the first "Copied" is announced
      const drawRamp = (): void => {
        const steps = theme.palettes.find((x) => x.palette === 'neutral')?.steps ?? [];
        const own = brandState.neutral.anchor ? anchorStepFor('neutral') : null;
        const legend = h('p', 'p3-sub', GRAYS_COPY_HINT);
        if (own !== null) legend.prepend(h('span', 'p3-gramp-key', GRAYS_PINNED_KEY), ' ');
        const grid = h('ol', 'p3-gramp-steps');
        grid.setAttribute('aria-label', GRAYS_RAMP);
        for (const st of steps) {
          const b = copyButton(hook(h('button', 'p3-gramp-step'), 'neutral-ramp-step'), st.hex);
          b.setAttribute('aria-label', `${st.key}${st.num === own ? ', the gray you entered' : ''}: copy ${st.hex}`);
          if (st.num === own) b.dataset.pinned = 'true';
          const sw = h('i', 'p3-gramp-sw');
          sw.dataset.content = '';
          sw.style.background = st.hex;
          b.append(sw, h('b', 'p3-gramp-key', st.num === own ? `● ${st.key}` : st.key), h('span', 'p3-gramp-hex', st.hex.slice(1)));
          const li = h('li');
          li.append(b);
          grid.append(li);
        }
        // One Tab stop for the ramp: the pinned step, or the first. The arrows move between steps, five to a row.
        const all = [...grid.querySelectorAll<HTMLButtonElement>('button')];
        const home = all.find((b) => b.dataset.pinned) ?? all[0];
        for (const b of all) b.tabIndex = b === home ? 0 : -1;
        grid.addEventListener('keydown', (e) => {
          const i = all.indexOf(e.target as HTMLButtonElement);
          const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: GRAYS_ACROSS, ArrowUp: -GRAYS_ACROSS }[e.key];
          const to = by === undefined || i < 0 ? undefined : all[i + by];
          if (by !== undefined) e.preventDefault();
          if (!to) return;
          for (const b of all) b.tabIndex = b === to ? 0 : -1;
          to.focus();
        });
        ramp.replaceChildren(legend, grid);
      };
      const followLine = subLine('');
      const hue = slider('neutral.hue', 'neutral-hue-slider', hueL.label, (v) => edit('neutral.hue', () => setNeutralHue(v)));
      // As the legacy page: only a custom tint edits hue and chroma. A pinned neutral shows the anchor's
      // own hue and chroma, read-only (they are its readout); under Follow primary the hue follows primary
      // and chroma is read-only too. (Letting chroma move under Follow primary, which the engine reads, is
      // held for the owner, UI redesign S2 review.)
      a.ctl.append(src.el, ramp, follow && !pinned ? followLine : hue.el);
      hue.el.disabled = pinned;
      // The pinned color, directly under the source while Pinned is selected, in its own lever block.
      const p = pinned ? leverBlock('neutral.anchor', { label: 'Pinned neutral', forId: 'p3-neutral-anchor' }) : null;
      const cf = p ? colorField('p3-neutral-anchor', 'Pinned neutral', 'neutral-anchor', (v) => edit('neutral.anchor', () => setNeutralAnchor(v))) : null;
      if (p && cf) p.ctl.append(cf.el);
      const b = leverBlock('neutral.chroma', { forId: 'p3-neutral-chroma' });
      const ch = slider('neutral.chroma', 'neutral-chroma-slider', chL.label, (v) => edit('neutral.chroma', () => setNeutralChroma(v)));
      ch.el.disabled = pinned || follow;
      b.ctl.append(ch.el);
      // #2206: pinned, the two sliders are the pinned color's readout, drawn disabled. The state line under the hue says
      // so, and it describes both, so a screen reader hears why they are unavailable and what their values are.
      if (pinned) for (const s of [hue.el, ch.el]) s.setAttribute('aria-describedby', PINNED_STATE_ID);
      // #5534: the neutral's extra pins, in their own "Add a color" block (one neutral palette: owner decision 5).
      const npb = leverBlock('neutral.pins');
      const npl = pinList('neutral', 'neutral.pins', npb);
      npb.ctl.append(npl.el);
      return [
        { block: a, keys: ['neutral.hue'], sync: () => {
          const n = brandState.neutral;
          const f = !!n.auto;
          src.set(n.anchor ? 'pinned' : f ? 'follow' : 'custom');
          drawRamp();
          const eff = f ? brandState.primary.h : neutralHue();
          // A gray primary has no hue to follow (#2241, owner Q88 A): its stored hue 0 never reads as a hue.
          const followsNone = f && brandState.primary.c < ACHROMATIC_C;
          setText(followLine, `Hue follows primary: ${followsNone ? NO_HUE : `${Math.round(eff * 10) / 10}°`}.`);
          const h0 = n.anchor ? n.anchor.h : neutralHue();
          // A gray neutral reads None, on the readout and to a screen reader alike, whatever its source (#2241, Q102 A).
          const readout = neutralHueReadout((h) => sliderReadout(hueL, h));
          hue.set(h0);
          if (readout === NO_HUE) hue.el.setAttribute('aria-valuetext', NO_HUE);
          a.setReadout(readout);
          const line = n.anchor ? stateLine(`A pinned neutral sets the ramp: ${hexOf(n.anchor)}. Hue and chroma are its readout.`) : null;
          if (line) line.id = PINNED_STATE_ID;
          a.setState(line);
        } },
        ...(p && cf ? [{ block: p, keys: ['neutral.anchor'], sync: () => {
          const anc = brandState.neutral.anchor;
          if (anc) cf.set(hexOf(anc), oklchMeta(anc));
          p.setState(warnLines([anc ? gamutWarning(theme.notes, 'neutral', hexOf(anc)) : null]));
        } }] : []),
        { block: b, keys: ['neutral.chroma'], sync: () => {
          // Following a gray primary, the ramp is built at chroma 0 (owner Q87 A), so that is what the readout shows.
          const c0 = brandState.neutral.anchor ? brandState.neutral.anchor.c
            : brandState.neutral.auto && brandState.primary.c < ACHROMATIC_C ? 0 : neutralChroma();
          ch.set(c0); b.setReadout(sliderReadout(chL, c0));
        } },
        { block: npb, keys: ['neutral.pins'], sync: npl.sync },
      ];
    },

    status: (keys) => {
      const key = keys[0];
      const role = key.split('.')[1] as StatusRole;
      const b = leverBlock(key, { forId: `p3-status-${role}` });
      const sel = selectField(`p3-status-${role}`, leverOf(key)!.label, `status-${role}-source`, (v) => edit(key, () => setStatusSource(role, v as StatusSource)));
      b.ctl.append(sel.el);
      const custom = statusSource(role) === 'custom';
      const cf = custom ? colorField(`p3-status-${role}-color`, leverOf(key)!.label, `status-${role}`, (v) => edit(key, () => setStatusColor(role, v))) : null;
      if (cf) b.ctl.append(cf.el);
      return [{ block: b, keys: [key], sync: () => {
        const auto = autoStatus()[role];
        const st = brandState.status?.[role];
        const names = ['primary', ...(brandState.brandColors ?? []).map((x) => x.name)];
        sel.set([
          { v: 'auto', l: auto.reuse ? `Automatic · reuses ${auto.reuse} (${hueName(auto.h)}, ${Math.round(auto.h)}°)` : `Automatic · synthesized ${hueName(auto.h)}, ${Math.round(auto.h)}°` },
          { v: 'custom', l: st ? `Custom: ${hueName(st.h)}, ${Math.round(st.h)}°` : 'Custom color' },
          ...names.map((p) => ({ v: `use:${p}`, l: `Use ${p}` })),
        ], statusSource(role));
        if (cf) cf.set(statusSeedHex(role), st ? oklchMeta(st) : '');
        if (role === 'danger') b.setState(lines(dangerSubstitution(theme.notes), 'hint', 'danger-hue-note'));
      } }];
    },
  };

  // ── Status colors as tiles (#5484) ────────────────────────────────────────────────────────────
  /** One status color: its color now, its name, and where it comes from. A press opens its choices under the four, and
   *  a press on the open one closes them. Every word but the choices' own is DRAFT. */
  const statusTile = (d: Drawn): HTMLElement => {
    const role = d.keys[0]!.split('.')[1] as StatusRole;
    const b = hook(h('button', 'p3-stile'), `status-tile-${role}`);
    b.type = 'button';
    b.setAttribute('aria-controls', STATUS_BODY);
    b.setAttribute('aria-expanded', String(openStatus === role));
    const sw = h('i', 'p3-stile-sw');
    sw.dataset.content = '';
    const value = h('span', 'p3-stile-v');
    b.append(sw, h('b', 'p3-stile-n', role.charAt(0).toUpperCase() + role.slice(1)), value);
    b.onclick = () => { openStatus = openStatus === role ? null : role; if (openStatus) armEnter(STATUS_BODY); render(); };
    const inner = d.sync;
    d.sync = () => {
      inner();
      const src = statusSource(role);
      // The color the theme made for the role, not the one typed: the ramp is derived from a custom color and can differ.
      sw.style.background = resolvedModes(theme).find((m) => m.mode === 'light')?.roles[`foreground.${role}`]?.hex ?? statusSeedHex(role);
      value.textContent = src === 'auto' ? 'Automatic' : src === 'custom' ? statusSeedHex(role) : `Use ${src.slice('use:'.length)}`;
    };
    return b;
  };

  // ── the page ──────────────────────────────────────────────────────────────────────────────────
  const section = (s: Section, i: number): { el: HTMLElement; drawn: Drawn[] } => {
    const el = hook(h('section', 'p3-lsec'), 'lever-section');
    el.id = `p3-lsec-palettes-${i}`;
    const head = h('div', 'p3-lsec-head');
    const title = h('h2', 'p3-lsec-title', s.title);
    title.id = `${el.id}-t`;
    // No name, so not a landmark: only Inspect and Activity carry landmark names (Q197, #2487).
    head.append(title);
    if (s.desc) head.append(h('p', 'p3-lsec-desc', s.desc));
    el.append(head);
    const out: Drawn[] = [];
    // #5484: the four status colors are tiles; the one pressed has its choices under them.
    const tiles = s.rows.every((r) => r.ctl === 'status') ? hook(h('div', 'p3-stiles'), 'status-tiles') : null;
    // The choices are a fold's content (`.p3-advbody`), so they come in as one does, on the press that opens them.
    const under = tiles ? enterMark(h('div', 'p3-advbody'), STATUS_BODY) : el;
    if (under !== el) { under.id = STATUS_BODY; under.hidden = !openStatus; }
    if (tiles) el.append(tiles, under);
    for (const r of s.rows) {
      const ds = rows[r.ctl]?.(r.keys ?? []) ?? [];
      for (const d of ds) under.append(d.block.el);
      out.push(...ds);
      if (tiles) for (const d of ds) tiles.append(statusTile(d));
    }
    return { el, drawn: out };
  };

  const render = (): void => {
    // What had focus, found again after the redraw (`keepFocus`, #2487 B5).
    const { key: focusKey, again } = keepFocus(root);
    shapeKey = shape();
    drawn = [];
    const parts: HTMLElement[] = [h('p', 'p3-intro', PAGE.intro)];
    PAGE.sections.forEach((s, i) => { const x = section(s, i); parts.push(x.el); drawn.push(...x.drawn); });
    const next = hook(h('button', 'p3-btn p3-btn-page p3-next'), 'palettes-continue');
    next.type = 'button';
    next.append(h('span', 'p3-btn-label', `Continue to ${NEXT.label}`), glyph('chevr'));
    next.onclick = () => setPage(NEXT.page);
    parts.push(h('div', 'p3-nextrow'));
    parts[parts.length - 1].append(next);
    root.replaceChildren(...parts);
    sync();
    filter();
    if (focusKey) again()?.focus({ preventScroll: true });
  };

  const sync = (): void => {
    for (const d of drawn) {
      d.sync();
      d.block.setRefused((!!lastError && !!lastEdited && d.keys.includes(lastEdited)) || (!!refusedHere && d.keys.includes(refusedHere)));
    }
  };

  /** Search (Q3): hide what does not match, report the count. */
  const filter = (): void => {
    const q = searchQuery.trim().toLowerCase();
    for (const d of drawn) d.block.el.hidden = q ? !d.block.said.includes(q) : d.keys[0]!.startsWith('status.') && d.keys[0] !== `status.${openStatus}`;
    for (const n of root.querySelectorAll<HTMLElement>('.p3-stiles')) n.hidden = !!q;
    const under = root.querySelector<HTMLElement>(`#${STATUS_BODY}`);
    if (under) under.hidden = !q && !openStatus;
    for (const s of root.querySelectorAll<HTMLElement>('.p3-lsec')) s.hidden = !!q && !s.querySelector('.p3-lever:not([hidden])');
    for (const n of root.querySelectorAll<HTMLElement>('.p3-intro, .p3-nextrow')) n.hidden = !!q;
    setSearchHits(q ? drawn.filter((d) => !d.block.el.hidden).length : null);
  };

  cleanups.push(subscribe('brand', () => { if (nameRefused) { nameRefused = null; refusedHere = null; } if (shape() !== shapeKey) render(); else sync(); }));
  cleanups.push(subscribe('search', () => filter()));
  // Leaving the page clears its count, so the next page's search starts from its own.
  cleanups.push(() => { if (searchQuery.trim()) setSearchHits(null); });
  render();
};
