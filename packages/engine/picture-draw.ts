/**
 * Prism3 engine — A LAYOUT PLAN, DRAWN IN A BROWSER (#5484 round two, PR A).
 *
 * `drawPicture(node)` turns one resolved plan (`picture-plan.ts`) into markup, and `pictureVars(tree, mode)` gives the
 * brand's values for it. The markup names CSS custom properties and holds no brand value, so a brand or mode change
 * repaints a picture without drawing it again. The plugin's panel, the web Studio and the docs site all draw with it.
 *
 * PURE AND SMALL. No DOM, no `node:*`, and no import of a component definition, so a panel can bundle it.
 *
 * ONE RULE PER PLAN FIELD, and each says what the plugin's executor does with it (`apps/plugin/src/write-components.ts`):
 * auto layout is a flex box, a stroke is drawn inside the box, a lifted child is measured from its parent's outer edge.
 * No CSS border is used: a border moves the box absolute children are measured from, and a 1px box can't hold two.
 *
 * SAFE INSIDE A BUTTON. Every element is a `<span>` or an `<svg>`, nothing takes focus, and no `id` is written. The
 * picture has no name of its own: the caller hides it from assistive technology or labels it.
 */
import type { FigmaNodePlan } from './anatomy-figma';
import { TreeNode, at, numOf, remPxOf, subNode } from './tree';

/** One plan node with every nested component resolved into it. `ink` is the color its icon is drawn in: a variable's
 *  name, or a literal `#rrggbb` a provider fixes. Plain data, so it crosses the plugin's message channel. */
export type PictureNode = Omit<FigmaNodePlan, 'children' | 'type'> & {
  type: 'FRAME' | 'TEXT' | 'GLYPH';
  ink?: string;
  children: PictureNode[];
};

/** The custom property a Figma variable, text style or effect style is drawn from. */
export const pictureVar = (name: string): string => `--pv-${name.replace(/[^\w-]/g, '-')}`;
const v = (name: string): string => `var(${pictureVar(name)})`;
const type = (style: string, part = ''): string => `var(${pictureVar(`type/${style}`)}${part})`;

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FLEX = { MIN: 'flex-start', CENTER: 'center', MAX: 'flex-end', SPACE_BETWEEN: 'space-between', BASELINE: 'baseline' } as const;
const SIDES = ['Top', 'Right', 'Bottom', 'Left'] as const;
const CORNERS = ['topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius'] as const;

type Css = Record<string, string | undefined>;
const open = (tag: string, css: Css): string => {
  const s = Object.entries(css).filter(([, x]) => x !== undefined).map(([k, x]) => `${k}:${x}`).join(';');
  return `<${tag} style="${esc(s)}">`;
};
const span = (css: Css, inner: string): string => `${open('span', css)}${inner}</span>`;
const sum = (terms: string[]): string | undefined => (terms.length > 1 ? `calc(${terms.join(' + ')})` : terms[0]);

/** Four values as the shortest CSS list. */
const four = (x: string[]): string => (x.every((s) => s === x[0]) ? x[0]! : x.join(' '));

/** The width of the stroke on each side, or null where the node draws none. */
const strokeOf = (n: PictureNode): string[] | null => {
  if (!n.paints?.strokes && !n.literalPaints?.strokes) return null;
  return SIDES.map((s) => { const w = n.bound[`stroke${s}Weight`] ?? n.bound.strokeWeight; return w ? v(w) : '1px'; });
};

/** Is this child out of its parent's flow? */
const lifted = (c: PictureNode): boolean =>
  !!(c.pin || c.atNextStart || c.absoluteInset || c.absoluteCenter || c.cornerInset || c.footPin || c.glyphInset);

