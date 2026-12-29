/**
 * THE NUMBERED MARKERS ON A COMPONENT'S PARTS (#2916, #3773): which members show the parts, where each number goes and the
 * drawing of it. The usage panel (`doc-panel.ts`) and the usage sheets (`usage-sheet.ts`) both draw with this, so a part has
 * one number in one look. Everything here is placed from the boxes the host lays out.
 */
import { LABEL_INK } from './furniture-templates';
import { REGULAR, SEMIBOLD, solid } from './file-components';
import type { PNode, PanelApi } from './doc-panel';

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
/** Kept clear on each side of a leader (#6847), so it doesn't graze what it passes, and what is kept where there is room. */
export const MARK_CLEAR = 4;
const EASY = 10;
/** A layer no thicker than this is a line, a divider say: a leader may cross one, where every other way is longer. */
const LINE = 2;
/** A container with nothing of its own drawn this near its edge has only empty space there. */
const BLANK = 32;
type Side = 'top' | 'bottom' | 'left' | 'right';
/** Something a leader must not run through: a text's own words, or a layer with a color of its own. */
export interface Thing { box: Box; text?: boolean }
/** A part to mark: where its dot may land (`landing`), and whether it holds other marked parts. `outer`: no other part holds it. */
export interface Target extends Landing { container: boolean; outer?: boolean }
/** The box a leader ends at the edge of, and what is drawn in it where that isn't all of it: the dot goes on one of those. */
export interface Landing { land: Box; drawn?: readonly Box[] }
/** Where a marker goes: its gutter, how many discs out, where along the gutter its leader starts, and where that ends, all from
 *  the specimen's corner. One that ends off its own line turns once. `clear`: it crosses no text, no control and no marker. */
export interface Route { side: Side; tier: number; at: number; end: { x: number; y: number }; clear: boolean }

const seen = (paints: unknown): boolean => Array.isArray(paints) && paints.some((p: { visible?: boolean; opacity?: number }) => p?.visible !== false && p?.opacity !== 0);
const within = (a: Box, b: Box): Box | null => {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), width = Math.min(a.x + a.width, b.x + b.width) - x, height = Math.min(a.y + a.height, b.y + b.height) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : null;
};
/** A text's words, not its box: a box that fills its row is wider than they are, and the space beside them is nothing (#6847). Half a
 *  dot is kept above and below them, so the dot is at the words and not on them. */
const wordsOf = (n: PNode): Box => {
  const b = boxOn(n), ink = n.absoluteRenderBounds;
  if (!ink) return b;
  const y = Math.max(b.y, ink.y - MARK_DOT / 2);
  return { x: ink.x, y, width: ink.width, height: Math.min(b.y + b.height, ink.y + ink.height + MARK_DOT / 2) - y };
};
/** Everything drawn in a specimen, each as far as it shows: the words, and each layer with a fill or a stroke. */
export const drawnIn = (n: PNode, clip?: Box, out: Thing[] = []): Thing[] => {
  for (const c of n.children ?? []) {
    if (c.visible === false || c.opacity === 0) continue;
    const text = c.type === 'TEXT', box = text ? wordsOf(c) : boxOn(c), at = clip ? within(box, clip) : box;
    if (at && (text ? String(c.characters ?? '').trim() : seen(c.fills) || seen(c.strokes))) out.push({ box: at, ...(text ? { text } : {}) });
    if (!text) drawnIn(c, c.clipsContent ? at ?? { ...box, width: 0, height: 0 } : clip, out);
  }
  return out;
};
/** Where a part's dot may land: on the part's box where it is a container or has a color of its own, else on what it draws, so a
 *  dot is on the words and not on the space beside them (#6847). */
export const landing = (n: PNode, container: boolean): Landing => {
  if (n.type === 'TEXT') return { land: wordsOf(n) };
  const drawn = seen(n.fills) || seen(n.strokes) ? [] : drawnIn(n).map((t) => t.box);
  if (!drawn.length || container) return { land: boxOn(n), ...(drawn.length ? { drawn } : {}) };
  const x = Math.min(...drawn.map((b) => b.x)), y = Math.min(...drawn.map((b) => b.y));
  return { land: { x, y, width: Math.max(...drawn.map((b) => b.x + b.width)) - x, height: Math.max(...drawn.map((b) => b.y + b.height)) - y }, drawn };
};

