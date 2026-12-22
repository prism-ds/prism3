/**
 * Color › Contrast's two contrast views (#5095 S1; the owner's decisions of 2026-12-07): **By ground** (the wireframe's
 * P1, inks on the grounds they are checked against) and **All pairs** (P2, every pair, failing first). The data and every
 * word are `state/contrast-pairs.ts`'s; this file draws them.
 *
 * ROWS LINK ONLY (owner decision 2). A tile or a row opens its detail; the detail's buttons go to the page that sets the
 * pair (`setPage`) and to the Tokens area, on the token's row (`openTokens`; #5095 S2 gave the tokens a page). Nothing here writes the
 * brand: no store setter but `setPage` and `setCurrentMode` (a mode chip shows a mode, as the preview's mode control
 * does), and `test-chrome.mjs` section 5095 holds that every control here leaves the saved brand as it was.
 *
 * LEGACY HOST. Drawn in Color › Contrast's preview card, pinned light like the sections beside it, in `styles.css`'s
 * `cv-` rules. The chips and the view switch are the chrome's own controls (`chipChoice`, `choice`), as Inspect's token
 * list uses them in the same kind of host.
 *
 * ACCESSIBILITY. Every tile and row is a button (Tab, Enter, Space), and a disclosure: `aria-expanded`, and
 * `aria-controls` naming its detail while open. Each state is a mark of its own shape (a check, a
 * cross, a dash) and a word in the button's name, so color is never the only signal. All pairs is a real table: a
 * caption, column headers, a row header per pair, and the detail in a row of its own, named by the row's button
 * (`aria-controls`, `aria-expanded`). Ratios and token paths are isolated left to right (`dir="ltr"`) so a right-to-left
 * page keeps "4.62 / 4.5" and `text.primary` readable; everything else follows the page's direction (logical CSS).
 */
import { contrastOnSurface, hexToRgb } from '@prism3/engine';
import { el, fmtRatio, hook, scrollBox, specimen } from './sections/kit';
import { glyph } from '../shell/dom';
import { chipChoice } from '../ui/lever-kit';
import {
  CONTRAST_VIEW_COPY as C, NEAR_FLOOR_MARGIN, alsoOf, bandsOf, byMargin, contractRows, contractState, homeOfRole, tallyOf,
  type Cell, type ContractRow, type GroundHex, type HomePage, type PairMode, type RolePair, type Verdict3,
} from '../state/contrast-pairs';
import type { Verdict } from '../state/verdict';

export type ContrastNav = {
  /** Go to the page that sets a pair. */
  readonly goPage: (p: HomePage) => void;
  /** Open the Tokens area on a token's row (#5095 S2). */
  readonly openTokens: (token: string) => void;
  /** Show a mode (the preview's mode control's setter). */
  readonly showMode: (mode: string) => void;
  /** A page's name, as its tab shows it. */
  readonly pageName: (p: HomePage) => string;
};
export type ViewData = {
  readonly all: readonly PairMode[];
  readonly modes: readonly string[];
  readonly cur: string;
  readonly pairs: readonly RolePair[];
  readonly hexOf: GroundHex;
  readonly verdict: Verdict;
  readonly contracts: Parameters<typeof contractRows>[0];
  readonly modeLabel: (m: string) => string;
  /** The contrast floor in each standard mode, `[mode label, step]`. */
  readonly floors: readonly (readonly [string, string])[];
};

// ── session state (a view's own choices, kept while the session lasts, as the token list keeps its) ─────────────
type Filter = keyof typeof C.filters;
let filter: Filter = 'all';
let picked: string | null = null;
let tab: 'roles' | 'components' = 'roles';
let openRow: string | null = null;
/** #5095 S2: All pairs on its Roles tab with no row open (the verdict's way in). */
export const showRoles = (): void => { tab = 'roles'; openRow = null; };