/** Where a child sits: its share of the flow, or its place out of it. */
const placed = (n: PictureNode, p: PictureNode | null): Css => {
  if (!p) return {};
  if (n.absoluteInset) {
    // The focus ring: outside its host on every side, clear of its own stroke, with the host's corners grown to match.
    const by = [v(n.absoluteInset), ...(n.absoluteStrokeInset ? [v(n.absoluteStrokeInset)] : [])];
    return {
      position: 'absolute', inset: `calc(-1 * (${by.join(' + ')}))`,
      'border-radius': four(CORNERS.map((c) => sum([p.bound[c] ? v(p.bound[c]!) : '0px', ...by])!)),
    };
  }
  if (n.pin) return { position: 'absolute', [n.pin.edge === 'MIN' ? 'left' : 'right']: `${n.pin.inset}px`, top: '50%', transform: 'translateY(-50%)' };
  if (n.absoluteCenter) return { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)' };
  if (n.cornerInset) return { position: 'absolute', right: v(n.cornerInset), bottom: v(n.cornerInset) };
  if (n.footPin) {
    const w = (n.footShare ?? 1) * 100;
    return { position: 'absolute', bottom: '0', left: `${(100 - w) / 2}%`, width: `${w}%` };
  }
  if (n.glyphInset) return { position: 'absolute', inset: `${((1 - n.glyphInset) / 2) * 100}%`, width: 'auto', height: 'auto' };
  if (n.atNextStart) return { position: 'absolute', left: '0', top: p.layoutMode === 'HORIZONTAL' && p.counterAxisAlignItems === 'CENTER' ? `calc((100% - ${v(n.bound.height!)}) / 2)` : '0' };
  // A grid's cell is as wide as its column, whatever width the component is built at (#2934).
  if (p.layoutMode === 'GRID') return { width: 'auto', 'min-width': '0' };
  // `min-width: 0` because Figma lets a filling child go below its content; a hugging one never shrinks.
  return {
    flex: n.layoutGrow ? '1 1 0' : 'none',
    ...(n.layoutGrow ? { [p.layoutMode === 'VERTICAL' ? 'min-height' : 'min-width']: '0' } : {}),
    ...(n.layoutAlign ? { 'align-self': 'stretch' } : {}),
  };
};

const paintsOf = (n: PictureNode): Css => {
  const fills = n.paints?.fills ? v(n.paints.fills) : undefined;
  const g = n.gradientFill;
  // A Figma gradient's first row is the direction its positions grow in, y down; a CSS angle is clockwise from up.
  const angle = g ? Math.round((Math.atan2(g.gradientTransform[0][0], -g.gradientTransform[0][1]) * 180) / Math.PI) : 0;
  const stroke = strokeOf(n);
  const even = stroke && stroke.every((s) => s === stroke[0]);
  const edge = n.literalPaints?.strokes ?? (n.paints?.strokes ? v(n.paints.strokes) : '');
  const shadows = [
    // One inset layer for an even edge; one for each side that has its own weight.
    ...(!stroke ? [] : even ? [`inset 0 0 0 ${stroke[0]} ${edge}`]
      : stroke.map((w, i) => `inset ${['0 ' + w, `calc(-1 * ${w}) 0`, `0 calc(-1 * ${w})`, w + ' 0'][i]} 0 0 ${edge}`)),
    ...(n.effectStyle ? [v(n.effectStyle)] : []),
  ];
  return {
    // Later literal fills paint over earlier ones, as they do in Figma's array; a CSS list paints its first on top.
    background: g ? `linear-gradient(${angle}deg,${g.stops.map((s) => `${v(s.variable)} ${s.position * 100}%`).join(',')})`
      : n.literalPaints?.fills?.length === 1 ? n.literalPaints.fills[0]
      : n.literalPaints?.fills ? [...n.literalPaints.fills].reverse().map((c) => `linear-gradient(${c},${c})`).join(',') : fills,
    'box-shadow': shadows.length ? shadows.join(',') : undefined,
  };
};

const sizeOf = (n: PictureNode, root: boolean): Css => {
  const w = n.bound.width ? v(n.bound.width) : n.placementWidth ? `${n.placementWidth}px` : n.glyphPx ? `${n.glyphPx}px` : undefined;
  const h = n.bound.height ? v(n.bound.height) : n.placementHeight ? `${n.placementHeight}px` : n.glyphPx ? `${n.glyphPx}px` : undefined;
  // A root built at a set size can be laid out smaller: a card sets `--pv-width` or `--pv-height`, and the type keeps its size.
  const upTo = (own: string | undefined, set: number | undefined, ref: string | undefined, cap: string): string | undefined =>
    root && own && (set || ref?.startsWith('container/')) ? `min(${own},var(${cap},${own}))` : own;
  return {
    width: upTo(w, n.placementWidth, n.bound.width, '--pv-width'),
    height: upTo(h, n.placementHeight, n.bound.height, '--pv-height'),
    'min-width': n.bound.minWidth ? v(n.bound.minWidth) : n.minWidth ? `${n.minWidth}px` : undefined,
    'min-height': n.bound.minHeight ? v(n.bound.minHeight) : n.minHeight ? `${n.minHeight}px` : undefined,
    'aspect-ratio': n.aspectRatio ? String(n.aspectRatio) : undefined,
    'border-radius': CORNERS.some((c) => n.bound[c]) ? four(CORNERS.map((c) => (n.bound[c] ? v(n.bound[c]!) : '0'))) : undefined,
    overflow: n.clipsContent ? 'hidden' : undefined,
    opacity: n.zeroOpacity ? '0' : undefined,
  };
};

