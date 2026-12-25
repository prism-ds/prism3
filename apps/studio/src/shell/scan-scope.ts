/**
 * THE SCOPE CONTROL (#5563, owner decisions 2026-12-23, plugin only): Selection, This page or Whole file, a Scan button
 * that repeats the choice, and the page's frames, where picking one selects it on the canvas. Start's scan uses it, and
 * so does Remap. Its words and which choice stands are `state/scan-scope.ts`'s.
 *
 * NOTHING IS READ UNTIL SCAN IS PRESSED. The control asks the host for names and sizes only (`scan-scope-watch`), and the
 * host follows the selection while a control is on screen. The count of layers inside a frame is not known until a scan,
 * so the control does not claim one.
 *
 * IT REPAINTS ITSELF. The selection can move at any moment, so a move changes words in place and never redraws the page
 * around the control: a color or a design.md half typed on Start stays, and so does focus. The frame rows are drawn again
 * only when the frames themselves change.
 */
import { SCOPES, SCOPE_COPY, SCOPE_READS, scopeDetail, scopeOf, type ScanScope, type Scope, type ScopeRead } from '../state/scan-scope';
import { glyph, h, hook } from './dom';
import { stepKey } from './preview';
import { subscribe } from '../state/store';

export type ScopeLend = {
  /** Follow the canvas (`on`) or stop. */
  readonly watch: (on: boolean) => void;
  /** Select a frame on the canvas. */
  readonly select: (id: string) => void;
  /** #6212: whether Prism3 is writing to the file now, so the host would refuse a pick. */
  readonly held: () => boolean;
};
export type ScopeControl = {
  /** The three choices, the Scan button and the line beside it. */
  readonly choices: HTMLElement;
  /** The frames of the page in view. */
  readonly frames: HTMLElement;
  /** How many frames the page has, for a heading or a disclosure; repainted with the rest. */
  readonly count: HTMLElement;
  readonly destroy: () => void;
};

// What the host last said, shared by every control on screen; the host watches while there is at least one.
let now: ScanScope | null = null;
const paints = new Set<() => void>();
/** `main.ts` hands over each `scan-scope` the host sends. */
export const scopeHostMessage = (scope: ScanScope): void => { now = scope; for (const f of paints) f(); };

/** A running scan's Stop: one press is enough, and it says so. Scan hands it focus, so a key still held from Scan repeats
 *  here: only a new press stops. */
export const stopButton = (role: string, stop: () => void): HTMLButtonElement => {
  const b = hook(h('button', 'p3-btn', SCOPE_COPY.stop), role);
  b.type = 'button';
  b.addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });
  b.onclick = () => {
    if (b.getAttribute('aria-disabled') === 'true') return;
    b.setAttribute('aria-disabled', 'true');
    b.textContent = SCOPE_COPY.stopping;
    stop();
  };
  return b;
};