const fmt = (n: number): string => fmtRatio(n, { bare: true });
const ltr = (n: HTMLElement): HTMLElement => { n.dir = 'ltr'; return n; };
const MARK = { below: 'x', near: 'dash', pass: 'check' } as const;
/** A state's mark: a glyph of its own shape, its word for assistive technology in the control's name. */
const mark = (s: Verdict3): HTMLElement => {
  const m = hook(el('span', `cv-mk cv-mk-${s}`), 'contrast-mark');
  m.append(glyph(MARK[s]));
  m.setAttribute('aria-hidden', 'true');
  m.dataset.state = s;
  return m;
};
const ratioText = (c: { ratio: number; min: number }): string => C.ratio(fmt(c.ratio), fmt(c.min));
/** An ink on a ground role in `m`, its lowest where the ground is see-through (#5792). */
const ratioOn = (m: PairMode) => (ink: string, ground: string): number | null => (/^#[0-9a-f]{6}$/i.test(ink) && m.roles[ground] ? contrastOnSurface(hexToRgb(ink), m.roles, ground) : null);
const rgba = (hx: string, a: number): string => { const n = parseInt(hx.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

/** The ink as drawn on its ground: "Aa" for text, a block for anything else; a wash draws over the ground with the ink it
 *  keeps legible on top. A specimen: the brand's colors, previewed. */
const swatch = (p: RolePair, c: Cell, m: PairMode): HTMLElement => {
  const s = specimen(el('span', `cv-sw cv-sw-${p.kind}`));
  s.setAttribute('aria-hidden', 'true');
  if (c.model === 'ink-on-composite') {
    s.style.background = rgba(c.inkHex, c.alpha ?? 1);
    s.style.color = m.roles[c.legibleFor ?? '']?.hex ?? '';
    s.textContent = 'Aa';
  } else if (p.kind === 'text') {
    s.style.color = c.inkHex;
    s.textContent = 'Aa';
  } else { const blk = el('span', 'cv-blk'); blk.style.background = c.inkHex; s.append(blk); }
  return s;
};

/** Modes a pair is in `state` in, by name. */
const modesIn = (p: RolePair, d: ViewData, s: Verdict3): string[] => d.modes.filter((m) => p.byMode[m]?.state === s).map(d.modeLabel);

/** The detail: per mode, why, and where to go. Shared by a P1 tile and a P2 Roles row. */
const roleDetail = (p: RolePair, d: ViewData, nav: ContrastNav, id: string): HTMLElement => {
  const box = hook(el('div', 'cv-detail'), 'contrast-detail');
  box.id = id;
  const cur = p.byMode[d.cur] ?? d.modes.map((m) => p.byMode[m]).find(Boolean)!;
  const title = el('h4', 'cv-detail-t');
  title.append(ltr(el('span', 'mono', C.detailTitle(p.role, cur.against))));
  box.append(title);
  // Per mode.
  box.append(el('p', 'cv-detail-h', C.perMode));
  const list = hook(el('ul', 'cv-permode'), 'contrast-permode');
  // A role whose ground moves by mode names each mode's ground beside it (#5120 review N1): the ratio is measured there.
  const grounds = groundsOf(p, d);
  for (const m of d.modes) {
    const c = p.byMode[m];
    const li = el('li', 'cv-permode-row');
    li.dataset.mode = m;
    const ml = el('span', 'cv-permode-m', d.modeLabel(m));
    if (c && grounds.length > 1) { const g = ltr(el('span', 'mono cv-tok', c.against)); g.dataset.ground = c.against; ml.append(' ', g); }
    li.append(ml);
    if (c) { li.dataset.state = c.state; li.append(ltr(el('span', 'cv-ratio mono', ratioText(c))), mark(c.state), el('span', 'cv-word', C.state[c.state])); }
    else li.append(el('span', 'cv-word', C.noFloor));
    list.append(li);
  }
  box.append(list);
  // Why.
  box.append(el('p', 'cv-detail-h', C.why));
  const why = hook(el('ul', 'cv-why'), 'contrast-why');
  const say = (t: string): void => { why.append(el('li', undefined, t)); };
  const below = modesIn(p, d, 'below');
  if (below.length) {
    const worst = d.modes.map((m) => p.byMode[m]).filter((c): c is Cell => c?.state === 'below').sort((a, b) => (a.ratio - a.min) - (b.ratio - b.min))[0];
    say(C.whyBelow(below.join(', '), fmt(worst.ratio), fmt(worst.min)));
  }
  const near = modesIn(p, d, 'near');
  if (near.length) say(C.whyNear(near.join(', '), fmt(NEAR_FLOOR_MARGIN)));
  if (!below.length && !near.length) say(C.whyPass);
  for (const pm of d.all) {
    if (!d.modes.includes(pm.mode)) continue;
    const name = d.modeLabel(pm.mode);
    for (const w of pm.warnings ?? []) {
      if (w.role !== p.role) continue;
      if (w.unresolved) say(C.whyUnresolved(name, w.unresolved));
      else if (!w.against) say(C.whyWarning(name));
    }
    for (const a of alsoOf(p.role, pm, ratioOn(pm))) say(C.whyAlso(name, a.against, a.ratio === null ? '—' : fmt(a.ratio), fmt(a.min)));
  }
  if (cur.model === 'ink-on-composite') say(C.whyWash(cur.against, cur.legibleFor ?? ''));
  box.append(why);
  box.append(links(p.role, grounds, d, nav));
  return box;
};

/** The grounds a role is measured against, in `modes`' order, each once: the shown mode's first. */
const groundsOf = (p: RolePair, d: ViewData): string[] =>
  [...new Set([p.byMode[d.cur]?.against, ...d.modes.map((m) => p.byMode[m]?.against)].filter((g): g is string => !!g))];

/** The detail's links: the pages that set the pair, then its tokens (the ink, then each ground). Links only, never an
 *  edit (decision 2). */
const links = (ink: string, grounds: readonly string[], d: ViewData, nav: ContrastNav): HTMLElement => {
  const row = hook(el('div', 'cv-links'), 'contrast-links');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', C.links);
  const isRole = (k: string): boolean => d.all.some((m) => !!m.roles[k]);
  const pages = [...new Set([homeOfRole(ink, true), ...grounds.map((g) => homeOfRole(g, isRole(g)))])];
  for (const pg of pages) {
    const b = hook(el('button', 'cv-link'), 'contrast-link-page') as HTMLButtonElement;
    b.type = 'button';
    b.dataset.page = pg;
    b.textContent = C.setOn(nav.pageName(pg));
    b.onclick = () => nav.goPage(pg);
    row.append(b);
  }
  for (const t of [ink, ...grounds]) {
    const b = hook(el('button', 'cv-link'), 'contrast-link-token') as HTMLButtonElement;
    b.type = 'button';
    b.dataset.token = t;
    b.append(ltr(el('span', 'mono', C.token(t))));
    b.onclick = () => nav.openTokens(t);
    row.append(b);
  }
  return row;
};

// ── P1, by ground ─────────────────────────────────────────────────────────────────────────────────────────────────────
const passes = (p: RolePair, mode: string): boolean => {
  const c = p.byMode[mode];
  if (!c) return false;
  switch (filter) {
    case 'below': return c.state === 'below';
    case 'near': return c.state === 'near';
    case 'text': return p.kind === 'text';
    case 'nontext': return p.kind === 'non-text';
    default: return true;
  }
};

export const paintGrounds = (host: HTMLElement, d: ViewData, nav: ContrastNav, repaint: () => void): void => {
  const root = hook(el('div', 'cv-view'), 'contrast-grounds');
  const head = el('div', 'cv-chips');
  const modes = chipChoice(C.modesLabel, 'contrast-mode-chip', d.verdict.per.map((m) => ({ v: m.mode, l: C.modeChip(d.modeLabel(m.mode), m.n, m.f) })), (v) => nav.showMode(v));
  modes.set(d.cur);
  const filters = chipChoice(C.filterLabel, 'contrast-filter', (Object.keys(C.filters) as Filter[]).map((k) => ({ v: k, l: C.filters[k] })), (v) => { filter = v; repaint(); });
  filters.set(filter);
  head.append(modes.el, filters.el);
  root.append(head);
  const mode = d.all.find((m) => m.mode === d.cur);
  if (!mode) { host.replaceChildren(root); return; }
  let any = false;
  for (const band of bandsOf(d.pairs, mode, d.hexOf)) {
    const shown = band.pairs.filter((p) => passes(p, d.cur));
    if (!shown.length) continue;
    any = true;
    // A group, not a section: a named section is a region landmark, and the page holds none but main (D5 Q197).
    const sec = hook(el('div', 'cv-band'), 'contrast-band');
    sec.setAttribute('role', 'group');
    sec.dataset.ground = band.ground;
    sec.dataset.kind = band.kind;
    const bh = el('div', 'cv-band-head');
    const t = el('h3', 'cv-band-t');
    t.id = `cv-band-${band.ground.replace(/\W/g, '-')}`;
    t.append(el('span', undefined, `${C.ground[band.kind]} `), ltr(el('span', 'mono cv-tok', band.ground)));
    bh.append(t, el('span', 'cv-band-n', C.bandCount(shown.length)));
    sec.setAttribute('aria-labelledby', t.id);
    const ground = el('div', 'cv-ground');
    if (band.hex) ground.style.background = band.hex;
    const grid = el('div', 'cv-tiles');
    for (const p of shown) {
      const c = p.byMode[d.cur]!;
      const b = hook(el('button', 'cv-tile'), 'contrast-tile') as HTMLButtonElement;
      b.type = 'button';
      b.dataset.role = p.role;
      b.dataset.state = c.state;
      b.dataset.kind = p.kind;
      // A disclosure, as All pairs' row heads are: it says it opened something, and which (#5120 review S1).
      b.setAttribute('aria-expanded', String(picked === p.role));
      if (picked === p.role) b.setAttribute('aria-controls', 'cv-detail-p1');
      b.setAttribute('aria-label', `${p.role}, ${fmt(c.ratio)} of ${fmt(c.min)}, ${C.state[c.state]}`);
      const meta = el('span', 'cv-meta');
      meta.append(ltr(el('span', 'cv-role mono', p.role)));
      const r = el('span', 'cv-pill');
      r.append(ltr(el('span', 'cv-ratio mono', ratioText(c))), mark(c.state));
      meta.append(r);
      b.append(swatch(p, c, mode), meta);
      b.onclick = () => { picked = picked === p.role ? null : p.role; repaint(); focusBack(host, 'contrast-tile', p.role); };
      grid.append(b);
    }
    ground.append(grid);
    sec.append(bh, ground);
    const sel = picked ? shown.find((p) => p.role === picked) : undefined;
    if (sel) {
      const det = roleDetail(sel, d, nav, 'cv-detail-p1');
      const x = hook(el('button', 'cv-link cv-close'), 'contrast-detail-close') as HTMLButtonElement;
      x.type = 'button';
      x.textContent = C.close;
      x.onclick = () => { const was = picked; picked = null; repaint(); focusBack(host, 'contrast-tile', was); };
      det.append(x);
      // Escape closes it from anywhere in its band, the tiles included, and focus goes back to the tile.
      sec.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); x.click(); } });
      sec.append(det);
    }
    root.append(sec);
  }
  if (!any) root.append(hook(el('p', 'cv-empty', C.noneShown), 'contrast-empty'));
  host.replaceChildren(root);
};