const glyph = (n: PictureNode, css: Css): string => {
  const [vw, vh] = n.glyphViewBox ?? [24, 24];
  const sized = css.width || css.height || n.glyphInset;
  const inkOf = n.ink?.startsWith('#') ? n.ink : n.ink ? v(n.ink) : undefined;
  // The document's own ids go, but for the ones it points at itself: the page around a picture owns the rest.
  const svg = (n.glyphSvg ?? '').replace(/ id="([^"]+)"/g, (m, id: string) => (n.glyphSvg!.includes(`#${id})`) ? m : ''))
    .replace(/^<svg width="[^"]*" height="[^"]*"/, `<svg style="display:block;width:100%;height:100%${n.ink?.startsWith('#') ? `;fill:${n.ink}` : ''}"`);
  return span({
    ...css, display: css.display ?? 'block', color: inkOf,
    ...(sized ? { 'aspect-ratio': n.glyphInset || (css.width && css.height) ? undefined : `${vw}/${vh}` } : { width: `${vw}px`, height: `${vh}px` }),
  }, n.ink?.startsWith('#') ? svg.replace(/(<(?:path|rect|circle)[^>]*?) fill="[^"]*"/g, '$1') : svg);
};

const text = (n: PictureNode, css: Css): string => {
  const f = n.literalFont;
  const style = n.textStyle ?? '';
  const wraps = n.textAutoResize === 'HEIGHT' || n.layoutGrow || n.maxWidth;
  const link = /-link$/.test(style);
  const { background: _none, ...rest } = css;
  return span({
    display: 'block', ...rest,
    font: f?.sizeStyle ? type(f.sizeStyle) : f ? `${f.style === 'Medium' ? 500 : 400} ${f.size}px/${f.lineHeight}px "${f.family}","${f.fallback.family}",sans-serif` : type(style),
    // #5730: the size is the label style's; the face, its weight and the line height's proportion are the provider's.
    ...(f?.sizeStyle ? { 'font-family': `"${f.family}","${f.fallback.family}",sans-serif`, 'font-weight': f.style === 'Medium' ? '500' : '400', 'line-height': `calc(${f.lineHeight}/${f.size})` } : {}),
    'letter-spacing': f ? undefined : type(style, '-ls'),
    ...(link ? { 'text-decoration': type(style, '-td'), 'text-underline-offset': type(style, '-uo') } : {}),
    color: n.literalPaints?.fills?.[0] ?? (n.paints?.fills ? v(n.paints.fills) : undefined),
    'white-space': wraps ? 'pre-wrap' : 'pre',
    'max-width': n.maxWidth ? `${n.maxWidth}px` : undefined,
    'text-align': n.textAlignHorizontal?.toLowerCase(),
    'min-height': n.minLines ? `calc(${n.minLines} * ${type(style, '-lh')})` : undefined,
  }, esc(n.characters ?? ''));
};

/** The first text under a node: the line a glyph beside it centers on. */
const firstText = (n: PictureNode | undefined): PictureNode | undefined =>
  !n || n.type === 'TEXT' ? n : n.children.map(firstText).find(Boolean);
const named = (n: PictureNode, name: string): PictureNode | undefined =>
  n.children.find((c) => c.name === name) ?? n.children.flatMap((c) => c.children).find((c) => c.name === name);

