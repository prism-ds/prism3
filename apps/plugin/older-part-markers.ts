/**
 * THE NUMBERED MARKERS ON A COMPONENT'S PARTS (#2916, #3773): which members show the parts, where each number goes and the
 * drawing of it. The usage panel (`doc-panel.ts`) and the usage sheets (`usage-sheet.ts`) both draw with this, so a part has
 * one number in one look. Everything here is placed from the boxes the host lays out.
 */
import { LABEL_INK } from './src/furniture-templates';
import { REGULAR, SEMIBOLD, solid } from './src/file-components';
import type { PNode, PanelApi } from './src/doc-panel';

/** THE PART MARKER (#3773, owner decision B): a disc this many px across, drawn by the panel itself, never an instance of
 *  the brand's Badge, so it never reads as the component it marks. The width rule's left gutter is one disc wide. */
export const MARK_DISC = 20;
/** The dot that ends each leader on its part's edge (#3773), in px across. */
export const MARK_DOT = 4;
/** How far above its bottom edge the outermost container's leader lands (#3773): near its bottom corner. */
export const MARK_CORNER = 8;
/** THE MARKERS' INK (#3773): `_Label`'s, a literal color, not a token, so it never moves with the brand it annotates. The
 *  disc and every leader and dot are `MARK_INK`, the numeral `MARK_NUMERAL`. */
export const MARK_INK = LABEL_INK;
export const MARK_NUMERAL = '#FFFFFF';
/** THE ANATOMY MARKERS' GEOMETRY (#2916, #2927; HELD FOR THE OWNER): the shortest leader, and its gap from the
 *  specimen's edge; the space between two markers. */
export const MARK_GAP = 8;
export const MARK_SEP = 4;
/** The width of a leader. */
export const LEADER = 1;
/**
 * ONE NUMBERED ENTRY OF THE ANATOMY (#2916, #2927): its number, the part it marks, and that part's path below the
 * def's root, by part id (empty for the root itself: the specimen is the root). `container` marks a part that holds
 * another marked part, the root among them (Q551 A on Q5): its leader comes in from the left gutter to its left edge
 * (#3773; a bracket along that edge before). `parts`
 * counts the repeats merged into it (Q4): siblings with the same nest settings are one entry, marked on the first.
 */
export interface AnatomyMark { n: number; part: string; path: string[]; container: boolean; parts: number; run: string[] }

/** A box on the set's parent. */
export interface Box { x: number; y: number; width: number; height: number }

/** The descendant named `name`, depth first. */
export const find = (n: PNode | undefined, name: string): PNode | undefined => {
  for (const c of n?.children ?? []) { if (c.name === name) return c; const d = find(c, name); if (d) return d; }
  return undefined;
};
/** The node at `path` below `root`, one part at a time, each found depth first below the last: so a part inside a slot
 *  or a nested instance is reached, and a part's name inside a nested component of another part's is not taken for it
 *  (#2916). The root itself for an empty path. */
export const locate = (root: PNode, path: readonly string[]): PNode | undefined => {
  let at: PNode | undefined = root;
  for (const step of path) at = find(at, step);
  return at;
};
/** `n` and its ancestors up to `root`, `root` included. */
const chain = (n: PNode, root: PNode): PNode[] => {
  const out: PNode[] = [];
  for (let q: PNode | undefined = n; q; q = q === root ? undefined : q.parent as PNode | undefined) out.push(q);
  return out;
};
/** Whether `member` holds the part at `path`, shown or behind a boolean that shows it. */
export const showable = (member: PNode, path: readonly string[]): boolean => {
  const n = locate(member, path);
  return !!n && chain(n, member).every((q) => q.visible !== false || !!q.componentPropertyReferences?.visible);
};
/** Show the part at `path` in the specimen, turning on each boolean that hides it on the instance that owns the layer.
 *  True when the part is then shown. `refused` is told where Figma would not turn one on. */
