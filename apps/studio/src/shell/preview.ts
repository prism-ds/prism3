/**
 * The preview pane's header (UI redesign S1.3, `docs/superpowers/ui-redesign/implementation-plan.md` §3.5, §3.7 and
 * §3.8): the mode control and the verdict. Since #5095 S2 the header holds no Inspect.
 *
 * THE MODE CONTROL (Q1, model B). The preview owns the viewing mode: a radio group in the preview header,
 * one radio per mode the brand ships, derived modes hatched. It writes `setCurrentMode`, the same setter the
 * legacy mode strip uses, and repaints from the `mode` topic, so the two can never disagree: a mode chosen
 * here is the mode a legacy page renders in, and the other way round.
 *
 * NO INSPECT (#5095 S2, option A, the owner, 2026-12-07). Inspect, the menu and the panel that opened Contrast and
 * Tokens over a page's preview and closed back with "Back to <page>", is gone. Contrast has one home, Color › Contrast,
 * whose views (S1) took in Health's count and the contract table; the token list is the Tokens rail area. The verdict
 * opens Color › Contrast on its All pairs view. The build stamp and the privacy note that sat at the foot of the Inspect
 * menu moved to the foot of the Appearance menu (`aboutFoot`, an owner call on the S2 PR).
 *
 * Repaints come from store topics (plan §3.10): `brand` (every rebuild) and `mode`. Nothing here calls a
 * legacy repaint tier.
 */
import { brandState, currentMode, rp, setCurrentMode, subscribe, theme } from '../state/store';
import { isDerived, verdictLine, verdictOf, type Verdict } from '../state/verdict';
import { glyph, h, hook, tile } from './dom';
import { ENGINE_VERSION } from '@prism3/engine';
import { buildChip, buildTitle } from '../build-identity';
import { appearanceSegments, modeGroups, modeLabel, NO_HC_LINE, type AppearanceSegment } from '../state/mode-label';
import { shownName } from '../state/brand-input';

/** A mode's name as the mode control shows it (`state/mode-label.ts`, #1729). */
export { modeLabel };

/** The verdict for the resolved theme, over the modes it ships. */
export const verdict = (): Verdict => verdictOf(theme, rp.modes);

/** The token list (`renderPreviewTokens`), lent by `main.ts` to the Tokens area (#5095 S2; it was Inspect's second view).
 *  Its own controls call `repaint` to redraw it in place. `target`, a token's path as Color › Contrast's links name it
 *  (`foreground.warning`, `neutral.050`), opens the list on that token's row; null keeps the list's own choices. */
export type TokenList = (host: HTMLElement, repaint: () => void, target: string | null) => void;

/** Arrow keys, Home and End along a row of radios or tabs. Null for any other key. */
export const stepKey = (list: readonly HTMLElement[], from: HTMLElement, key: string): HTMLElement | null => {
  const i = list.indexOf(from);
  if (i < 0) return null;
  if (key === 'Home') return list[0];
  if (key === 'End') return list[list.length - 1];
  if (key === 'ArrowRight' || key === 'ArrowDown') return list[(i + 1) % list.length];
  if (key === 'ArrowLeft' || key === 'ArrowUp') return list[(i - 1 + list.length) % list.length];
  return null;
};

// ── the mode control ───────────────────────────────────────────────────────────────────────────────
/** A radio group of the brand's modes. Each radio carries a status dot (and the count below floor, when
 *  there is one), as in concept v6; a derived mode is hatched while it is not the one selected.
 *
 *  NO OPTION IS EVER CLIPPED (orchestrator review of #1939). The header is one row (Q2), so a brand with more
 *  modes than fit beside the title (a custom mode or two) does not wrap it. Instead the radios give way to a
 *  select of the same modes, as concept v6 does when its preview is slim (its `modesel`), and come back when
 *  they fit again. Which one shows is measured from the radios' own widths whenever the header resizes or the
 *  mode set changes; a scroll that hides an option is never left on screen. */