const upright = (s: Side): boolean => s === 'top' || s === 'bottom';
const spread = (b: Box, by: number): Box => ({ x: b.x - by, y: b.y - by, width: b.width + 2 * by, height: b.height + 2 * by });
/** The disc and the leader of a route, from the specimen's corner: the leader one line, or two where it turns. */
export const routeBoxes = (r: Omit<Route, 'clear'>, P: { width: number; height: number }, S = MARK_DISC): { disc: Box; leader: Box[] } => {
  const far = MARK_GAP + r.tier * (S + (upright(r.side) ? 1 : 2) * MARK_SEP), h = LEADER / 2, { x, y } = r.end;
  const line = (x1: number, y1: number, x2: number, y2: number): Box => ({ x: Math.min(x1, x2) - (x1 === x2 ? h : 0), y: Math.min(y1, y2) - (y1 === y2 ? h : 0), width: Math.abs(x1 - x2) || LEADER, height: Math.abs(y1 - y2) || LEADER });
  if (upright(r.side)) {
    const from = r.side === 'top' ? -far : P.height + far;
    return { disc: { x: r.at - S / 2, y: r.side === 'top' ? from - S : from, width: S, height: S }, leader: x === r.at ? [line(x, from, x, y)] : [line(r.at, from, r.at, y), line(r.at, y, x, y)] };
  }
  const from = r.side === 'left' ? -far : P.width + far;
  return { disc: { x: r.side === 'left' ? from - S : from, y: r.at - S / 2, width: S, height: S }, leader: y === r.at ? [line(from, y, x, y)] : [line(from, r.at, x, r.at), line(x, r.at, x, y)] };
};
/**
 * WHERE EACH MARKER GOES (#6847), pure on the boxes. A leader is one straight line from a gutter to the near edge of its part, and
 * it crosses no words, no control and no other marker: it takes the place along that edge nearest the one it wants, on the side
 * that costs least. A part wants the top or bottom, whichever is nearer, at its middle. A container wants the left (Q551 A, #3773):
 * the outermost near its bottom corner (`MARK_CORNER`), any other at its middle; but not an edge with only empty space inside it.
 * What holds the part, or lies behind all of it, is no obstacle: a leader has to enter it. The smallest parts choose first, since
 * they have the fewest places. A part with others on every side has no straight way in, and only there the leader turns once,
 * through a space between them. Where that isn't clear either, the straight one that crosses least is taken and says so. `P` is the
 * specimen's box.
 */