/** After a repaint, focus the control with `role`'s hook and `key`, so a keyboard stays where it was. */
const focusBack = (host: HTMLElement, hk: string, key: string | null): void => {
  if (!key) return;
  const n = [...host.querySelectorAll<HTMLElement>(`[data-p3="${hk}"]`)].find((x) => (x.dataset.role ?? x.dataset.key) === key);
  n?.focus({ preventScroll: true });
};

// ── P2, every pair ───────────────────────────────────────────────────────────────────────────────────────────────────
const tile = (key: string, label: string, value: string, small = false): HTMLElement => {
  const t = hook(el('div', 'cv-stat'), `contrast-tile-${key}`);
  const v = hook(el('span', small ? 'cv-stat-s mono' : 'cv-stat-n', value), 'contrast-tile-value');
  t.append(el('span', 'cv-stat-l', label), small ? ltr(v) : v);
  return t;
};

const cellTd = (s: Verdict3 | null, ratio: number | null, min: number): HTMLElement => {
  const td = el('td', 'cv-td-m');
  if (s === null || ratio === null) { td.textContent = ratio === null ? '—' : fmt(ratio); td.dataset.state = 'none'; return td; }
  td.dataset.state = s;
  td.append(ltr(el('span', 'cv-ratio mono', fmt(ratio))), mark(s), el('span', 'p3-sr', ` ${C.state[s]}, ${C.colFloor} ${fmt(min)}`));
  return td;
};