const draw = (n: PictureNode, p: PictureNode | null, extra: Css = {}, above: ReadonlyMap<string, string> = new Map()): string => {
  const css: Css = { ...sizeOf(n, !p), ...paintsOf(n), ...placed(n, p), ...extra };
  if (n.type === 'TEXT') return text(n, css);
  if (n.type === 'GLYPH') return glyph(n, css);

  const stroke = strokeOf(n);
  const pad = SIDES.map((s, i) => {
    const key = `padding${s}` as const;
    const own = n.paddingPx?.[key] !== undefined ? `${n.paddingPx[key]}px` : n.bound[key] ? v(n.bound[key]!) : undefined;
    return sum([...(own ? [own] : []), ...(stroke && n.strokeInLayout ? [stroke[i]!] : [])]) ?? '0';
  });
  // The first-line pair: whichever of the glyph and the text's line is shorter is padded down by half the difference.
  const firstPad = new Map<string, string>();
  if (n.firstLine) {
    const t = firstText(named(n, n.firstLine.textCell));
    const line = t?.textStyle ? type(t.textStyle, '-lh') : undefined;
    if (!line) throw new Error(`picture: '${n.name}' centers a glyph on a line of '${n.firstLine.textCell}', which holds no text`);
    const half = (a: string, b: string): string => `max(0px,(${a} - ${b}) / 2)`;
    firstPad.set(n.firstLine.textCell, half(v(n.firstLine.glyph), line)).set(n.firstLine.glyphCell, half(line, v(n.firstLine.glyph)));
  }
  // The text cell may be a column down, so what this row worked out travels with its children until it is used.
  const pads = firstPad.size ? firstPad : above;
  // An overlap (#6509) is a negative margin: CSS refuses a negative gap.
  const overlapPx = n.paddingPx?.itemSpacing;
  const pull = (c: PictureNode): Css => (overlapPx && c !== n.children[0] ? { [n.layoutMode === 'HORIZONTAL' ? 'margin-left' : 'margin-top']: `${overlapPx}px` } : {});
  const kid = (c: PictureNode, extra: Css = {}): string => {
    const more = { ...pull(c), ...extra };
    const top = pads.get(c.name);
    return draw(c, n, top ? { ...more, 'padding-top': top } : more, top ? undefined : pads);
  };
  // A caret or a spinner is placed on a SIBLING's box, so it is drawn in a wrapper that takes that sibling's place.
  const over = new Map<PictureNode, PictureNode[]>();
  n.children.forEach((c, i) => {
    const on = c.atNextStart ? n.children.slice(i + 1).find((s) => !lifted(s)) : c.absoluteCenterOn ? n.children.find((s) => s.name === c.absoluteCenterOn) : undefined;
    if (on) over.set(on, [...(over.get(on) ?? []), c]);
  });
  const onSibling = new Set([...over.values()].flat());
  const inner = n.children.filter((c) => !onSibling.has(c)).map((c) => {
    const tops = over.get(c);
    return tops ? span({ position: 'relative', display: 'grid', ...placed(c, n) }, kid(c, { flex: undefined, 'align-self': undefined }) + tops.map((t) => kid(t)).join('')) : kid(c);
  }).join('');
  if (n.layoutMode === 'GRID')
    return span({ ...css, display: 'grid', 'grid-template-columns': `repeat(${n.gridColumns},minmax(0,1fr))`, 'column-gap': v(n.bound.gridColumnGap!), 'row-gap': v(n.bound.gridRowGap!) }, inner);
  const row = n.layoutMode === 'HORIZONTAL';
  const gap = n.bound.itemSpacing ? v(n.bound.itemSpacing) : undefined;
  const cross = n.bound.counterAxisSpacing ? v(n.bound.counterAxisSpacing) : undefined;
  return span({
    display: 'flex', 'box-sizing': 'border-box',
    ...(n.children.some(lifted) ? { position: 'relative' } : {}),
    ...(n.layoutMode ? {
      'flex-direction': row ? undefined : 'column',
      'justify-content': n.primaryAxisAlignItems === 'MIN' ? undefined : FLEX[n.primaryAxisAlignItems ?? 'MIN'],
      'align-items': FLEX[n.counterAxisAlignItems ?? 'MIN'],
      'flex-wrap': n.layoutWrap ? 'wrap' : undefined,
      gap: cross && cross !== gap ? (row ? `${cross} ${gap ?? '0'}` : `${gap ?? '0'} ${cross}`) : gap,
    } : {}),
    padding: pad.every((x) => x === '0') ? undefined : four(pad),
    ...css,
  }, inner);
};

/** One resolved plan, as markup. The caller sets `pictureVars`' values on the picture or on anything around it. */
export const drawPicture = (root: PictureNode): string =>
  // A picture shows the brand's own colors, so a Windows contrast theme leaves them alone.
  draw(root, null, { 'forced-color-adjust': 'none', 'text-align': 'left', 'pointer-events': 'none' });

/** Every custom property a drawn picture reads, but for the two a caller may set and none has to. */
export const pictureVarNames = (html: string): string[] =>
  [...new Set(html.match(/--pv-[\w-]+/g) ?? [])].filter((n) => n !== '--pv-width' && n !== '--pv-height').sort();