export const routeMarks = (P: Box, targets: readonly Target[], things: readonly Thing[], S = MARK_DISC): Route[] => {
  const out: Route[] = [];
  /** The discs and leaders placed so far, with the space each keeps. */
  const put: Box[] = [];
  const own = (b: Box): Box => ({ ...b, x: b.x - P.x, y: b.y - P.y });
  /** A box as a side sees it: along the gutter, and how far in from it. */
  const from = (s: Side, b: Box): { a: number; z: number; near: number; far: number } => (upright(s)
    ? { a: b.x, z: b.x + b.width, near: s === 'top' ? b.y : P.height - b.y - b.height, far: s === 'top' ? b.y + b.height : P.height - b.y }
    : { a: b.y, z: b.y + b.height, near: s === 'left' ? b.x : P.width - b.x - b.width, far: s === 'left' ? b.x + b.width : P.width - b.x });
  const point = (s: Side, along: number, depth: number): { x: number; y: number } => (upright(s) ? { x: along, y: s === 'top' ? depth : P.height - depth } : { x: s === 'left' ? depth : P.width - depth, y: along });
  const drawn = things.map((t) => ({ ...t, box: own(t.box), line: !t.text && Math.min(t.box.width, t.box.height) <= LINE }));
  type Span = { a: number; z: number };
  const hits = (v: number, all: readonly Span[]): number => all.filter((b) => v > b.a + 0.01 && v < b.z - 0.01).length;
  const ends = (all: readonly Span[]): number[] => all.flatMap((b) => [b.a, b.z]);
  const size = (t: Target): number => t.land.width + t.land.height;
  for (const i of targets.map((_, k) => k).sort((a, b) => size(targets[a]) - size(targets[b]))) {
    const t = targets[i], L = own(t.land), pieces = t.drawn?.map(own), near: Side = L.y + L.height / 2 <= P.height / 2 ? 'top' : 'bottom', other: Side = near === 'top' ? 'bottom' : 'top';
    // What a leader to this part has to miss: not what holds it or lies behind it, nor what is in it.
    const inside = (a: Box, b: Box): boolean => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.width <= b.x + b.width + 0.5 && a.y + a.height <= b.y + b.height + 0.5;
    const others = drawn.filter((x) => (x.text || !inside(L, x.box)) && !inside(x.box, L));
    const order: Side[] = t.container ? ['left', 'right', near, other] : [near, other, 'left', 'right'];
    let best: { r: Route; cost: number } | undefined;
    const take = (r: Route, cost: number): void => { if (!best || cost < best.cost) best = { r, cost }; };
    /** The place a side's dot wants on this part's edge, and the stretches it may be on: all of the edge, or where something is drawn at it. */
    const edgeOf = (side: Side): { me: ReturnType<typeof from>; want: number; on: Span[] } => {
      const me = from(side, L), mid = (me.a + me.z) / 2, on = (t.container || !pieces ? [L] : pieces).map((b) => from(side, b)).filter((b) => b.near <= me.near + 1);
      return { me, want: side === 'left' && t.container && t.outer ? Math.max(mid, me.z - MARK_CORNER) : mid, on: on.map((b) => { const e = Math.min(4, (b.z - b.a) / 2); return { a: b.a + e, z: b.z - e }; }) };
    };
    for (const [rank, side] of order.entries()) {
      const { me, want, on } = edgeOf(side);
      const inWay = others.map((x) => ({ ...from(side, x.box), line: x.line })).filter((b) => b.near < me.near - 0.5 && b.far > 0);
      const solid = inWay.filter((b) => !b.line), wide = (by: number): Span[] => solid.map((b) => ({ a: b.a - by, z: b.z + by })), hard = wide(MARK_CLEAR), soft = wide(EASY);
      const filled = t.container ? pieces?.map((b) => from(side, b)).filter((b) => b.near <= me.near + BLANK) : undefined;
      for (let tier = 0; tier <= targets.length; tier++) {
        const far = MARK_GAP + tier * (S + (upright(side) ? 1 : 2) * MARK_SEP);
        // Where the disc, and then the leader, would meet a marker already there.
        const marks = put.map((b) => from(side, b)).flatMap((b): Span[] => [...(b.near < -far && b.far > -far - S ? [{ a: b.a - S / 2, z: b.z + S / 2 }] : []), ...(b.near < me.near && b.far > -far ? [{ a: b.a, z: b.z }] : [])]);
        for (const at of [want, ...ends([...on, ...hard, ...soft, ...marks, ...filled ?? []])]) {
          if (!on.some((b) => at > b.a - 0.01 && at < b.z + 0.01)) continue;
          const crossed = hits(at, hard), met = hits(at, marks);
          take({ side, tier, at, end: point(side, at, me.near), clear: !crossed && !met },
            crossed * 1e6 + met * 1e4 + (hits(at, soft) ? 25 : 0) + hits(at, inWay.filter((b) => b.line)) * 60 + (filled && !hits(at, filled) ? 60 : 0) + rank * 30 + tier * 40 + Math.abs(at - want) / 4 + me.near / 10);
        }
      }
    }
    if (!best!.r.clear) {
      const straight = best!;
      best = undefined;
      const miss = [...others.filter((x) => !x.line).map((x) => spread(x.box, MARK_CLEAR)), ...put];
      for (const [rank, edge] of order.entries()) {
        const { me, want, on } = edgeOf(edge), blocks = miss.map((b) => from(edge, b));
        const places = [want, ...ends(on), ...ends(blocks)].filter((v) => on.some((b) => v > b.a - 0.01 && v < b.z + 0.01)).sort((p, q) => Math.abs(p - want) - Math.abs(q - want)).slice(0, 12);
        // The middle of each space between two things on the way to that edge.
        const steps = [...new Set([0, ...ends(blocks.map((b) => ({ a: b.near, z: b.far }))), me.near])].filter((d) => d >= 0 && d <= me.near).sort((p, q) => p - q);
        for (const side of upright(edge) ? ['left', 'right'] as const : ['top', 'bottom'] as const) for (const at of places) for (const [k, d] of steps.slice(1).entries()) for (let tier = 0; tier < 3; tier++) {
          const mid = (d + steps[k]) / 2, turn = point(edge, at, mid), r: Route = { side, tier, at: upright(side) ? turn.x : turn.y, end: point(edge, at, me.near), clear: true };
          const b = routeBoxes(r, P, S), long = b.leader.reduce((sum, l) => sum + l.width + l.height, 0);
          if (![b.disc, ...b.leader].some((l) => miss.some((m) => within(l, m)))) take(r, rank * 30 + tier * 40 + Math.abs(at - want) / 4 + long / 10);
        }
      }
      best ??= straight;
    }
    out[i] = best!.r;
    const b = routeBoxes(best!.r, P, S);
    put.push(...[b.disc, ...b.leader].map((x) => spread(x, MARK_SEP)));
  }
  return out;
};