export const reveal = (specimen: PNode, path: readonly string[], refused: () => void): boolean => {
  const n = locate(specimen, path);
  if (!n) return false;
  const up = chain(n, specimen);
  up.forEach((q, i) => {
    const key = q.visible === false ? q.componentPropertyReferences?.visible : undefined;
    const owner = key ? up.slice(i + 1).find((a) => a.type === 'INSTANCE') : undefined;
    if (key && owner && key in (owner.componentProperties ?? {})) { try { owner.setProperties?.({ [key]: true }); } catch { refused(); } }
  });
  return up.every((q) => q.visible !== false);
};

/**
 * THE MEMBERS THE ANATOMY SHOWS (#2916, Q551 A on Q3): the set's default first, with the marks whose parts it holds, then
 * for what is left the member that holds the most of it, and so on. The selection `markSpecimens` draws, read off the set
 * alone, so the panel's width is known before anything is drawn.
 */
export const anatomyMembers = (set: PNode, marks: readonly AnatomyMark[]): { member: PNode; marks: AnatomyMark[] }[] => {
  const all = set.children ?? [];
  const out: { member: PNode; marks: AnatomyMark[] }[] = [];
  let left = [...marks];
  for (let m: PNode | undefined = all[0]; m; ) {
    const at: PNode = m;
    const here = left.filter((x) => showable(at, x.path));
    if (!here.length && out.length) break;
    out.push({ member: at, marks: here });
    left = left.filter((x) => !here.includes(x));
    let best: PNode | undefined, most = 0;
    for (const c of all) {
      if (out.some((o) => o.member === c)) continue;
      const n = left.filter((x) => showable(c, x.path)).length;
      if (n > most) { best = c; most = n; }
    }
    m = best;
  }
  return out;
};
/** A node's box on the canvas as the host lays it out, or its offsets summed up its parents where the host gives none. */
export const boxOn = (n: PNode): Box => {
  const r = n.absoluteBoundingBox;
  if (r) return { x: r.x, y: r.y, width: r.width, height: r.height };
  let x = 0, y = 0;
  for (let q: PNode | undefined = n; q; q = q.parent as PNode | undefined) { x += q.x ?? 0; y += q.y ?? 0; }
  return { x, y, width: n.width ?? 0, height: n.height ?? 0 };
};
/**
 * THE LEFT GUTTER'S DISCS (#3773, owner decision B), pure on the containers' heights so the width rule and the draw
 * place them alike. Each container's leader lands on its left edge: an outermost one (no other container listed here
 * holds it) near its bottom corner (`MARK_CORNER`), an inner one at its middle. Each disc goes in the one left column, the
 * shortest part first, since it has the least room: one that would touch another there slides along its own left edge to
 * the nearest free place, so its leader still lands on the part (the root, tallest, gives way to a footer at its bottom).
 * Only a part too short for any free place, as nested containers sharing one edge are, takes a further column. A slide
 * never lands at a height in `blocked` (`leftBlocks`, #5047), where the leader would cross a part to its left: Banner's
 * content and text column share one box, and the second disc slid up beside the glyph. Returns,
 * in the order given, each landing's offset from its part's top and its column.
 */