const aliasPath = (x: unknown): string | null => (typeof x === 'string' && /^\{.+\}$/.test(x) ? x.slice(1, -1) : null);

/** A node as one mode sees it: the mode's own value where it has one, at every step of the alias chain. */
const inMode = (tree: TreeNode, node: TreeNode, mode: string): TreeNode => {
  let cur = node;
  for (let i = 0; i < 12 && cur; i++) {
    const own = cur.$extensions?.prism3?.modes?.[mode]?.$value;
    const next = own === undefined ? cur : { ...cur, $value: own, $extensions: { prism3: { fallbackStack: cur.$extensions?.prism3?.fallbackStack } } };
    const path = aliasPath(next.$value);
    if (!path) return next;
    cur = at(tree, path);
  }
  throw new Error('picture: a token does not resolve');
};

const cssFamily = (tree: TreeNode, part: unknown, mode: string): string => {
  const f = inMode(tree, subNode(tree, part), mode);
  const names = [String(f.$value), ...((f.$extensions?.prism3?.fallbackStack as string[] | undefined) ?? [])];
  return names.map((x) => (/^-?[a-zA-Z][\w-]*$/.test(x) ? x : `"${x.replace(/["\\]/g, '')}"`)).join(',');
};

/**
 * The brand's values for its pictures, as custom properties: every color in `mode`, every size and radius, one `font`
 * shorthand for each type style with its line height, letter spacing and underline beside it, and every shadow.
 * `tree` is `buildTree(theme)`'s. `mode` is `light` or a mode the brand generates; one it doesn't is refused.
 */
export const pictureVars = (tree: TreeNode, mode = 'light'): Record<string, string> => {
  const rootKey = Object.keys(tree).find((k) => !k.startsWith('$'))!;
  const base = tree[rootKey];
  const out: Record<string, string> = {};
  let seen = mode === 'light';
  const walk = (n: TreeNode, path: string[]): void => {
    if (n?.$value === undefined) {
      for (const [k, c] of Object.entries(n ?? {})) if (!k.startsWith('$') && c && typeof c === 'object') walk(c, [...path, k]);
      return;
    }
    if (n.$extensions?.prism3?.modes?.[mode]) seen = true;
    const name = pictureVar(path.join('/'));
    const t = inMode(tree, n, mode);
    if (n.$type === 'color') out[name] = String(t.$value);
    else if (n.$type === 'dimension') out[name] = `${remPxOf(tree, t)}px`;
    else if (n.$type === 'shadow') {
      out[name] = (t.$value as { color: string; offsetX: string; offsetY: string; blur: string; spread: string; inset?: boolean }[])
        .map((s) => `${s.inset ? 'inset ' : ''}${s.offsetX} ${s.offsetY} ${s.blur} ${s.spread} ${aliasPath(s.color) ? inMode(tree, subNode(tree, s.color), mode).$value : s.color}`).join(',');
    } else if (n.$type === 'typography') {
      const y = t.$value;
      const num = (part: unknown): number => numOf(tree, inMode(tree, subNode(tree, part), mode));
      const px = remPxOf(tree, inMode(tree, subNode(tree, y.fontSize), mode)), line = num(y.lineHeight);
      out[name] = `${y.fontStyle === 'italic' ? 'italic ' : ''}${num(y.fontWeight)} ${px}px/${line} ${cssFamily(tree, y.fontFamily, mode)}`;
      out[`${name}-lh`] = `${Math.round(px * line * 1000) / 1000}px`;
      out[`${name}-ls`] = `${num(y.letterSpacing)}em`;
      if (y.textDecoration) {
        const u = base.core.font.underline ?? {};
        const part = (k: string): string => (u[k] ? `${numOf(tree, inMode(tree, u[k], mode))}em` : 'auto');
        out[`${name}-td`] = `underline ${part('thickness')}`;
        out[`${name}-uo`] = part('offset');
      }
    }
  };
  // `core` holds the primitives the rest point at; no picture reads one.
  for (const [k, c] of Object.entries(base)) if (k !== 'core' && !k.startsWith('$')) walk(c, [k]);
  // The page grid is one variable per name in Figma and one path per breakpoint here (#2934). A picture shows the desktop's.
  for (const [k, c] of Object.entries(base.grid?.lg ?? base.grid?.md ?? {})) walk(c as TreeNode, ['grid', k]);
  if (!seen) throw new Error(`picture: this brand has no '${mode}' mode`);
  return out;
};
