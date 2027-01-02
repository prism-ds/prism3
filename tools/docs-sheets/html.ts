/**
 * WHAT THE PLUGIN DREW, AS A PAGE (#4488): the nodes `apps/plugin/docs-shim.ts` holds, written as HTML at their real size,
 * so a browser lays out the auto layout and paints each bound variable at its value in the mode the node is pinned to.
 * It reads nodes only. A property it doesn't know is not drawn, so a picture shows what was asked for and no more.
 */
import type { DocsHost } from '../../apps/plugin/docs-shim';
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const esc = (s: unknown): string => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const WEIGHT: Record<string, number> = { Thin: 100, 'Extra Light': 200, Light: 300, Regular: 400, Medium: 500, 'Semi Bold': 600, Bold: 700, 'Extra Bold': 800, Black: 900 };

export const htmlOf = (host: DocsHost, top: Any, stand: Record<string, string> = {}, ids = false): string => {
  /** With `ids`, each box names its node, so a caller can read back where the browser put it. */
  const id = (n: Any): string => (ids ? ` data-n="${n.id}"` : '');
  /** A variable's value where `n` sits: the nearest pinned mode of its collection, else the collection's default. */
  const valueAt = (n: Any, id: string, hop = 0): Any => {
    const v = host.vars.find((x) => x.id === id), col = host.cols.find((c) => c.id === v?.variableCollectionId);
    if (!v || !col || hop > 12) return null;
    let mode = col.defaultModeId;
    for (let p = n; p; p = p.parent) { const m = p.explicitVariableModes?.[col.id]; if (m) { mode = m; break; } }
    const raw = v.valuesByMode[mode] as Any;
    // A tint is a color, usually an alias, at an opacity that is a percentage or an alias to one.
    if (raw?.color && raw.opacity !== undefined) {
      const c = raw.color.type === 'VARIABLE_ALIAS' ? valueAt(n, raw.color.id, hop + 1) : raw.color, o = raw.opacity?.type === 'VARIABLE_ALIAS' ? valueAt(n, raw.opacity.id, hop + 1) : raw.opacity;
      return c && { ...c, a: (c.a ?? 1) * (Number(o) / 100) };
    }
    return raw?.type === 'VARIABLE_ALIAS' ? valueAt(n, raw.id, hop + 1) : raw;
  };
  const color = (n: Any, p: Any): string => {
    const id = p?.boundVariables?.color?.id, c = id ? valueAt(n, id) : p?.color;
    return c ? `rgba(${[c.r, c.g, c.b].map((x: number) => Math.round(x * 255)).join(',')},${(c.a ?? 1) * (p.opacity ?? 1)})` : 'transparent';
  };
  const shown = (ps: Any): Any[] => (Array.isArray(ps) ? ps.filter((p) => p?.visible !== false) : []);
  /** A text's words, with the runs set over them: a link underlined, code in a mono face, and each line of a list a point. */
  const wordsOf = (n: Any): string => {
    const all = String(n.characters), runs = [...((n._own?._links ?? []) as Any[]).map((r) => ({ ...r, css: 'text-decoration:underline' })), ...((n._own?._runs ?? []) as Any[]).map((r) => ({ ...r, css: "font-family:'JetBrains Mono',monospace;font-size:.92em" }))];
    const part = (a: number, b: number): string => {
      const cuts = [...new Set([a, b, ...runs.flatMap((r) => [r.start, r.end]).filter((x) => x > a && x < b)])].sort((x, y) => x - y);
      return cuts.slice(1).map((e, i) => { const css = runs.filter((r) => r.start <= cuts[i] && e <= r.end).map((r) => r.css).join(';'), t = esc(all.slice(cuts[i], e)); return css ? `<span style="${esc(css)}">${t}</span>` : t; }).join('');
    };
    if (!n._own?._list) return part(0, all.length);
    let at = 0;
    return all.split('\n').map((l) => { const h = `<span style="display:block;padding-left:1.4em;text-indent:-1em">• ${part(at, at + l.length)}</span>`; at += l.length + 1; return h; }).join('');
  };
  const draw = (n: Any, parent: Any): string => {
    if (n.visible === false) return '';
    // A layer that fills shares what is left along its parent, up to its own widest.
    const grows = n.layoutSizingHorizontal === 'FILL' && parent?.layoutMode === 'HORIZONTAL', stretch = n.layoutSizingHorizontal === 'FILL' && parent?.layoutMode === 'VERTICAL';
    // As tall as its row, where it fills one that is as tall as its tallest layer.
    const tall = n.layoutSizingVertical === 'FILL' && parent?.layoutMode === 'HORIZONTAL';
    const s: string[] = ['box-sizing:border-box', grows ? `flex:1 1 0;min-width:0${n.maxWidth ? `;max-width:${n.maxWidth}px` : ''}` : stretch ? 'flex:none;align-self:stretch' : 'flex:none', ...(tall ? ['align-self:stretch'] : [])];
    const auto = n.layoutMode === 'HORIZONTAL' || n.layoutMode === 'VERTICAL', inAuto = parent?.layoutMode === 'HORIZONTAL' || parent?.layoutMode === 'VERTICAL';
    // A layer laid around its parent or over its middle (`plan-set.ts`), then one at a place of its own.
    if (parent && n.around !== undefined) s.push(`position:absolute;inset:${-n.around}px`);
    else if (parent && n.centered) s.push('position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)');
    else if (parent && (!inAuto || n.layoutPositioning === 'ABSOLUTE')) s.push(`position:absolute;left:${n.x}px;top:${n.y}px`); else s.push('position:relative');
    if (n.rotation) s.push(`transform-origin:0 0;transform:rotate(${-n.rotation}deg)`);
    if (n.type === 'TEXT') {
      // A field its style binds is read in the mode the text sits in, as Arabic is; a bound face holds over a bound weight (#6683),
      // and a text with no words still takes a line.
      const at = (k: string): Any => { const b = n.boundVariables?.[k]; return b?.id ? valueAt(n, b.id) : undefined; }, px = (k: string, was: Any): Any => { const v = at(k); return v === undefined ? was : { unit: 'PIXELS', value: v }; };
      const f = { family: at('fontFamily') ?? n.fontName.family, style: String(at('fontStyle') ?? n.fontName.style) }, size = at('fontSize') ?? n.fontSize, lh = px('lineHeight', n.lineHeight), ls = px('letterSpacing', n.letterSpacing), wraps = n.textAutoResize === 'HEIGHT' || n.textAutoResize === 'NONE';
      s.push(`font:${/italic/i.test(f.style) ? 'italic ' : ''}${(n.boundVariables?.fontStyle ? undefined : at('fontWeight')) ?? WEIGHT[f.style.replace(/ ?Italic/, '') || 'Regular'] ?? 400} ${size}px '${stand[f.family] ?? f.family}',sans-serif`,
        `line-height:${lh?.unit === 'PIXELS' ? `${lh.value}px` : lh?.unit === 'PERCENT' ? lh.value / 100 : 1.2}`,
        `letter-spacing:${ls?.unit === 'PERCENT' ? `${ls.value / 100}em` : `${ls?.value ?? 0}px`}`, `color:${color(n, shown(n.fills)[0])}`, grows || stretch ? (wraps ? 'white-space:pre-wrap' : '') : wraps ? `white-space:pre-wrap;width:${n.width}px` : 'white-space:pre', ...(n.characters === '' ? ['min-height:1lh'] : []), ...(n.textAlignHorizontal === 'RIGHT' ? ['text-align:right'] : n.textAlignHorizontal === 'CENTER' ? ['text-align:center'] : []),
        ...(n.textTruncation === 'ENDING' && n.maxLines ? [`display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${n.maxLines};overflow:hidden`] : []),
        ...(n.textAlignVertical === 'CENTER' && n.textAutoResize === 'NONE' ? [`line-height:${n.height}px`] : []), ...(n.opacity !== undefined && n.opacity !== 1 ? [`opacity:${n.opacity}`] : []));
      return `<div${id(n)} style="${esc(s.join(';'))}">${wordsOf(n)}</div>`;
    }
    // A glyph: its paths, on the artboard they were drawn on (`both-ways.ts`).
    if (n._own._art) return `<svg style="${esc([...s, `width:${n.width}px`, `height:${n.height}px`].join(';'))}" viewBox="0 0 ${n._own._art.join(' ')}">${(n.children as Any[]).map((v) => `<path d="${esc(v.vectorPaths.map((p: Any) => p.data).join(' '))}" fill="${color(v, shown(v.fills)[0])}" opacity="${v.opacity ?? 1}"/>`).join('')}</svg>`;
    const bound = (k: string): Any => (n.boundVariables?.[k] ? valueAt(n, n.boundVariables[k].id) : undefined);
    if (n._own?.zoomed) s.push(`zoom:${n._own.zoomed}`);
    // A shape's fill is its paths', drawn below, and no box behind them.
    const fills = n.type === 'VECTOR' && n.svg ? [] : shown(n.fills), layer = (p: Any): string => {
      if (!p.gradientStops) return `linear-gradient(${color(n, p)},${color(n, p)})`;
      const stops = p.gradientStops.map((g: Any) => `${color(n, g)} ${g.position * 100}%`).join(',');
      return p.type === 'GRADIENT_RADIAL' ? `radial-gradient(${stops})` : `linear-gradient(${p.gradientTransform ? Math.round(Math.atan2(p.gradientTransform[0][0], -p.gradientTransform[0][1]) * 180 / Math.PI) : 135}deg,${stops})`;
    };
    if (n.opacity !== undefined && n.opacity !== 1 && !n.boundVariables?.opacity) s.push(`opacity:${n.opacity}`);
    const cast = (n.effects as Any[] ?? []).filter((e) => e.visible !== false && /SHADOW/.test(e.type)).map((e) => `${e.type === 'INNER_SHADOW' ? 'inset ' : ''}${e.offset.x}px ${e.offset.y}px ${e.radius}px ${e.spread ?? 0}px ${color(n, { color: e.color })}`);
    if (n.boundVariables?.opacity) s.push(`opacity:${bound('opacity') / 100}`);
    if (fills.length) s.push(`background:${fills.map((p) => layer(p)).reverse().join(',')}`);
    const st = shown(n.strokes)[0];
    if (st) { const w = (k: string): number => Number(bound('strokeWeight') ?? n[k] ?? n.strokeWeight ?? 1); s.push(`--b:${color(n, st)}`); s.push(`border-style:${n.dashPattern?.length ? 'dashed' : 'solid'};border-color:${color(n, st)};border-width:${w('strokeTopWeight')}px ${w('strokeRightWeight')}px ${w('strokeBottomWeight')}px ${w('strokeLeftWeight')}px`); }
    if (cast.length) s.push(`box-shadow:${cast.join(',')}`);
    const r = n.boundVariables?.topLeftRadius ? valueAt(n, n.boundVariables.topLeftRadius.id) : n.cornerRadius;
    if (r) s.push(`border-radius:${r}px`);
    const hug = (axis: 'h' | 'v'): boolean => {
      const set = n[axis === 'h' ? 'layoutSizingHorizontal' : 'layoutSizingVertical'];
      return set ? set === 'HUG' : auto && n[(n.layoutMode === 'HORIZONTAL') === (axis === 'h') ? 'primaryAxisSizingMode' : 'counterAxisSizingMode'] === 'AUTO';
    };
    // A stroke inside takes no room in auto layout, so a frame's padding is counted from its edge.
    const B = (k: string): number => (st ? Number(n[k] ?? n.strokeWeight ?? 1) : 0);
    if (auto) s.push(`display:flex;flex-direction:${n.layoutMode === 'HORIZONTAL' ? 'row' : 'column'}`, `gap:${n.itemSpacing ?? 0}px`,
      ...(n.layoutWrap === 'WRAP' ? ['flex-wrap:wrap', `row-gap:${n.counterAxisSpacing ?? 0}px`] : []),
      `padding:${Math.max(0, (n.paddingTop ?? 0) - B('strokeTopWeight'))}px ${Math.max(0, (bound('paddingRight') ?? n.paddingRight ?? 0) - B('strokeRightWeight'))}px ${Math.max(0, (n.paddingBottom ?? 0) - B('strokeBottomWeight'))}px ${Math.max(0, (bound('paddingLeft') ?? n.paddingLeft ?? 0) - B('strokeLeftWeight'))}px`,
      `align-items:${{ CENTER: 'center', MAX: 'flex-end', BASELINE: 'baseline' }[String(n.counterAxisAlignItems)] ?? 'flex-start'}`,
      `justify-content:${{ CENTER: 'center', MAX: 'flex-end', SPACE_BETWEEN: 'space-between' }[String(n.primaryAxisAlignItems)] ?? 'flex-start'}`);
    if (n.around === undefined && !grows && !stretch && (!auto || !hug('h'))) s.push(`width:${bound('width') ?? n.width / (n._own?.zoomed ?? 1)}px`);
    if (n.around === undefined && !tall && (!auto || !hug('v'))) s.push(`height:${bound('height') ?? n.height / (n._own?.zoomed ?? 1)}px`);
    if (n.minHeight) s.push(`min-height:${n.minHeight}px`);
    if (n.minWidth) s.push(`min-width:${n.minWidth}px`);
    if (n.clipsContent && n.type !== 'COMPONENT_SET') s.push('overflow:hidden');
    // A drawn icon, in its own color.
    if (n.svg) return `<div${id(n)} style="${esc([...s, `color:${color(n, (n.svgInk ?? shown(n.fills))?.[0])}`].join(';'))}">${String(n.svg).replace('<svg', '<svg style="display:block;width:100%;height:100%"').replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="currentColor"')}</div>`;
    // An absolute child is placed from the padding box, which a CSS border moves in: put back.
    const kids = (n.children as Any[]).map((k) => draw(k, n)).join('');
    return `<div${id(n)} style="${esc(s.join(';'))}">${auto || !st ? kids : `<div style="position:absolute;left:${-B('strokeLeftWeight')}px;top:${-B('strokeTopWeight')}px">${kids}</div>`}</div>`;
  };
  return draw(top, null);
};