export const leftColumns = (items: readonly { path: readonly string[]; top: number; height: number; blocked?: readonly (readonly [number, number])[] }[], disc = MARK_DISC): { dy: number; column: number }[] => {
  const holds = (o: readonly string[], l: readonly string[]): boolean => o.length < l.length && o.every((s, i) => l[i] === s);
  const out: { dy: number; column: number }[] = items.map(() => ({ dy: 0, column: 0 }));
  const cols: [number, number][][] = [];
  const touches = (c: number, y: number): boolean => (cols[c] ?? []).some(([a, b]) => y - disc / 2 < b + MARK_SEP && a < y + disc / 2 + MARK_SEP);
  for (const i of items.map((_, k) => k).sort((a, b) => items[a].height - items[b].height || items[b].path.length - items[a].path.length)) {
    const it = items[i];
    const outer = !items.some((o) => holds(o.path, it.path));
    const want = it.top + (outer ? it.height - Math.min(MARK_CORNER, it.height / 2) : it.height / 2);
    const free = (y: number): boolean => !touches(0, y) && !it.blocked?.some(([a, b]) => y + LEADER / 2 > a && y - LEADER / 2 < b);
    let y = want;
    for (let k = 1; touches(0, y) && k <= it.height; k++) {
      if (want - k >= it.top && free(want - k)) y = want - k;
      else if (want + k <= it.top + it.height && free(want + k)) y = want + k;
    }
    if (touches(0, y)) y = want;
    let c = 0;
    while (touches(c, y)) c++;
    (cols[c] ??= []).push([y - disc / 2, y + disc / 2]);
    out[i] = { dy: y - it.top, column: c };
  }
  return out;
};
/**
 * WHERE EACH CONTAINER'S LEADER COMES FROM (#3773, owner decision Q-BK4 A, point 2). `items` are the listed parts the
 * specimen shows, marked on it or not, with their boxes. A container's leader comes in from the left gutter only when no
 * other part sits to its left where the leader lands (from its middle down to `MARK_CORNER` above its bottom, the band
 * `leftColumns` lands in), apart from the containers that hold it: those the leader must enter. Otherwise, as Accordion's trailing indicator with its title to its left, a leader from the gutter would cross the row,
 * so the container is marked as a part is, by a short leader from the top or bottom gutter to its near edge at its middle
 * across: the side its middle is nearer (`P`, the specimen's box), unless a part between it and that gutter would be
 * crossed and the other side is clear. Pure on the boxes, so the width rule and the draw decide alike. Returns, in the
 * order given, each container's side, and null for a part that holds no other.
 */
export const containerSides = (items: readonly { path: readonly string[]; container: boolean; box: Box }[], P: Box): ('left' | 'top' | 'bottom' | null)[] => {
  const holds = (o: readonly string[], l: readonly string[]): boolean => o.length < l.length && o.every((s, i) => l[i] === s);
  return items.map((it) => {
    if (!it.container) return null;
    const B = it.box;
    const others = items.filter((o) => o !== it && !holds(o.path, it.path) && !holds(it.path, o.path));
    const lo = B.y + B.height / 2, hi = Math.max(lo, B.y + B.height - Math.min(MARK_CORNER, B.height / 2));
    if (!others.some((o) => o.box.x < B.x - 0.5 && o.box.y < hi + LEADER / 2 && o.box.y + o.box.height > lo - LEADER / 2)) return 'left';
    const cx = B.x + B.width / 2;
    const inColumn = others.filter((o) => o.box.x < cx + LEADER / 2 - 0.01 && o.box.x + o.box.width > cx - LEADER / 2 + 0.01);
    const clear = { top: !inColumn.some((o) => o.box.y < B.y - 0.5), bottom: !inColumn.some((o) => o.box.y + o.box.height > B.y + B.height + 0.5) };
    const near: 'top' | 'bottom' = B.y + B.height / 2 <= P.y + P.height / 2 ? 'top' : 'bottom';
    const far: 'top' | 'bottom' = near === 'top' ? 'bottom' : 'top';
    return clear[near] || !clear[far] ? near : far;
  });
};
/** The heights, from `y0`, where a leader coming in from the left to `it` would cross another shown part (#5047): those of
 *  each part to its left that neither holds it nor is held by it. */
export const leftBlocks = (it: { mark: AnatomyMark; box: Box }, found: readonly { mark: AnatomyMark; box: Box }[], y0: number): [number, number][] => {
  const within = (o: readonly string[], l: readonly string[]): boolean => o.every((s, i) => l[i] === s);
  return found.filter((o) => o.box.x < it.box.x - 0.5 && !within(o.mark.path, it.mark.path) && !within(it.mark.path, o.mark.path))
    .map((o) => [o.box.y - y0, o.box.y + o.box.height - y0]);
};
/** The listed parts a specimen (or its member) shows, with their boxes: each marked here, and each other mark whose part
 *  is shown, the parts a leader could cross (`containerSides`). */
