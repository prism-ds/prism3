/**
 * AUTO LAYOUT FOR THE DOCS HOST (#6847): gives every layer of a drawing in `docs-shim.ts` the boxes Figma would, so a test can ask
 * where a number on an example lands. A model of the layout the plugin's own drawings and the engine's plans use (padding, gaps,
 * alignment, hug, fill, wrap, and a layer out of the flow), with every letter one width. It imports nothing of the plugin.
 */
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface At { x: number; y: number; w: number; h: number }

/** Lay `top` out with its corner at 0,0. `advance`: a letter's width, in ems. */
export const layOut = (top: Any, advance = 0.55): void => {
  const boxes = new Map<Any, At>(), lines = new Map<Any, number>();
  const px = (v: unknown): number => Number(v ?? 0);
  const flowing = (n: Any): Any[] => n._kids.filter((k: Any) => k.visible !== false && k.layoutPositioning !== 'ABSOLUTE');
  const size = (n: Any, w?: number, h?: number): At => {
    const at: At = { x: 0, y: 0, w: 0, h: 0 };
    boxes.set(n, at);
    if (n.type === 'TEXT') {
      const em = px(n.fontSize) * advance, lh = n.lineHeight?.unit === 'PIXELS' ? n.lineHeight.value : px(n.fontSize) * (n.lineHeight?.unit === 'PERCENT' ? n.lineHeight.value / 100 : 1.2);
      const wide = w ?? (n.textAutoResize === 'WIDTH_AND_HEIGHT' ? undefined : px(n.width));
      let rows = 1, run = 0, most = 0;
      for (const word of String(n.characters).split(' ')) {
        const len = word.length * em;
        if (wide !== undefined && run && run + em + len > wide) { rows++; run = 0; }
        run += (run ? em : 0) + len;
        most = Math.max(most, run);
      }
      lines.set(n, Math.min(most, wide ?? most));
      at.w = wide ?? most; at.h = n.textAutoResize === 'NONE' ? px(n.height) : rows * lh;
      return at;
    }
    const auto = n.layoutMode === 'HORIZONTAL' || n.layoutMode === 'VERTICAL', across = n.layoutMode === 'HORIZONTAL';
    const hugs = (way: 'h' | 'v'): boolean => {
      const s = n[way === 'h' ? 'layoutSizingHorizontal' : 'layoutSizingVertical'];
      return auto && (s ? s !== 'FIXED' : n[across === (way === 'h') ? 'primaryAxisSizingMode' : 'counterAxisSizingMode'] !== 'FIXED');
    };
    const W = w ?? (hugs('h') ? undefined : px(n.width)), H = h ?? (hugs('v') ? undefined : px(n.height));
    if (!auto) { at.w = W!; at.h = H!; } else {
      const [t, r, b, l] = ['Top', 'Right', 'Bottom', 'Left'].map((s) => px(n[`padding${s}`])), gap = px(n.itemSpacing), kids = flowing(n);
      const fills = (k: Any, way: 'h' | 'v'): boolean => k[way === 'h' ? 'layoutSizingHorizontal' : 'layoutSizingVertical'] === 'FILL';
      for (const k of kids) size(k);
      const sum = (row: Any[], d: 'w' | 'h', by = gap): number => row.reduce((x, k) => x + boxes.get(k)![d], 0) + by * Math.max(0, row.length - 1);
      const most = (row: Any[], d: 'w' | 'h'): number => Math.max(0, ...row.map((k) => boxes.get(k)![d]));
      const inner = Math.max(W ?? (across ? sum(kids, 'w') : most(kids, 'w')) + l + r, px(n.minWidth)) - l - r;
      // The width first: what fills takes its share, and its words wrap to it.
      if (across) {
        const share = kids.filter((k) => fills(k, 'h')), left = inner - sum(kids.filter((k) => !fills(k, 'h')), 'w', 0) - gap * Math.max(0, kids.length - 1);
        for (const k of share) size(k, Math.min(left / share.length, px(k.maxWidth) || Infinity));
      } else for (const k of kids) if (fills(k, 'h')) size(k, inner);
      const rows: Any[][] = [[]];
      for (const k of kids) { const row = rows[rows.length - 1]; if (across && n.layoutWrap === 'WRAP' && row.length && sum([...row, k], 'w') > inner + 0.5) rows.push([k]); else row.push(k); }
      const between = px(n.counterAxisSpacing), tall = Math.max(H ?? (across ? rows.reduce((x, row) => x + most(row, 'h'), 0) + between * (rows.length - 1) : sum(kids, 'h')) + t + b, px(n.minHeight)) - t - b;
      for (const k of kids) if (fills(k, 'v')) size(k, boxes.get(k)!.w, across ? tall : Math.max(boxes.get(k)!.h, tall - sum(kids.filter((x) => x !== k), 'h', 0) - gap * (kids.length - 1)));
      at.w = inner + l + r; at.h = tall + t + b;
      const start = (mode: unknown, free: number): number => (mode === 'CENTER' ? free / 2 : mode === 'MAX' ? free : 0);
      let down = t;
      for (const row of rows) {
        const high = rows.length > 1 ? most(row, 'h') : tall, long = across ? sum(row, 'w') : sum(row, 'h'), room = (across ? inner : tall) - long, apart = n.primaryAxisAlignItems === 'SPACE_BETWEEN' && row.length > 1;
        let along = (across ? l : t) + (apart ? 0 : start(n.primaryAxisAlignItems, room));
        for (const k of row) {
          const c = boxes.get(k)!;
          c.x = across ? along : l + start(n.counterAxisAlignItems, inner - c.w); c.y = across ? down + start(n.counterAxisAlignItems, high - c.h) : along;
          along += (across ? c.w : c.h) + gap + (apart ? room / (row.length - 1) : 0);
        }
        down += high + between;
      }
    }
    for (const k of n._kids) {
      if (k.visible === false || (auto && k.layoutPositioning !== 'ABSOLUTE')) continue;
      if (k.around !== undefined) { size(k, at.w + 2 * k.around, at.h + 2 * k.around); Object.assign(boxes.get(k)!, { x: -k.around, y: -k.around }); continue; }
      const c = size(k);
      if (k.centered) { c.x = (at.w - c.w) / 2; c.y = (at.h - c.h) / 2; } else { c.x = px(k.x); c.y = px(k.y); }
    }
    return at;
  };
  size(top);
  const write = (n: Any, x: number, y: number): void => {
    const c = boxes.get(n);
    if (!c) return;
    const at = { x: x + c.x, y: y + c.y, width: c.w, height: c.h };
    Object.assign(n._own, { absoluteBoundingBox: at, width: c.w, height: c.h });
    if (n.type === 'TEXT') {
      const w = lines.get(n)!, off = n.textAlignHorizontal === 'CENTER' ? (c.w - w) / 2 : n.textAlignHorizontal === 'RIGHT' ? c.w - w : 0, air = Math.min(px(n.fontSize) * 0.2, c.h / 4);
      n._own.absoluteRenderBounds = w ? { x: at.x + off, y: at.y + air, width: w, height: c.h - 2 * air } : null;
    }
    for (const k of n._kids) write(k, at.x, at.y);
  };
  write(top, 0, 0);
};