/** A specimen whose parts are marked: the copy, the frame around it whose padding is the gutters, and the marks it shows. */
export interface MarkedSpecimen { spec: PNode; stage: PNode; marks: AnatomyMark[] }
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
   * THE PART MARKERS (#2916, Q551 A on Q3–Q5; #3773, owner decision B; #6847), once the sheet has its layout: a numbered disc per
   * mark in `_Label`'s ink (`MARK_INK`), placed from the boxes the host lays out (`absoluteBoundingBox`), never from summed
   * offsets, which miss a part inside a slot or a nested instance. ONE LEADER PER PART, containers included, ending in a
   * `MARK_DOT` dot on the part's edge, never over its content. Which gutter, and where, is `routeMarks`. The padding of the
   * frame around the specimen grows to hold every disc.
   *
   * Each marker and its lines are one frame, `part <n>`, in that frame and out of its flow: never inside the set or a specimen,
   * so the set's hand-edit check and its as-built record never read it, and the sheet's print reads it as drawn, every fill a
   * literal. Returns how many parts were marked.
   */
  const drawMarkers = async (anatomy: readonly MarkedSpecimen[]): Promise<number> => {
    if (anatomy.some((a) => a.marks.length)) await markFace();
    let marked = 0;
    for (const { spec, stage, marks } of anatomy) {
      const P = boxOn(spec), S = MARK_DISC;
      const found = marks.flatMap((mark) => { const part = locate(spec, mark.path); return part ? [{ mark, ...(part === spec ? { land: P } : landing(part, mark.container)) }] : []; });
      if (!found.length) continue;
      const holds = (o: AnatomyMark, l: AnatomyMark): boolean => o.container && o.path.length < l.path.length && o.path.every((s, i) => l.path[i] === s);
      const routes = routeMarks(P, found.map((f) => ({ ...f, container: f.mark.container, outer: !found.some((o) => holds(o.mark, f.mark)) })), drawnIn(spec, spec.clipsContent ? P : undefined));
      // Room for every disc and leader, before any is placed: it moves the specimen as a whole.
      const all = routes.flatMap((r) => { const b = routeBoxes(r, P); return [b.disc, ...b.leader]; });
      for (const [k, need] of [['paddingTop', Math.max(...all.map((b) => -b.y))], ['paddingBottom', Math.max(...all.map((b) => b.y + b.height - P.height))], ['paddingLeft', Math.max(...all.map((b) => -b.x))], ['paddingRight', Math.max(...all.map((b) => b.x + b.width - P.width))]] as const)
        if (need > Number(stage[k] ?? 0)) try { stage[k] = Math.ceil(need); } catch { misses.push('the specimen’s gutters could not grow'); }
      const now = boxOn(spec), at = boxOn(stage), ox = now.x - at.x, oy = now.y - at.y;
      for (const [i, { mark }] of found.entries()) {
        const r = routes[i], { disc: d, leader } = routeBoxes(r, P);
        const dot: Box = { x: r.end.x - MARK_DOT / 2, y: r.end.y - MARK_DOT / 2, width: MARK_DOT, height: MARK_DOT };
        const boxes = [d, ...leader, dot], ux = Math.min(...boxes.map((b) => b.x)), uy = Math.min(...boxes.map((b) => b.y));
        const group = api.createFrame(), num = disc(mark.n);
        group.name = `part ${mark.n}`;
        group.fills = [];
        group.clipsContent = false;
        stage.appendChild?.(group);
        group.layoutPositioning = 'ABSOLUTE';
        group.x = ox + ux;
        group.y = oy + uy;
        group.resize?.(Math.max(...boxes.map((b) => b.x + b.width)) - ux, Math.max(...boxes.map((b) => b.y + b.height)) - uy);
        group.appendChild?.(num);
        num.x = d.x - ux;
        num.y = d.y - uy;
        for (const [name, b, round] of [...leader.map((l) => ['leader', l, 0] as const), ['end', dot, MARK_DOT / 2] as const]) {
          const f = api.createFrame();
          f.name = name;
          f.fills = solid(MARK_INK);
          if (round) f.cornerRadius = round;
          group.appendChild?.(f);
          f.x = b.x - ux;
          f.y = b.y - uy;
          f.resize?.(Math.max(LEADER, b.width), Math.max(LEADER, b.height));
        }
        marked++;
      }
    }
    return marked;
  };
  return { markFace, disc, drawMarkers };
};