export const paintPairs = (host: HTMLElement, d: ViewData, nav: ContrastNav, repaint: () => void): void => {
  const root = hook(el('div', 'cv-view'), 'contrast-pairs');
  const t = tallyOf(d.pairs, d.modes);
  const stats = hook(el('div', 'cv-stats'), 'contrast-tiles');
  stats.append(tile('below', C.tiles.below, String(t.below)), tile('near', C.tiles.near, String(t.near)), tile('pass', C.tiles.pass, String(t.pass)),
    tile('floor', C.tiles.floor, d.floors.map(([m, f]) => `${m} ${f}`).join(' · ') || '—', true));
  root.append(stats, hook(el('p', 'cv-note', C.tilesNote(t.total, d.modes.length)), 'contrast-tiles-note'));
  // The two lists, as tabs.
  const tl = hook(el('div', 'cv-tabs'), 'contrast-pair-tabs');
  tl.setAttribute('role', 'tablist');
  tl.setAttribute('aria-label', C.tabsLabel);
  const tabs = (['roles', 'components'] as const).map((k) => {
    const b = hook(el('button', 'cv-tab'), `contrast-tab-${k}`) as HTMLButtonElement;
    b.type = 'button';
    b.id = `cv-tab-${k}`;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(tab === k));
    b.setAttribute('aria-controls', 'cv-tabpanel');
    b.tabIndex = tab === k ? 0 : -1;
    b.textContent = C.tabs[k];
    b.onclick = () => { if (tab !== k) { tab = k; openRow = null; repaint(); host.querySelector<HTMLElement>(`#cv-tab-${k}`)?.focus(); } };
    return b;
  });
  tl.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(e.target as HTMLButtonElement);
    if (i < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const rtl = getComputedStyle(tl).direction === 'rtl';
    const fwd = (e.key === 'ArrowRight') !== rtl;
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (fwd ? 1 : -1) + tabs.length) % tabs.length;
    tabs[j].click();
  });
  tl.append(...tabs);
  root.append(tl);
  const panel = hook(el('div', 'cv-panel'), 'contrast-pair-panel');
  panel.id = 'cv-tabpanel';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', `cv-tab-${tab}`);
  panel.append(tab === 'roles' ? rolesTable(d, nav, repaint, host) : componentsTable(d, nav, repaint, host));
  root.append(panel);
  host.replaceChildren(root);
};