export type ModeControl = {
  readonly el: HTMLElement;
  /** PM1 B (owner, 2026-10-08; #2321): hold the control in Prism3's disabled skin, every radio and the select by
   *  their own `disabled` (#2284's pattern: out of the tab order, disabled to assistive technology), described by
   *  `why`, the id of the line that says why. `''` holds it with no line (Components, which hides the control, #3129
   *  R4). `null` releases it. */
  readonly hold: (why: string | null) => void;
};
export const modeControl = (cleanups: (() => void)[]): ModeControl => {
  const wrap = h('div', 'p3-modes-wrap');
  const group = hook(h('div', 'p3-seg p3-modes'), 'mode-control');
  const selWrap = h('div', 'p3-selwrap p3-modes-select');
  const select = hook(h('select', 'p3-select'), 'mode-select');
  select.setAttribute('aria-label', 'Preview mode');
  // A held control writes nothing, whatever reaches its handler (a scripted event reaches a disabled one; #2321).
  select.onchange = () => { if (!select.disabled && currentMode !== select.value) setCurrentMode(select.value as typeof currentMode); };
  selWrap.append(select, glyph('chev'));
  // #5291 (owner decision Q5291.1 B2): in a file with an added brand the control is a brand select over a segmented
  // appearance control (`data-fit="split"`); the radios and the select above are what a one-brand file keeps. DRAFT
  // (#5291): the two accessible names, "Brand" and "Appearance", which the mocks draw with no visible label.
  const brandWrap = h('div', 'p3-selwrap p3-modes-brand');
  const brandSel = hook(h('select', 'p3-select'), 'mode-brand');
  brandSel.setAttribute('aria-label', 'Brand');
  brandWrap.append(brandSel, glyph('chev'));
  /** The line a held segment is described by (Q5291.2, owner-approved wording). Read by assistive technology and shown
   *  as the segment's tooltip; the mocks draw no visible line. */
  const heldLine = h('span', 'p3-modes-held-line', NO_HC_LINE);
  heldLine.id = 'p3-modes-held-line';
  heldLine.hidden = true;
  let split = false;
  wrap.append(brandWrap, group, selWrap, heldLine);
  wrap.dataset.fit = 'radios';
  /** Radios when every one fits, the select otherwise. #2383: the select is never narrower than its longest option,
   *  so where the title, the select and Inspect do not fit one row, the select takes its own row under the title
   *  (`data-row="own"`). Measured on one row each time, from widths that do not depend on the row the select is on
   *  (the title, Inspect and the select are each their own width), so the answer is the same on either row.
   *
   *  #3013 (WCAG 2.4.3): the one that gives way is hidden with `display: none`, and a hidden control that held focus
   *  drops it to the body. So when focus was in the control as the fit began and the one now shown does not hold it,
   *  focus moves to the one now shown: the checked radio, or the select. */
  const fit = (): void => {
    delete wrap.dataset.fitPending;
    if (!wrap.isConnected) return;
    const had = wrap.contains(document.activeElement);
    place();
    if (!had) return;
    const shown = wrap.dataset.fit === 'select' ? selWrap : group;
    if (shown.contains(document.activeElement)) return;
    (wrap.dataset.fit === 'select' ? select : radios.find((b) => b.tabIndex === 0) ?? radios[0])?.focus();
  };
  /** The segments' width on one line, from their own widths: what the fit reads must not depend on the row the control
   *  is on or whether its segments have wrapped, or the fit and the wrap would answer each other forever. */
  const segmentsWidth = (): number => {
    const cs = getComputedStyle(group);
    const n = radios.length;
    return radios.reduce((a, b) => a + b.getBoundingClientRect().width, 0) + (parseFloat(cs.columnGap) || 0) * Math.max(0, n - 1)
      + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
  };
  const place = (): void => {
    if (split) {
      // The split has no select to fall back to; its segments wrap (chrome.css). It takes its own row where title and
      // control do not fit one.
      wrap.dataset.fit = 'split';
      delete wrap.dataset.row;
      const head = wrap.parentElement;
      if (!head) return;
      const cs = getComputedStyle(head);
      const room = head.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const items = [...head.children].filter((n) => n.getClientRects().length > 0);
      const need = items.reduce((a, n) => a + (n === wrap ? segmentsWidth() : n.getBoundingClientRect().width), 0)
        + (parseFloat(cs.columnGap) || 0) * Math.max(0, items.length - 1);
      if (need > room + 1) wrap.dataset.row = 'own';
      return;
    }
    if (wrap.dataset.fit !== 'radios') wrap.dataset.fit = 'radios';
    delete wrap.dataset.row;
    const over = group.scrollWidth > group.clientWidth + 1;
    if (!over) return;
    wrap.dataset.fit = 'select';
    const head = wrap.parentElement;
    if (!head) return;
    const cs = getComputedStyle(head);
    const room = head.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const items = [...head.children].filter((n) => n.getClientRects().length > 0);
    const need = items.reduce((a, n) => a + (n === wrap ? selWrap : n).getBoundingClientRect().width, 0)
      + (parseFloat(cs.columnGap) || 0) * Math.max(0, items.length - 1);
    if (need > room + 1) wrap.dataset.row = 'own';
  };
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', 'Preview mode');   // "Appearance" in the split (paint), DRAFT (#5291)
  let radios: HTMLButtonElement[] = [];
  let shape = '';
  let segs: readonly AppearanceSegment[] | null = null;
  let why: string | null = null;
  /** The hold, put on every radio and the select; re-run when the radios are redrawn for a new mode set. */
  const applyHold = (): void => {
    for (const n of [...radios, select, brandSel]) {
      // A segment the brand has no mode for stays held whatever releases the control, and says so.
      const brandHeld = n.dataset.held === 'true';
      const off = why !== null || brandHeld;
      if (n.disabled !== off) n.disabled = off;
      const line = why ?? (brandHeld ? heldLine.id : null);
      if (line) n.setAttribute('aria-describedby', line); else n.removeAttribute('aria-describedby');
    }
  };
  const paint = (): void => {
    const v = verdict();
    const modes = rp.modes as readonly string[];
    const groupsNow = modeGroups(modes, theme.customModes, shownName(brandState));
    split = groupsNow !== null;
    group.setAttribute('aria-label', split ? 'Appearance' : 'Preview mode');
    const here = groupsNow?.find((g) => g.modes.some((x) => x.mode === currentMode)) ?? groupsNow?.[0];
    segs = here ? appearanceSegments(here, theme.customModes) : null;
    const items: readonly AppearanceSegment[] = segs ?? modes.map((m) => ({ slot: m, label: modeLabel(m), mode: m }));
    const key = `${split ? `split ${here!.brand}|` : ''}${items.map((x) => `${x.slot}=${x.mode ?? ''}`).join(' ')}`;
    if (key !== shape) {
      shape = key;
      radios = items.map(({ slot, label, mode: m }) => {
        const b = hook(h('button', 'p3-seg-tab p3-mode'), 'mode-option');
        b.type = 'button';
        b.setAttribute('role', 'radio');
        if (m === null) {
          // Held (#5291): no mode to choose, so no `data-mode`, no verdict dot, out of the tab order (`disabled`).
          b.dataset.slot = slot;
          b.dataset.held = 'true';
          b.tabIndex = -1;
          b.title = NO_HC_LINE;
          b.setAttribute('aria-checked', 'false');
          b.replaceChildren(h('span', 'p3-mode-name', label));
          return b;
        }
        b.dataset.mode = m;
        if (isDerived(m)) b.dataset.derived = 'true';
        b.onclick = () => { if (!b.disabled && currentMode !== m) setCurrentMode(m as typeof currentMode); };
        return b;
      });
      group.replaceChildren(...radios);
      applyHold();
      queueMicrotask(fit);
    }
    for (const b of radios) {
      const m = b.dataset.mode;
      if (m === undefined) continue;
      const f = v.per.find((x) => x.mode === m)?.f ?? 0;
      const on = m === currentMode;
      // Redrawn only when what it says moved (S2: the control is on screen beside the levers now, so a
      // same-value redraw on every edit cost a layout of the header each time).
      const sig = `${f}|${on}`;
      if (b.dataset.sig === sig) continue;
      b.dataset.sig = sig;
      const dot = h('span', f ? 'p3-dot p3-dot-bad' : 'p3-dot p3-dot-ok');
      dot.setAttribute('aria-hidden', 'true');
      const parts: (Node | string)[] = [h('span', 'p3-mode-name', items.find((x) => x.mode === m)?.label ?? modeLabel(m)), dot];
      if (f) parts.push(h('span', 'p3-mode-count', String(f)));
      b.replaceChildren(...parts);
      b.setAttribute('aria-label', `${modeLabel(m)}${isDerived(m) ? ', derived' : ''}, ${f ? `${f} below floor` : 'all pairs at or above floor'}`);
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    // The select carries the same modes in the same words (concept v6's `modesel`). #5368 (owner, 2026-12-14): in a
    // file with more than one brand, each brand's modes sit under its name (`modeGroups`), and every mode keeps its
    // full label (#5418: the shortened labels were reverted); a one-brand file has no heading.
    const said = (m: string, label: string): string => {
      const f = v.per.find((x) => x.mode === m)?.f ?? 0;
      return `${label}${isDerived(m) ? ' (derived)' : ''} · ${f ? `${f} below floor` : 'all pass'}`;
    };
    const groups = groupsNow;
    type Opt = readonly [string, string];
    const opts: readonly (readonly [string | null, readonly Opt[]])[] = groups
      ? groups.map((g) => [g.brand, g.modes.map((x): Opt => [x.mode, said(x.mode, x.label)])])
      : [[null, modes.map((m): Opt => [m, said(m, modeLabel(m))])]];
    const sig = JSON.stringify(opts);
    if (select.dataset.sig !== sig) {
      select.dataset.sig = sig;
      const option = ([m, l]: Opt): HTMLOptionElement => { const o = h('option', undefined, l); o.value = m; return o; };
      select.replaceChildren(...opts.flatMap(([brand, list]) => {
        if (brand === null) return list.map(option);
        const g = hook(h('optgroup'), 'mode-group');
        g.label = brand;
        g.append(...list.map(option));
        return [g];
      }));
      // #2383: new words change the select's width, which the header's own size does not show.
      queueMicrotask(fit);
    }
    if (select.value !== currentMode) select.value = currentMode;
    // The brand select (#5291): each brand, the chosen one the current mode's.
    const brandSig = groupsNow ? groupsNow.map((g) => `${g.brand}:${g.modes.map((x) => x.mode).join(',')}`).join('|') : '';
    if (brandSel.dataset.sig !== brandSig) {
      brandSel.dataset.sig = brandSig;
      brandSel.replaceChildren(...(groupsNow ?? []).map((g) => { const o = h('option', undefined, g.brand); o.value = g.brand; o.dataset.modes = g.modes.map((x) => x.mode).join(' '); return o; }));
    }
    if (here && brandSel.value !== here.brand) brandSel.value = here.brand;
    // A new brand or mode set redraws the radios and the hold on them.
    applyHold();
  };
  // Choosing a brand keeps the appearance where the brand has it, else the nearest: HC light falls back to Light.
  brandSel.onchange = () => {
    if (brandSel.disabled) return;
    const target = modeGroups(rp.modes as readonly string[], theme.customModes, shownName(brandState))?.find((g) => g.brand === brandSel.value);
    if (!target) return;
    const to = appearanceSegments(target, theme.customModes);
    const slot = segs?.find((x) => x.mode === currentMode)?.slot ?? currentMode;
    const pick = to.find((x) => x.slot === slot && x.mode) ?? to.find((x) => x.slot === slot.replace(/^hc-/, '') && x.mode) ?? to.find((x) => x.mode);
    if (pick?.mode && pick.mode !== currentMode) setCurrentMode(pick.mode as typeof currentMode);
  };
  group.addEventListener('keydown', (e) => {
    const to = stepKey(radios.filter((b) => !b.disabled), e.target as HTMLElement, e.key);
    if (!to) return;
    e.preventDefault();
    to.focus();
    to.click();
  });
  cleanups.push(subscribe('mode', paint), subscribe('brand', paint));
  paint();
  // The header's width decides the fit; it is observed once the control is placed in it. Toggling between the
  // radios and the select never changes the header's width. Moving the select to its own row changes the header's
  // height, which calls `fit` once more, and that measures the same widths and gives the same answer, so this
  // cannot loop. The fit runs in the next frame, not in the observer's callback: a size changed inside the callback
  // is a "ResizeObserver loop" error (#2383). #3668: until that frame, `data-fit-pending` says the answer on screen is
  // about to be measured again, so a script choosing a mode waits for it to clear rather than act on the old answer.
  let frame = 0;
  const ro = new ResizeObserver(() => { cancelAnimationFrame(frame); wrap.dataset.fitPending = 'true'; frame = requestAnimationFrame(fit); });
  // #2383: the title and Inspect are watched too, since a new page's title changes what is left for the select without
  // resizing the header. Never the control itself, whose own size the fit changes.
  queueMicrotask(() => {
    const head = wrap.parentElement;
    if (head) for (const n of [head, ...head.children]) if (n !== wrap) ro.observe(n);
    fit();
  });
  cleanups.push(() => { ro.disconnect(); cancelAnimationFrame(frame); });
  return { el: wrap, hold: (w) => { why = w; applyHold(); } };
};

// ── the verdict on the top bar ─────────────────────────────────────────────────────────────────────
/** Contrast, a bar tile (the owner's top-bar decision, 2026-10-05): a check while every pair passes, a warning
 *  glyph and the count below floor otherwise, over the label "Contrast". The verdict's line is the tooltip; the
 *  name carries the line in every tier (`VERDICT_NAME`). #5095 S2: a click opens Color › Contrast on its All pairs view,
 *  failures first (it opened Inspect › Contrast). */
/** The verdict's name (#5095 S2). Approved by the owner, 2026-12-08 (O6); it read "Verdict: <line>. Open Inspect, Contrast". */
export const VERDICT_NAME = (line: string): string => `Verdict: ${line}. Open Contrast`;
export const verdictButton = (open: (opener: HTMLElement) => void, cleanups: (() => void)[]): HTMLButtonElement => {
  const { btn: b, mark, tip } = tile('verdict', 'Contrast', true);
  const paint = (): void => {
    const v = verdict();
    const line = verdictLine(v);
    if (b.dataset.line === line) return;   // unchanged: no redraw (S2, as the mode control)
    b.dataset.line = line;
    const g = glyph(v.fail ? 'warn' : 'check');
    g.classList.add(v.fail ? 'p3-tile-bad' : 'p3-tile-ok');
    if (v.fail) mark.replaceChildren(g, hook(h('span', 'p3-tile-count', String(v.fail)), 'verdict-count'));
    else mark.replaceChildren(g);
    tip.textContent = line;
    b.dataset.state = v.fail ? 'fail' : 'ok';
    b.setAttribute('aria-label', VERDICT_NAME(line));
  };
  b.onclick = () => open(b);
  cleanups.push(subscribe('brand', paint));
  paint();
  return b;
};

/** The privacy note at the foot of the Inspect menu (#3138). The network build's is the owner's approved wording
 *  (#3147: Q3147.7 A approved it, Q3147.17 A put it here); the same text goes on the publish page. */
export const PRIVACY_NETWORK = 'Prism3 loads Google Fonts families for previews: the family name and your IP address go to Google. When you turn on the agent link and pair a local agent, Prism3 connects to it on this computer only (localhost). Theming itself runs in the plugin; nothing else is sent.';
export const PRIVACY_OFFLINE = 'Offline: makes no network calls.';

// ── the build stamp and the privacy note ─────────────────────────────────────────────────────────────────
/** What this build is and what it sends where, read and never chosen, so a menu's arrow keys pass both by. They sat at
 *  the foot of the Inspect menu until #5095 S2 removed it; they now end the Appearance menu (`frame.ts`), on both hosts.
 *  THE PRIVACY NOTE (#3138, the owner's network model): a build with network loads a brand's fonts from Google Fonts;
 *  the offline plugin makes no calls. DRAFT (Q3138.8). THE BUILD STAMP (#474; owner decision C3 A, 2026-10-05), last:
 *  `engine <version>`, then the build chip (`build-identity.ts`, asserted in `test-build-identity.ts`), the full reading
 *  in its title. */
export const aboutFoot = (): HTMLElement[] => {
  const stamp = hook(h('p', 'p3-menu-stamp'), 'build-stamp');
  stamp.setAttribute('role', 'none');
  stamp.append(h('span', undefined, `engine ${ENGINE_VERSION}`), h('span', 'p3-menu-stamp-b', buildChip(PRISM3_BUILD)));
  stamp.title = buildTitle(PRISM3_BUILD);
  const privacy = hook(h('p', 'p3-menu-privacy', PRISM3_NETWORK ? PRIVACY_NETWORK : PRIVACY_OFFLINE), 'privacy-note');
  privacy.setAttribute('role', 'none');
  return [privacy, stamp];
};