export const shownParts = (root: PNode, here: readonly AnatomyMark[], every: readonly AnatomyMark[]): { mark: AnatomyMark; here: boolean; layer: PNode; box: Box }[] =>
  every.flatMap((m) => {
    const n = locate(root, m.path);
    const on = here.includes(m);
    if (!n || (!on && !chain(n, root).every((q) => q.visible !== false))) return [];
    return [{ mark: m, here: on, layer: n, box: boxOn(n) }];
  });

/** A specimen whose parts are marked: the copy, the stage it stands on, and the marks it shows. */
export interface MarkedSpecimen { spec: PNode; stage?: PNode; marks: AnatomyMark[] }
/** Where markers go: the auto-layout frame that holds them, out of its flow. `left`: each stage's left padding before anything
 *  else is added to it. `settle`: called once the gutters have grown, with the width each stage then needs. */
export interface MarkerPlace { into(a: MarkedSpecimen): PNode; left?: Map<PNode, number>; settle?(needs: () => number[]): void }
/** The markers' drawing over one host: the disc and the numeral's face it loads (`markFace`, before the first `disc`), and
 *  every marker on a drawing's specimens. */
export const partMarkers = (api: Pick<PanelApi, 'createFrame' | 'createText' | 'loadFontAsync'>, misses: string[]) => {
  /** The numeral's face for every part disc, the specimen's markers and the parts list's alike: Inter Semi Bold, else
   *  Regular, loaded once. A host with neither draws each disc without its numeral. The miss line's wording is APPROVED
   *  (owner decision Q-BK4 A, 2026-11-17). */
  let face: { family: string; style: string } | null | undefined;
  const markFace = async (): Promise<void> => {
    if (face !== undefined) return;
    face = null;
    for (const f of [SEMIBOLD, REGULAR]) {
      try { await api.loadFontAsync(f); face = f; break; } catch { /* the next face */ }
    }
    if (face !== SEMIBOLD) misses.push(`${SEMIBOLD.family} ${SEMIBOLD.style} unavailable for the part markers${face ? `: used ${face.family} ${face.style}` : ''}`);
  };
  /** THE PART DISC (#3773 B): `MARK_DISC` across, filled `MARK_INK`, its numeral `MARK_NUMERAL`. The one drawing of a
   *  part's number: each specimen marker is one, and so is each parts-list entry's (#2927, Q2927-R1 A). Call
   *  `markFace` first. */
  const disc = (n: number): PNode => {
    const d = api.createFrame();
    d.name = 'marker';
    d.fills = solid(MARK_INK);
    d.cornerRadius = MARK_DISC / 2;
    d.resize?.(MARK_DISC, MARK_DISC);
    const t = api.createText();
    t.name = 'count';
    d.appendChild?.(t);
    if (face) {
      t.fontName = { ...face };
      t.characters = String(n);
    }
    t.fontSize = 12;
    t.fills = solid(MARK_NUMERAL);
    t.textAutoResize = 'NONE';
    t.textAlignHorizontal = 'CENTER';
    t.textAlignVertical = 'CENTER';
    t.resize?.(MARK_DISC, MARK_DISC);
    t.x = 0;
    t.y = 0;
    return d;
  };

  /**
   * THE PART MARKERS (#2916, Q551 A on Q3–Q5; #3773, owner decision B), once the panel has its layout: a numbered disc per
   * mark in `_Label`'s ink (`MARK_INK`), over the panel, placed from the boxes the host lays out (`absoluteBoundingBox`),
   * never from summed offsets, which miss a part inside a slot or a nested instance. ONE LEADER PER PART, containers
   * included, ending in a `MARK_DOT` dot on the part's edge, never over its content. A part is marked in the specimen's
   * top or bottom gutter: above when its middle is in the specimen's top half, else below, at its middle across, the
   * leader stopping at its near edge. A container (a part that holds another marked part, the root among them) is marked
   * in the left gutter, its leader coming in to its left edge: the outermost near its bottom corner (`MARK_CORNER`), an
   * inner one at its middle; one with a marked part to its left across its height is marked from the top or bottom
   * gutter as a part is, so no leader crosses the row (`leadsLeft`, Q-BK4 A). No brackets. A marker that would touch
   * another on the same side moves one tier out, and the stage's padding grows to hold every tier.
   *
   * Each marker and its lines are one frame, `part <n>`, a child of the panel: never inside the set or a specimen, so the
   * set's hand-edit check and its as-built record never read it, and the panel's print reads it as drawn, every fill a
   * literal. Returns how many parts were marked.
   */
  const drawMarkers = async (anatomy: readonly MarkedSpecimen[], o: MarkerPlace): Promise<number> => {
    const rect = boxOn;
    if (anatomy.some((a) => a.marks.length)) await markFace();
    type Laid = { mark: AnatomyMark; part: PNode; group: PNode; disc: PNode; side: 'top' | 'bottom' | 'left'; tier: number; dy: number };
    const all: { into: PNode; spec: PNode; stage?: PNode; laid: Laid[] }[] = [];
    for (const a of anatomy) {
      const laid: Laid[] = [], into = o.into(a);
      for (const mark of a.marks) {
        const part = locate(a.spec, mark.path);
        if (!part) continue;
        const group = api.createFrame();
        group.name = `part ${mark.n}`;
        group.fills = [];
        group.clipsContent = false;
        into.appendChild?.(group);
        group.layoutPositioning = 'ABSOLUTE';
        const d = disc(mark.n);
        group.appendChild?.(d);
        laid.push({ mark, part, group, disc: d, side: 'top', tier: 0, dy: 0 });
      }
      all.push({ into, spec: a.spec, stage: a.stage, laid });
    }
    const every = all.flatMap((a) => a.laid);
    if (!every.length) return 0;
    const mw = Math.max(...every.map((l) => rect(l.disc).width)), mh = Math.max(...every.map((l) => rect(l.disc).height));
    // THE TIERS, from the boxes as first laid out: padding moves the specimen as a whole, so they hold after it.
    for (const { spec, stage, laid } of all) {
      const P = rect(spec);
      const rows: Record<Laid['side'], [number, number][][]> = { top: [], bottom: [], left: [] };
      const tier = (side: Laid['side'], lo: number, hi: number): number => {
        for (let t = 0; ; t++) {
          const row = (rows[side][t] ??= []);
          if (!row.some(([a, b]) => lo < b + MARK_SEP && a < hi + MARK_SEP)) { row.push([lo, hi]); return t; }
        }
      };
      // The containers in the left gutter (`leadsLeft`, `leftColumns`), placed as the width rule placed them. A container
      // with a marked part to its left is marked from the top or bottom, as a part is (#3773, Q-BK4 A).
      const seen = shownParts(spec, laid.map((l) => l.mark), every.map((l) => l.mark));
      const sides = containerSides(seen.map((f) => ({ path: f.mark.path, container: f.mark.container, box: f.box })), P);
      const sideOf = (l: Laid) => sides[seen.findIndex((f) => f.mark === l.mark)] ?? null;
      const boxes = laid.filter((l) => sideOf(l) === 'left');
      leftColumns(boxes.map((l) => { const B = l.part === spec ? P : rect(l.part); return { path: l.mark.path, top: B.y - P.y, height: B.height, blocked: leftBlocks({ mark: l.mark, box: B }, seen, P.y) }; }), mh)
        .forEach((c, k) => { boxes[k].side = 'left'; boxes[k].dy = c.dy; boxes[k].tier = c.column; });
      for (const l of laid.filter((x) => sideOf(x) !== 'left')) {
        const B = rect(l.part);
        const cx = B.x + B.width / 2;
        l.side = sideOf(l) ?? (B.y + B.height / 2 <= P.y + P.height / 2 ? 'top' : 'bottom');
        l.tier = tier(l.side, cx - mw / 2, cx + mw / 2);
      }
      if (!stage) continue;
      const deepest = (side: Laid['side']) => Math.max(-1, ...laid.filter((l) => l.side === side).map((l) => l.tier));
      const need = (side: Laid['side'], step: number) => (deepest(side) < 0 ? 0 : MARK_GAP + (deepest(side) + 1) * step);
      for (const [k, side, step] of [['paddingTop', 'top', mh + MARK_SEP], ['paddingBottom', 'bottom', mh + MARK_SEP], ['paddingLeft', 'left', mw + 2 * MARK_SEP]] as const) {
        const n = need(side, step);
        // The left gutter is the stage's base: `fitSpecimens` adds the spare to it.
        const was = k === 'paddingLeft' ? (o.left?.get(stage) ?? Number(stage[k] ?? 0)) : Number(stage[k] ?? 0);
        if (n > was) {
          if (k === 'paddingLeft') o.left?.set(stage, Math.ceil(n));
          try { stage[k] = Math.ceil(n); } catch { misses.push(`the specimen's ${side} gutter could not grow`); }
        }
      }
    }
    o.settle?.(() => all.map(({ spec, stage }) => (stage ? rect(spec).width + Number(stage.paddingLeft ?? 0) + Number(stage.paddingRight ?? 0) : 0)));
    // THE PLACES, from the boxes as now laid out, each relative to the layer that holds the marker.
    let marked = 0;
    for (const { into, spec, laid } of all) {
      const P = rect(spec), at = rect(into);
      for (const l of laid) {
        const B = l.part === spec ? P : rect(l.part);
        let mx: number, my: number, leader: Box, end: { x: number; y: number };
        if (l.side === 'left') {
          const y = B.y + l.dy;
          mx = P.x - MARK_GAP - mw - l.tier * (mw + 2 * MARK_SEP);
          my = y - mh / 2;
          leader = { x: mx + mw, y: y - LEADER / 2, width: B.x - (mx + mw), height: LEADER };
          end = { x: B.x, y };
        } else {
          const cx = B.x + B.width / 2;
          mx = cx - mw / 2;
          if (l.side === 'top') {
            my = P.y - MARK_GAP - mh - l.tier * (mh + MARK_SEP);
            leader = { x: cx - LEADER / 2, y: my + mh, width: LEADER, height: B.y - (my + mh) };
            end = { x: cx, y: B.y };
          } else {
            my = P.y + P.height + MARK_GAP + l.tier * (mh + MARK_SEP);
            leader = { x: cx - LEADER / 2, y: B.y + B.height, width: LEADER, height: my - (B.y + B.height) };
            end = { x: cx, y: B.y + B.height };
          }
        }
        const dot: Box = { x: end.x - MARK_DOT / 2, y: end.y - MARK_DOT / 2, width: MARK_DOT, height: MARK_DOT };
        const boxes = [{ x: mx, y: my, width: mw, height: mh }, leader, dot];
        const u = { x: Math.min(...boxes.map((b) => b.x)), y: Math.min(...boxes.map((b) => b.y)) };
        const w = Math.max(...boxes.map((b) => b.x + b.width)) - u.x, h = Math.max(...boxes.map((b) => b.y + b.height)) - u.y;
        l.group.x = u.x - at.x;
        l.group.y = u.y - at.y;
        l.group.resize?.(w, h);
        l.disc.x = mx - u.x;
        l.disc.y = my - u.y;
        for (const [name, b, round] of [['leader', leader, 0], ['end', dot, MARK_DOT / 2]] as const) {
          const f = api.createFrame();
          f.name = name;
          f.fills = solid(MARK_INK);
          if (round) f.cornerRadius = round;
          l.group.appendChild?.(f);
          f.x = b.x - u.x;
          f.y = b.y - u.y;
          f.resize?.(Math.max(LEADER, b.width), Math.max(LEADER, b.height));
        }
        marked++;
      }
    }
    return marked;
  };
  return { markFace, disc, drawMarkers };
};