const table = (caption: string, first: string, d: ViewData): { table: HTMLElement; body: HTMLElement } => {
  const tb = hook(el('table', 'cv-table'), 'contrast-table');
  tb.append(el('caption', 'cv-caption', caption));
  const thead = el('thead');
  const tr = el('tr');
  for (const [txt, cls] of [[first, 'cv-th-pair'], [C.colFloor, 'cv-th-f'], ...d.modes.map((m) => [d.modeLabel(m), 'cv-th-m'])]) {
    const th = el('th', cls, txt);
    th.setAttribute('scope', 'col');
    tr.append(th);
  }
  thead.append(tr);
  const body = el('tbody');
  tb.append(thead, body);
  return { table: tb, body };
};

/** A row's head: a button that opens its detail row. */
const rowButton = (key: string, label: HTMLElement[], open: boolean, detailId: string, onToggle: () => void): HTMLElement => {
  const th = el('th', 'cv-td-pair');
  th.setAttribute('scope', 'row');
  const b = hook(el('button', 'cv-rowbtn'), 'contrast-row') as HTMLButtonElement;
  b.type = 'button';
  b.dataset.key = key;
  b.setAttribute('aria-expanded', String(open));
  if (open) b.setAttribute('aria-controls', detailId);
  b.append(...label);
  b.onclick = onToggle;
  th.append(b);
  return th;
};

const rolesTable = (d: ViewData, nav: ContrastNav, repaint: () => void, host: HTMLElement): HTMLElement => {
  const scroll = scrollBox(C.tabs.roles);
  const { table: tb, body } = table(C.rolesCaption, C.colPair, d);
  const mode = d.all.find((m) => m.mode === d.cur);
  for (const p of byMargin(d.pairs, (x) => x.role)) {
    const tr = hook(el('tr', 'cv-tr'), 'contrast-role-row');
    tr.dataset.role = p.role;
    const c0 = p.byMode[d.cur] ?? d.modes.map((m) => p.byMode[m]).find(Boolean)!;
    const open = openRow === p.role;
    const sw = el('span', 'cv-rowsw');
    if (c0.groundHex) sw.style.background = c0.groundHex;
    if (mode) sw.append(swatch(p, c0, mode));
    const name = el('span', 'cv-rowname');
    name.append(ltr(el('span', 'mono', p.role)), ltr(el('span', 'cv-on mono', c0.against)));
    tr.append(rowButton(p.role, [sw, name], open, 'cv-detail-p2', () => { openRow = open ? null : p.role; repaint(); focusBack(host, 'contrast-row', p.role); }));
    const mins = [...new Set(d.modes.map((m) => p.byMode[m]?.min).filter((x): x is number => x !== undefined))];
    tr.append(ltr(el('td', 'cv-td-f mono', mins.map(fmt).join(' / '))));
    for (const m of d.modes) { const c = p.byMode[m]; tr.append(c ? cellTd(c.state, c.ratio, c.min) : cellTd(null, null, 0)); }
    body.append(tr);
    if (open) body.append(detailRow(roleDetail(p, d, nav, 'cv-detail-p2'), d));
  }
  scroll.append(tb);
  return scroll;
};