/** `scanRole` is the Scan button's hook; `scan` runs with what the choice reads. `told` hears each thing the host says. */
export const scopeControl = (lend: ScopeLend, scanRole: string, scan: (read: ScopeRead, scope: Scope, now: ScanScope | null) => void, told: (now: ScanScope | null) => void = () => {}): ScopeControl => {
  let picked: Scope | null = null;
  const choices = hook(h('div', 'p3-scope'), 'scan-scope');
  const group = h('div', 'p3-scope-list');
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', SCOPE_COPY.legend);
  const rows = SCOPES.map((s) => {
    const b = hook(h('button', 'p3-btn p3-scope-opt'), `scan-scope-${s}`);
    b.type = 'button';
    b.setAttribute('role', 'radio');
    const dot = h('span', 'p3-scope-dot');
    dot.setAttribute('aria-hidden', 'true');
    const detail = hook(h('span', 'p3-scope-detail'), 'scan-scope-detail');
    const text = h('span', 'p3-scope-text');
    text.append(h('span', 'p3-scope-name', SCOPE_COPY.name[s]), detail);
    b.append(dot, text);
    b.onclick = () => { if (b.getAttribute('aria-disabled') !== 'true') { picked = s; paint(); } };
    return { s, b, detail };
  });
  group.append(...rows.map((r) => r.b));
  group.addEventListener('keydown', (e) => {
    const to = stepKey(rows.map((r) => r.b).filter((b) => b.getAttribute('aria-disabled') !== 'true'), e.target as HTMLElement, e.key);
    if (!to) return;
    e.preventDefault();
    to.click();
    to.focus();
  });
  const go = hook(h('button', 'p3-btn p3-btn-primary'), scanRole);
  go.type = 'button';
  // Before the host has answered, Scan reads what it always did: the selection, or the page when nothing is selected.
  go.onclick = () => { const s = scopeOf(picked, now); scan(SCOPE_READS[s], s, now); };
  const foot = h('div', 'p3-review-actions');
  foot.append(go, h('span', 'p3-review-hint', SCOPE_COPY.unchanged));
  choices.append(group, foot);

  const frames = hook(h('div', 'p3-scope-frames'), 'scan-frames');
  frames.setAttribute('role', 'group');
  frames.setAttribute('aria-label', SCOPE_COPY.frames);
  const count = hook(h('span', 'p3-review-hint'), 'scan-frames-count');
  const heldLine = hook(h('p', 'p3-review-hint', SCOPE_COPY.framesHeld), 'scan-frames-held');
  heldLine.id = `p3-scan-frames-held-${scanRole}`;
  let drawn = '';
  const paintFrames = (at: ScanScope): void => {
    const key = JSON.stringify([at.frames, at.frameCount]);
    if (key !== drawn) {
      drawn = key;
      const had = frames.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.id : undefined;
      frames.replaceChildren(...at.frames.map((f) => {
        const b = hook(h('button', 'p3-btn p3-scope-frame'), 'scan-frame');
        b.type = 'button';
        b.dataset.id = f.id;
        b.append(glyph('frame'), h('span', 'p3-scope-fname', f.name), h('span', 'p3-review-hint', `${f.width} × ${f.height}`));
        b.onclick = () => { if (b.getAttribute('aria-disabled') === 'true') return; picked = null; paint(); lend.select(f.id); };
        return b;
      }));
      const more = at.frameCount - at.frames.length;
      if (more > 0) frames.append(hook(h('p', 'p3-review-hint', SCOPE_COPY.framesMore(more)), 'scan-frames-more'));
      if (had) [...frames.children].find((n): n is HTMLElement => (n as HTMLElement).dataset.id === had)?.focus({ preventScroll: true });
    }
    // #6212: held in place, focus kept, with why over them.
    const off = lend.held();
    if (off && at.frames.length) { if (!heldLine.isConnected) frames.prepend(heldLine); } else heldLine.remove();
    const on = new Set(at.selection.ids);
    for (const b of frames.querySelectorAll<HTMLElement>('[data-id]')) {
      if (off) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-describedby', heldLine.id); } else { b.removeAttribute('aria-disabled'); b.removeAttribute('aria-describedby'); }
      if (on.has(b.dataset.id!)) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
    count.textContent = at.frameCount.toLocaleString('en-US');
  };
  const paint = (): void => {
    const s = scopeOf(picked, now);
    for (const r of rows) {
      const off = r.s === 'selection' && !!now && !now.selection.count;
      const hadIt = r.b === document.activeElement;
      r.b.setAttribute('aria-checked', String(r.s === s));
      r.b.tabIndex = r.s === s ? 0 : -1;
      if (off) r.b.setAttribute('aria-disabled', 'true'); else r.b.removeAttribute('aria-disabled');
      r.detail.textContent = now ? scopeDetail(r.s, now) : '';
      // The selection went while its row held focus: focus moves to the choice that stands now.
      if (off && hadIt) rows.find((x) => x.s === s)?.b.focus({ preventScroll: true });
    }
    go.textContent = SCOPE_COPY.scan[s];
    if (now) paintFrames(now);
    told(now);
  };
  paint();
  paints.add(paint);
  if (paints.size === 1) lend.watch(true);
  const subs = (['host', 'host:run', 'host:update', 'host:components', 'host:filesetup', 'host:styleguide', 'host:sgpage'] as const).map((t) => subscribe(t, paint));
  return {
    choices, frames, count,
    destroy: () => { for (const f of subs) f(); if (paints.delete(paint) && !paints.size) { now = null; lend.watch(false); } },
  };
};