const detailRow = (detail: HTMLElement, d: ViewData): HTMLElement => {
  const tr = hook(el('tr', 'cv-tr-detail'), 'contrast-detail-row');
  const td = el('td');
  td.setAttribute('colspan', String(d.modes.length + 2));
  td.append(detail);
  tr.append(td);
  return tr;
};

const stripColor = (p: string): string => (p.startsWith('color.') ? p.slice('color.'.length) : p);

const componentsTable = (d: ViewData, nav: ContrastNav, repaint: () => void, host: HTMLElement): HTMLElement => {
  const scroll = scrollBox(C.tabs.components);
  const { table: tb, body } = table(C.componentsCaption, C.colComponent, d);
  for (const r of byMargin(contractRows(d.contracts, d.modes), (x) => `${x.component} ${x.variant} ${x.fg}`)) {
    const tr = hook(el('tr', 'cv-tr'), 'contrast-component-row');
    const key = `c${r.key}`;
    tr.dataset.key = key;
    const open = openRow === key;
    const name = el('span', 'cv-rowname');
    name.append(el('span', undefined, `${r.component} · ${r.variant}${r.label ? ` — ${r.label}` : ''}`), ltr(el('span', 'cv-on mono', `${stripColor(r.fg)} on ${stripColor(r.bg)}`)));
    tr.append(rowButton(key, [name], open, 'cv-detail-p2', () => { openRow = open ? null : key; repaint(); focusBack(host, 'contrast-row', key); }));
    tr.append(ltr(el('td', 'cv-td-f mono', r.min > 0 ? fmt(r.min) : C.noFloor)));
    for (const m of d.modes) { const x = r.byMode[m]; tr.append(x ? cellTd(contractState(r.min, x), x.ratio, r.min) : cellTd(null, null, 0)); }
    body.append(tr);
    if (open) body.append(detailRow(componentDetail(r, d, nav), d));
  }
  scroll.append(tb);
  return scroll;
};

const componentDetail = (r: ContractRow, d: ViewData, nav: ContrastNav): HTMLElement => {
  const box = hook(el('div', 'cv-detail'), 'contrast-detail');
  box.id = 'cv-detail-p2';
  const fg = stripColor(r.fg), bg = stripColor(r.bg);
  const title = el('h4', 'cv-detail-t');
  title.append(ltr(el('span', 'mono', C.detailTitle(fg, bg))));
  box.append(title, el('p', 'cv-detail-h', C.why));
  const why = hook(el('ul', 'cv-why'), 'contrast-why');
  why.append(el('li', undefined, C.whyComponent(fg, bg)));
  const states = d.modes.map((m) => [m, r.byMode[m] ? contractState(r.min, r.byMode[m]!) : null] as const);
  const below = states.filter(([, s]) => s === 'below').map(([m]) => d.modeLabel(m));
  const near = states.filter(([, s]) => s === 'near').map(([m]) => d.modeLabel(m));
  if (below.length) {
    const worst = d.modes.map((m) => r.byMode[m]).filter((x): x is { ratio: number; pass: boolean } => !!x && !x.pass).sort((a, b) => a.ratio - b.ratio)[0];
    why.append(el('li', undefined, C.whyBelow(below.join(', '), fmt(worst.ratio), fmt(r.min))));
  }
  if (near.length) why.append(el('li', undefined, C.whyNear(near.join(', '), fmt(NEAR_FLOOR_MARGIN))));
  if (r.min > 0 && !below.length && !near.length) why.append(el('li', undefined, C.whyPass));
  box.append(why, links(fg, [bg], d, nav));
  return box;
};
