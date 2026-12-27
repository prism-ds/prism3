/**
 * Prism3 engine — WHAT AN INVENTED TOKEN NAME MEANT (#5995): the real token, or the few real tokens, a wrong name stands for.
 *
 * WHY BY MEANING, NOT SPELLING. The check used to answer with the closest spelling, which is often another meaning:
 * `text-link-rest` came back as `text-link-pressed`, and `space-4` as `space-0`. An agent swaps the name in and the check
 * then passes, so a wrong answer costs more than none. Here a name is read as words, each word as what it says about the
 * token (its kind, status, rank, state, size or number), and the answer is the token that says the same things.
 *
 * THE ANSWER IS ALWAYS REAL. Each family builds the paths its words describe and keeps the ones the tree holds, so a renamed
 * or missing token drops out and can't be suggested. ONE path is a `suggestion`. SEVERAL, equally likely, are
 * `alternatives`, and none is picked. A word this can't read (`purple`, `avatar`) means no answer, except under a real group,
 * whose own members are listed: `color.text.link.foo` lists the link's real states.
 *
 * `WORDS` below is this check's own reading of other systems' words. It is not the published redirect list of #5163, which
 * the owner holds (Q-C B): nothing emits it.
 *
 * PURE: no `node:*`, no I/O. `fixtures/wrong-token-names.json` holds the graded wrong names it is measured on.
 */
export type Suggestion = { suggestion?: string; alternatives?: string[] };

/** The most names an `alternatives` list holds. A longer list is no answer: look the role up instead. */
export const ALTERNATIVES_MAX = 8;

/** Another system's word → the word this one uses. Checked after a typo is corrected; a word absent here is read as itself. */
const WORDS: Readonly<Record<string, string>> = {
  // kinds of color
  bg: 'background', backgrounds: 'background', canvas: 'page', app: 'page', page: 'page', body: 'body', fg: 'foreground', surfaces: 'surface', layer: 'surface',
  texts: 'text', content: 'text', ink: 'text', copy: 'text', icons: 'icon', glyph: 'icon', borders: 'border', stroke: 'border', outline: 'border', edge: 'border',
  divider: 'divider', separator: 'divider', rule: 'divider', links: 'link', anchor: 'link', hyperlink: 'link',
  // statuses
  error: 'danger', critical: 'danger', negative: 'danger', invalid: 'danger', positive: 'success', caution: 'warning', warn: 'warning', attention: 'warning',
  informative: 'info', information: 'info', informational: 'info', delete: 'destructive',
  // ranks and strengths
  muted: 'secondary', variant: 'secondary', sunken: 'secondary', recessed: 'secondary', subdued: 'secondary', weak: 'secondary', quiet: 'secondary', low: 'secondary', soft: 'subtle', tint: 'subtle', light: 'subtle', faint: 'subtle', minimal: 'subtle',
  tinted: 'subtle', container: 'container', main: 'primary', base: 'default', normal: 'default', regular: 'default', standard: 'default', solid: 'solid', bolder: 'bold',
  // states
  hovered: 'hover', over: 'hover', active: 'pressed', press: 'pressed', down: 'pressed', idle: 'rest', resting: 'rest', enabled: 'rest', initial: 'rest',
  checked: 'selected', current: 'selected', focused: 'focus', focusring: 'focus', ring: 'focus', disable: 'disabled', inverted: 'inverse', reversed: 'inverse', reverse: 'inverse',
  // controls and places
  item: 'row', rows: 'row', btn: 'button', cta: 'button', action: 'interactive', actions: 'interactive', control: 'control', controls: 'control', input: 'field', inputs: 'field', textfield: 'field', form: 'field',
  accent: 'accent', dialog: 'raised', modal: 'raised', popover: 'raised', popup: 'raised', menu: 'raised', dropdown: 'raised', sheet: 'raised', drawer: 'raised', overlay: 'overlay', backdrop: 'overlay', blanket: 'overlay', scrim: 'overlay',
  // sizes
  extrasmall: 'xs', tiny: 'xs', small: 'sm', s: 'sm', medium: 'md', med: 'md', m: 'md', large: 'lg', l: 'lg', big: 'lg', extralarge: 'xl', huge: 'xl', xxl: '2xl', xxs: '2xs', xxxl: '3xl',
  // type
  heading: 'title', headings: 'title', headline: 'title', header: 'title', hero: 'display', paragraph: 'body', prose: 'body', helper: 'caption', footnote: 'caption', overline: 'eyebrow', kicker: 'eyebrow',
  mono: 'code', monospace: 'code', typography: 'type', semibold: 'emphasis', emphasized: 'emphasis', emphasised: 'emphasis', heavy: 'heavy', underlined: 'link', underline: 'link',
  // the other families
  spacing: 'space', spacer: 'space', gap: 'space', padding: 'space', margin: 'space', inset: 'space', gutter: 'space', stack: 'space', inline: 'inline', radii: 'radius', rounded: 'radius', rounding: 'radius', corner: 'radius', corners: 'radius',
  elevation: 'shadow', elevations: 'shadow', shadows: 'shadow', depth: 'shadow', breakpoints: 'breakpoint', screen: 'breakpoint', viewport: 'breakpoint', alpha: 'opacity',
  timing: 'duration', durations: 'duration', speed: 'duration', transition: 'motion', animation: 'motion', animate: 'motion', ease: 'easing', easings: 'easing', curve: 'easing', tracking: 'letterspacing', leading: 'lineheight',
};

/** What a color path is painted on: the text or icon, the edge, or the surface behind them. */
const kindOf = (path: string): 'ink' | 'edge' | 'surface' =>
  /\.(text|icon)(\.|$)|\.on-|\.(placeholder|caret)$/.test(path) ? 'ink' : /\.border(\.|$)/.test(path) ? 'edge' : 'surface';
/** THE RULE OVER EVERY COLOR ANSWER (#6083 review): it is painted on what the name says. A name that ends in `foreground`, or
 *  holds `text`, `icon` or `on`, is text or an icon; one that holds `border` is an edge; one that holds a word for a background is
 *  a surface. An answer of another kind is dropped, whatever word led to it: `card-foreground` answered with the card is text
 *  nobody can see, and the check then passes. */
const sameKind = (raw: readonly string[], w: ReadonlySet<string>, answers: string[]): string[] => {
  const ink = /^(foreground|fg)$/.test(raw[raw.length - 1] ?? '') || ['text', 'label', 'icon', 'on'].some((x) => w.has(x));
  const said = ink ? 'ink' : raw.some((x) => x !== 'outline' && WORDS[x] === 'border' || x === 'border') ? 'edge' : w.has('background') || (raw.includes('surface') && !raw.includes('outline')) ? 'surface' : undefined;
  return said === undefined ? answers : answers.filter((p) => kindOf(p) === said && !(w.has('icon') && /\.(placeholder|caret)$/.test(p)));
};

const SIZES = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'];
const STATUSES = ['success', 'warning', 'danger', 'info', 'brand'];
const RANKS = ['primary', 'secondary', 'tertiary'];
const STATES = ['rest', 'hover', 'pressed', 'focus', 'selected', 'visited', 'disabled'];
/** Words that say nothing the family hasn't: read, and dropped. */
const FILLER = new Set(['color', 'colors', 'colour', 'colours', 'token', 'tokens', 'default', 'value', 'px', 'rem', 'ms', 'system', 'sys', 'semantic', 'status', 'feedback', 'support', 'state', 'style', 'theme', 'ds', 'ref', 'level', 'step']);
/** Words this module reads that no token path and no `WORDS` key holds, so a typo of one is corrected and it is not itself "corrected". */
const EXTRA = ['card', 'raised', 'surface', 'pill', 'full', 'thin', 'button', 'semibold', 'strong', 'bold', 'accent', 'tablet', 'mobile', 'phone', 'desktop', 'wide', 'half', 'touch', 'target', 'minimum', 'height', 'width',
  'font', 'weight', 'line', 'letter', 'size', 'solid', 'visited', 'destructive', 'interactive', 'in', 'out', 'on', 'max', 'min', 'short', 'long', 'slow', 'quick', 'text', 'tooltip', 'toast', 'chart', 'purple', 'blue', 'green', 'red', 'yellow', 'orange', 'gray', 'grey', 'link'];

/** Optimal-string-alignment distance (a swap of two neighbors is one edit), for one word against another. */
const distance = (a: string, b: string): number => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    const sub = d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1);
    let v = Math.min(sub, d[i - 1]![j]! + 1, d[i]![j - 1]! + 1);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
    d[i]![j] = v;
  }
  return d[a.length]![b.length]!;
};
/** How many edits a typo may be: one in a word of 4 to 7 letters, two in a longer one, none in a shorter one. */
export const typoBound = (length: number): number => (length >= 8 ? 2 : length >= 4 ? 1 : 0);
/** The one word in `known` nearest to `word`, inside `typoBound`; undefined on a tie or when none is that close. */
export const nearestWord = (word: string, known: Iterable<string>): string | undefined => {
  let best: string[] = [], at = typoBound(word.length) + 1;
  for (const k of known) {
    if (Math.abs(k.length - word.length) >= at + 1 || k.length < 4) continue;
    const n = distance(word, k);
    if (n < at) { best = [k]; at = n; } else if (n === at && at <= typoBound(word.length)) best.push(k);
  }
  return best.length === 1 ? best[0] : undefined;
};

/** A name as raw lowercase words: split at `.`, `-`, `_` and camel case (`borderRadius`), a size such as `2xl` kept whole. */
export const wordsOfName = (name: string): string[] =>
  name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).flatMap((w) => /^\d+(px|ms|rem)$/.test(w) ? [w] : [w]);

/** The values the numeric families are read by: each path's length in px or time in ms, at the end of its alias chain. */
export type Numbers = ReadonlyMap<string, number>;

/** A suggester over one brand's real names. `paths` is what may be suggested; `numbers` gives a length or time where a path has one. */
export const suggester = (paths: ReadonlySet<string>, numbers: Numbers): ((name: string) => Suggestion) => {
  const list = [...paths];
  const groups = new Map<string, string[]>();
  for (const p of list) { const g = p.slice(0, p.lastIndexOf('.')); (groups.get(g) ?? groups.set(g, []).get(g)!).push(p); }
  const groupByName = new Map([...groups].map(([g, members]) => [g.replace(/\./g, '-'), members]));
  const known = new Set<string>([...list.flatMap((p) => p.split(/[.-]/)), ...Object.keys(WORDS), ...FILLER, ...EXTRA]);
  const intents = [...new Set(list.map((p) => /^color\.interactive\.([^.]+)\./.exec(p)?.[1]).filter((x): x is string => !!x))];
  const real = (xs: readonly string[]): string[] => [...new Set(xs)].filter((p) => paths.has(p));
  const answer = (xs: readonly string[]): Suggestion => {
    const r = real(xs);
    return r.length === 1 ? { suggestion: r[0]! } : r.length > 1 && r.length <= ALTERNATIVES_MAX ? { alternatives: r } : {};
  };
  const first = (...xs: string[]): string[] => real(xs).slice(0, 1);
  const inGroup = (g: string): string[] => groups.get(g) ?? [];

  /** The members of `group` whose length or time is `n`; with none, the nearest on each side. */
  const byNumber = (candidates: string[], n: number): string[] => {
    const at = candidates.filter((p) => numbers.has(p));
    const hit = at.filter((p) => numbers.get(p) === n);
    if (hit.length) return hit;
    const below = Math.max(...at.map((p) => numbers.get(p)!).filter((x) => x < n)), above = Math.min(...at.map((p) => numbers.get(p)!).filter((x) => x > n));
    return Number.isFinite(below) && Number.isFinite(above) ? at.filter((p) => numbers.get(p) === below || numbers.get(p) === above) : [];
  };

  const color = (w: Set<string>, unread: string[]): string[] => {
    const has = (...xs: string[]): boolean => xs.some((x) => w.has(x));
    const pale = has('subtle', 'container') || (has('secondary') && ['accent', ...STATUSES].some((x) => w.has(x)));   // `warning-muted` reads as `secondary`
    // An accent, or a pale primary, is the brand's color unless a control or a state says it is an action.
    const brandish = !has('interactive', 'button', ...STATES) && (has('accent') && !has('foreground') && w.size > 1 || pale && has('primary', 'accent') && (has('on') || !has('text', 'icon', 'border')));
    const status = STATUSES.find((s) => w.has(s)) ?? (brandish ? 'brand' : undefined);
    const rank = RANKS.find((r) => w.has(r));
    // Text has two tiers (#6693): a third or quieter one is `secondary`, the quietest that is still readable at body size.
    const inkRank = rank === 'tertiary' ? 'secondary' : rank;
    const inverse = has('inverse');
    const at = (p: string): string => (inverse && !p.startsWith('color.inverse.') ? `color.inverse.${p.slice('color.'.length)}` : p);
    const pick = (...xs: string[]): string[] => first(...xs.map(at));
    if (has('gradient')) return first(...(has('glow') ? ['gradient.glow'] : ['gradient.brand']));
    if (has('overlay') && !has('surface') && !status) return has('on', ...STATES) ? [] : first('color.scrim.default');
    // The focus ring, before any border or state: `border.focused`, `ring`, `focus-ring`.
    const kind = has('icon') ? 'icon' : has('text') && has('button', 'selected') ? 'text' : has('background') && has('button') ? 'background' : has('border', 'divider') ? 'border' : has('fill') ? 'fill' : has('background') ? 'background' : has('text', 'label') ? 'text' : has('surface', 'page', 'card', 'raised') ? 'surface' : has('foreground') ? 'foreground' : undefined;
    if (has('focus') && !has('fill', 'interactive', 'button', 'link', 'background', 'text', 'icon')) return pick('color.border.focus');
    if (has('placeholder')) return pick('color.field.placeholder');
    if (has('caret', 'cursor')) return pick('color.field.caret');
    if (has('disabled')) {
      if (has('on') || kind === 'foreground') return pick('color.disabled.on-fill');
      if (kind === undefined) return real(['fill', 'text', 'border', 'icon'].map((k) => at(`color.disabled.${k}`)));
      return pick(`color.disabled.${kind === 'background' || kind === 'surface' ? 'fill' : kind}`);
    }
    const state = STATES.find((s) => w.has(s)) ?? (has('bold') && has('link') ? 'pressed' : undefined);
    if (has('link')) return pick(`color.${kind === 'icon' ? 'icon' : 'text'}.link.${!state || state === 'rest' ? 'default' : state === 'focus' ? 'focused' : state}`);
    if (has('field')) {
      if (status) return pick(`color.${kind === 'text' ? 'text' : kind === 'icon' ? 'icon' : 'border'}.${status}`);
      if (kind === 'border') return pick(`color.field.border.${state ?? 'rest'}`);
      if (kind === 'background' || kind === 'fill' || kind === 'surface') return pick('color.field.fill');
      if (kind === 'text' || kind === 'foreground') return pick('color.text.primary');
      return kind === undefined ? real(['color.field.fill', 'color.field.border.rest'].map(at)) : [];
    }
    // An action: said outright, or a color with a state on it.
    const named = intents.find((i) => i !== 'primary' && w.has(i));
    const acts = has('interactive', 'button') || (state !== undefined && state !== 'rest') || has('fill') || named !== undefined;
    if (acts && !(status && status !== 'brand' && status !== 'danger')) {
      const intent = named ?? (status === 'danger' ? 'destructive' : has('secondary', 'tertiary', 'ghost', 'neutral') || (!has('primary', 'brand', 'accent') && (kind !== undefined || has('row')) && !(w.has('selected') && (kind === 'foreground' || has('on'))) && !has('interactive', 'button', 'fill')) ? 'neutral' : 'primary');
      if (!paths.has(`color.interactive.${intent}.fill.rest`)) return [];
      const base = `color.interactive.${intent}`, st = state === 'focus' ? 'focused' : state ?? 'rest';
      // The mark on a selected fill is its own color where a set has one (#5976): a button's label can't be read there.
      const ink = (i: string): string => { const own = at(`color.interactive.${i}.on-selected-fill`); return state === 'selected' && paths.has(own) ? own : at(`color.interactive.${i}.on-fill`); };
      // A bare state (`selected-foreground`) fits the solid fill and the quiet one, whose labels differ: both, with none picked.
      if ((has('on') || kind === 'foreground') && state !== undefined && !named && !status && !has('primary', 'secondary', 'tertiary', 'accent', 'interactive', 'button', 'fill', 'neutral', 'ghost', 'row')) return real([ink('primary'), ink('neutral')]);
      // The text on a selected row, whose fill is the quiet one.
      if ((has('on') || kind === 'foreground') && has('row') && !named) return pick('color.interactive.neutral.on-fill');
      // A label or icon ON the fill, as a foreground or an `on-` word says it.
      if (has('on') || kind === 'foreground' || (has('button') && kind === 'text' && !has('ghost', 'border'))) return first(ink(intent));
      if (kind === 'text' || kind === 'icon' || kind === 'border') {
        // `interactive.primary.text.rest` exists, and so does the label on a fill: only an outline or text control has the first.
        return pick(`${base}.${kind}.${st}`);
      }
      const plain = !has('interactive', 'button', 'fill') && intent === 'neutral';
      if (has('subtle', 'ghost', 'border') || plain) return pick(`${base}.subtle-fill.${st}`);
      return pick(`${base}.fill.${st}`);
    }
    if (status) {
      if (has('on') && pale) return pick(`color.${kind === 'icon' ? 'icon' : 'text'}.${status}`);
      if (has('on') || (has('solid') && (kind === 'text' || kind === 'icon'))) return kind === 'icon' ? pick(`color.icon.on-${status}`) : pick(`color.text.on-${status}`);
      if (kind === 'text' || kind === 'icon' || kind === 'border') return has('subtle') && kind !== 'border' ? pick(`color.${kind}.${status}`) : pick(`color.${kind}.${status}`);
      // shadcn's `warning-foreground` is the text ON the solid warning; others mean the warning-colored text. Only a pale word settles it.
      if (kind === 'foreground') return real([...(pale ? [] : [at(`color.text.on-${status}`)]), at(`color.text.${status}`)]);
      if (has('subtle', 'secondary', 'container')) return pick(`color.foreground.${status}-subtle`);
      if (has('solid', 'bold', 'strong')) return pick(`color.foreground.${status}`);
      if (kind === 'background' || kind === 'surface') return real([at(`color.foreground.${status}-subtle`), at(`color.foreground.${status}`)]);
      return real(['text', 'icon', 'border', 'foreground'].map((k) => at(`color.${k}.${status}`)));
    }
    // Material's `on-surface`, `on-background`: the text on a plain surface.
    if (has('on') && has('surface', 'card', 'raised', 'page', 'background')) return pick(`color.text.${inkRank ?? 'primary'}`);
    // A solid accent is the bold brand fill, so its text is that fill's, not a button's.
    const solid = has('solid', 'bold', 'strong') && has('accent');
    if (has('on')) return has('primary', 'accent') ? pick(kind === 'icon' ? 'color.icon.on-brand' : solid ? 'color.text.on-brand' : 'color.interactive.primary.on-fill') : [];
    if (has('raised', 'overlay')) return kind === 'text' || kind === 'foreground' ? pick('color.text.primary') : pick(kind === 'border' ? 'color.border.primary' : 'color.foreground.raised');
    // A quiet surface under quiet text (`surface.muted`, `card.muted`) is the page's second color, as shadcn's `muted` is here: secondary text reads
    // on it, and not on the second card surface in light (#6691).
    if (rank === 'secondary' && (kind === 'surface' || kind === 'background') && has('surface', 'card')) return pick('color.background.secondary', 'color.foreground.secondary');
    if (has('card')) return kind === 'text' || kind === 'foreground' ? pick('color.text.primary') : pick(kind === 'border' ? 'color.border.primary' : `color.foreground.${rank ?? 'primary'}`);
    if (has('page', 'body') && kind !== 'text') return pick(`color.background.${rank ?? 'primary'}`);
    if (has('divider')) return rank ? pick(`color.border.${rank}`) : has('subtle') ? pick('color.border.primary') : has('strong', 'bold') ? pick('color.border.secondary') : real([at('color.border.primary'), at('color.border.secondary')]);
    if (kind === 'text') return pick(`color.text.${inkRank ?? (has('subtle', 'subtlest') ? 'secondary' : 'primary')}`);
    if (kind === 'icon') return pick(`color.${kind}.${rank ?? (has('subtle') ? 'secondary' : has('subtlest', 'disabled') ? 'tertiary' : 'primary')}`);
    if (kind === 'border') return has('strong', 'bold', 'heavy') ? pick('color.border.tertiary') : pick(`color.border.${has('subtle') ? 'primary' : rank ?? 'primary'}`);
    if (kind === 'background') return has('surface') ? pick(`color.foreground.${rank ?? 'primary'}`) : pick(`color.background.${rank ?? (has('subtle') ? 'secondary' : 'primary')}`);
    if (kind === 'surface') return pick(`color.foreground.${rank ?? (has('subtle') ? 'secondary' : 'primary')}`);
    if (kind === 'foreground') {
      // Elsewhere `foreground` is the text color; here it is a surface. With a rank that surface has, the name would be real.
      // #6356: `accent.solid` is the brand's fill, not the button's, so the text on it is the brand's. The button's label is
      // picked to be read on the button, and can fall under its floor on `foreground.brand`.
      if (has('accent') && has('solid', 'bold', 'strong')) return pick('color.text.on-brand');
      if (has('primary', 'accent')) return pick('color.interactive.primary.on-fill');
      // `tertiary-foreground` is the text on a third step, too deep for quiet text; `fg.tertiary` is a third text. The words don't say which.
      if (rank === 'tertiary') return real([at('color.text.secondary'), at('color.text.primary')]);
      return pick(`color.text.${rank ?? (has('subtle') ? 'secondary' : 'primary')}`);
    }
    // `color.primary`, alone: the brand's action color.
    if (unread.length === 0 && has('primary', 'accent')) return pick('color.interactive.primary.fill.rest');
    return [];
  };

  const type = (w: Set<string>): string[] => {
    const has = (...xs: string[]): boolean => xs.some((x) => w.has(x));
    const group = ['display', 'title', 'body', 'label', 'caption', 'eyebrow', 'code'].find((g) => w.has(g)) ?? (has('button', 'field') ? 'label' : has('text') ? 'body' : undefined);
    if (!group) return [];
    const size = SIZES.find((s) => w.has(s)) ?? (group === 'code' ? 'inline' : 'md');
    const members = inGroup(`type.${group}.${size}`).map((p) => p.slice(p.lastIndexOf('.') + 1)).filter((x) => x !== 'line-box');
    const weight = has('emphasis') ? ['emphasis', 'strong', 'max'] : has('bold', 'strong', 'heavy', 'max') ? ['strong', 'max', 'emphasis'] : ['default', 'max', 'strong', 'emphasis'];
    const cut = weight.find((x) => members.includes(x));
    return cut === undefined ? [] : first(`type.${group}.${size}.${cut}${has('italic') ? '-italic' : ''}${has('link') ? '-link' : ''}`);
  };

  /** What each family can read beyond a size and a number. A word outside its list means no answer: a corner for a `card` or
   *  padding for a `section` is that component's or layout's own choice, and a guess here would look like a rule. */
  const FAMILY_WORDS: Record<string, string[]> = {
    space: ['space', 'x', 'y', 'inline', 'block', 'top', 'bottom', 'left', 'right', 'size'], radius: ['radius', 'border', 'full', 'pill', 'round', 'circle', 'none', 'size'],
    borderwidth: ['border', 'width', 'focus', 'thin', 'thick', 'heavy', 'hairline', 'none', 'size'], iconsize: ['icon', 'size', 'width', 'height'], size: ['size', 'control', 'button', 'field', 'height', 'minimum', 'min', 'touch', 'target', 'hit', 'area'],
    shadow: ['shadow', 'card', 'raised', 'box', 'drop', 'overlay', 'inset'], blur: ['blur', 'overlay', 'glass', 'background'], breakpoint: ['breakpoint', 'min', 'max', 'width', 'tablet', 'mobile', 'phone', 'desktop', 'laptop', 'wide'],
    container: ['container', 'max', 'min', 'width', 'text', 'page', 'narrow', 'wide', 'layout', 'body', 'size'], opacity: ['opacity', 'half', 'full', 'none'],
    duration: ['duration', 'motion', 'fast', 'slow', 'instant', 'moderate', 'short', 'long', 'quick', 'slower', 'faster', 'longer'], easing: ['easing', 'motion', 'in', 'out', 'enter', 'exit', 'linear', 'emphasis', 'accelerate', 'decelerate', 'expressive', 'calm', 'function', 'cubic', 'bezier'],
    type: ['type', 'font', 'text', 'display', 'title', 'body', 'label', 'caption', 'eyebrow', 'code', 'button', 'field', 'emphasis', 'strong', 'bold', 'heavy', 'max', 'italic', 'link', 'inline', 'size', 'primary'],
    fontpart: ['font', 'type', 'text', 'weight', 'line', 'height', 'letter', 'space', 'size', 'family', 'bold', 'strong', 'emphasis', 'heavy', 'subtle', 'body', 'title', 'label', 'caption', 'display', 'code', 'lineheight', 'letterspacing', 'tight', 'wide', 'snug', 'relaxed', 'loose', 'max', 'tighter', 'wider'],
    color: ['gradient', 'glow', 'overlay', 'icon', 'border', 'divider', 'fill', 'background', 'text', 'label', 'surface', 'page', 'card', 'raised', 'foreground', 'placeholder', 'caret', 'cursor', 'on', 'bold', 'link', 'field', 'interactive', 'button', 'neutral', 'accent', 'ghost', 'destructive',
      'subtle', 'container', 'solid', 'strong', 'heavy', 'body', 'inverse', 'subtlest', 'control', 'row', ...STATUSES, ...RANKS, ...STATES, ...intents],
  };

  const read = (name: string): string[] => {
    // `extra-small`, `x-large`: two parts, one size.
    const raw = wordsOfName(name).join('-').replace(/\b(?:e?xtra|x)-(small|large)\b/g, (_, z: string) => (z === 'small' ? 'xs' : 'xl')).split('-').filter(Boolean);
    const words = raw.map((r) => {
      const fixed = known.has(r) || /\d/.test(r) ? r : nearestWord(r, known) ?? r;
      return WORDS[fixed] ?? fixed;
    });
    const w = new Set(words);
    const has = (...xs: string[]): boolean => xs.some((x) => w.has(x));
    const numeric = words.map((x) => /^(\d+)(px|ms)?$/.exec(x)).find(Boolean);
    const n = numeric ? Number(numeric[1]) : undefined, unit = numeric?.[2];
    // Two numbers (`space-0-5`), or one with a leading zero (`spacing-05`), are another system's scale, which this can't read.
    if (words.filter((x) => /^\d/.test(x) && !SIZES.includes(x)).length > 1 || words.some((x) => /^0\d$/.test(x))) return [];
    const size = SIZES.find((s) => w.has(s));
    const unread = (family: string): string[] => words.filter((x) => !FILLER.has(x) && !FAMILY_WORDS[family]!.includes(x) && !SIZES.includes(x) && !/^\d+(px|ms)?$/.test(x));
    /** One family's answer, or nothing when the name holds a word that family can't read. */
    const only = (family: string, get: () => string[]): string[] => (unread(family).length ? [] : get());

    if (has('radius')) return only('radius', () => {
      const all = inGroup('radius');
      if (has('full', 'pill', 'round', 'circle')) return real(['radius.round', 'radius.capsule']);
      if (has('none') || n === 0) return first('radius.none');
      if (n !== undefined) return byNumber(all.filter((p) => !/round|capsule|hairline/.test(p)), n);
      return first(`radius.${size ?? 'md'}`);
    });
    if (has('gradient')) return unread('color').length ? [] : color(w, []);
    if (has('border') && has('width', 'thin', 'thick', 'hairline') && !has('color')) return only('borderwidth', () => {
      if (has('focus')) return first('focus.ring.width');
      if (n !== undefined) return byNumber(inGroup('border-width'), n);
      if (has('none')) return first('border-width.none');
      return has('heavy') || size === 'lg' ? first('border-width.heavy') : has('thick') || size === 'md' ? first('border-width.thick') : has('thin', 'hairline', 'default') || size === 'sm' || (w.size === 2) ? first('border-width.hairline') : [];
    });
    if (has('icon') && has('size') || (has('icon') && (size !== undefined || n !== undefined) && !has('color'))) return only('iconsize', () => (n !== undefined ? byNumber(inGroup('icon.size'), n) : first(`icon.size.${size ?? 'md'}`)));
    if (has('font', 'type', 'lineheight', 'letterspacing') && (has('weight', 'lineheight', 'letterspacing', 'family') || (has('font') && has('size')) || (has('line') && has('height')) || (has('letter') && has('space')))
      || has('lineheight', 'letterspacing') || (has('line') && has('height')) || (has('letter') && has('space'))) return only('fontpart', () => {
      const group = ['display', 'title', 'body', 'label', 'caption', 'eyebrow', 'code'].find((g) => w.has(g));
      if (has('family')) return group ? first(`core.font.family.${group}`) : [];
      if (has('weight')) return first(...((n ?? (has('bold') ? 700 : undefined)) === undefined ? [] : inGroup('core.font.weight-role').filter((p) => numbers.get(p) === (n ?? 700))), ...(n !== undefined ? [`core.font.weight.${n}`] : []),
        `core.font.weight-role.${has('bold', 'strong', 'heavy') ? 'strong' : has('emphasis', 'md') ? 'emphasis' : has('subtle') ? 'subtle' : has('max') ? 'max' : 'default'}`);
      // A size, a line height or a tracking belongs to a text style, which carries all three together.
      if (group) return type(w);
      if (has('lineheight') || has('line')) return first(...['tight', 'snug', 'relaxed', 'loose'].filter((x) => w.has(x)).map((x) => `core.font.line-height-role.${x}`), ...(w.has('default') ? ['core.font.line-height-role.normal'] : []));
      if (has('letterspacing', 'letter')) return first(...['tighter', 'tight', 'snug', 'wide', 'wider'].filter((x) => w.has(x)).map((x) => `core.font.letter-spacing-role.${x}`), ...(w.has('default') ? ['core.font.letter-spacing-role.normal'] : []));
      if (n !== undefined) return first(`core.font.size.${n}`);
      return size ? first(`type.body.${size}.default`) : [];
    });
    if (has('space')) return only('space', () => {
      const all = inGroup('space');
      if (n !== undefined) {
        const step = all.filter((p) => p.endsWith(`.${n}`));
        if (step.length && !unit) return step;
        // A number past 100 in a step of 50 is a step name that isn't there: its neighbors by name.
        if (!unit && n >= 100 && n % 25 === 0) {
          const by = all.map((p) => [p, Number(p.slice(6))] as const);
          const lo = Math.max(...by.map((x) => x[1]).filter((x) => x < n)), hi = Math.min(...by.map((x) => x[1]).filter((x) => x > n));
          return by.filter((x) => x[1] === lo || x[1] === hi).map((x) => x[0]);
        }
        const exact = all.filter((p) => numbers.get(p) === n);
        return exact.length ? exact : step.length ? step : byNumber(all, n);
      }
      if (has('none')) return first('space.0');
      // The space scale has no size names. Two steps, not one: a name such as `md` doesn't say which.
      const px: Record<string, number[]> = { '2xs': [2, 4], xs: [4, 8], sm: [8, 12], md: [16, 20], lg: [24, 32], xl: [32, 40], '2xl': [48, 56], '3xl': [64, 72] };
      return size ? all.filter((p) => px[size]!.includes(numbers.get(p) ?? -1)) : [];
    });
    if (has('shadow')) return has('color') ? [] : only('shadow', () => first(`shadow.${has('inset') ? 'inset' : size ?? (n !== undefined ? SIZES.slice(1)[n - 1] ?? 'none' : has('raised') ? 'lg' : has('card') ? 'sm' : 'md')}`));
    if (has('blur')) return only('blur', () => (has('glass') || size || n !== undefined || w.size === 1 ? inGroup('blur') : []));
    if (has('breakpoint')) return only('breakpoint', () => (n !== undefined ? byNumber(inGroup('breakpoint'), n) : first(`breakpoint.${size ?? (has('mobile', 'phone') ? 'sm' : has('tablet') ? 'md' : has('desktop', 'laptop') ? 'lg' : has('wide') ? 'xl' : 'none')}`)));
    if (has('opacity')) return only('opacity', () => first(`opacity.${has('half') ? 50 : has('none') ? 0 : has('full') ? 100 : n ?? 'none'}`));
    if (has('container') && !has('background', 'color', 'foreground', ...STATUSES) || (has('max') && has('width'))) return only('container', () => first(`container.${size === 'xs' || size === 'sm' || has('narrow', 'text', 'body') ? 'narrow' : 'max'}`));
    if (has('duration') || (has('motion') && (n !== undefined || has('fast', 'slow', 'instant', 'quick', 'short', 'long', 'moderate')))) return only('duration', () => {
      const all = inGroup('motion.duration').filter((p) => !/spin|sweep/.test(p));
      if (n !== undefined) return byNumber(all, n);
      const word = has('instant') ? 'instant' : has('fast', 'quick', 'short', 'faster') || size === 'sm' || size === 'xs' ? 'fast' : has('slower') ? 'slower' : has('slow') || size === 'lg' ? 'slow' : has('longer') ? 'longer' : has('long') ? 'long' : has('moderate') ? 'moderate' : 'normal';
      return first(`motion.duration.${word}`);
    });
    if (has('easing')) return only('easing', () => {
      const both = (curve: string, role: string): string[] => real([`motion.easing-role.${role}`, `motion.easing.${curve}`]);
      if (has('in') && has('out')) return both('standard', 'default');
      if (has('out', 'enter', 'decelerate')) return both('decelerate', 'enter');
      if (has('in', 'exit', 'accelerate')) return both('accelerate', 'exit');
      if (has('linear')) return first('motion.easing.linear');
      if (has('emphasis', 'expressive')) return both('expressive', 'emphasized');
      return has('calm') ? first('motion.easing.calm') : both('standard', 'default');
    });
    if (has('type', 'font') || (!has('color') && !has('background', 'foreground', 'border', 'icon', 'fill', ...STATUSES, ...RANKS, ...STATES.filter((s) => s !== 'focus'))
      && has('display', 'title', 'body', 'label', 'caption', 'eyebrow', 'code', 'text') && (size !== undefined || has('bold', 'strong', 'emphasis')))) return only('type', () => type(w));
    if (has('size', 'height', 'touch') || (has('control', 'button', 'field') && (size !== undefined || n !== undefined))) return only('size', () => {
      const heights = list.filter((p) => /^size\.[^.]+\.(height|min-height)$/.test(p));
      return n !== undefined ? byNumber(heights, n) : has('touch', 'target') ? heights.filter((p) => p.endsWith('min-height')) : first(`size.${size ?? 'md'}.height`);
    });
    const left = unread('color').concat(size !== undefined || n !== undefined ? ['size'] : []);
    // shadcn's `card-foreground`, `popover-foreground`: the text on that surface, never the surface.
    if (/^(foreground|fg)$/.test(raw[raw.length - 1] ?? '') && ['card', 'raised', 'surface'].some((s) => w.has(s)) && !STATUSES.some((s) => w.has(s))) return first(`color.${w.has('inverse') ? 'inverse.' : ''}text.primary`);
    // `text.light` is as likely to mean text on a dark surface as a quieter one, and two states at once name no one token.
    if (raw.includes('light') && has('text', 'icon') && !STATUSES.some((s) => w.has(s))) return [];
    if (STATES.filter((s) => s !== 'rest' && w.has(s)).length > 1) return [];
    // Material's `outline` is an edge that has to be seen, and its `outline-variant` a decorative one. `secondary-foreground` and
    // `accent-foreground` are shadcn's text on a quiet fill, and answer as Prism3's own shadcn export sets them (`projections/shadcn.ts`).
    const plain = raw.filter((x) => x !== 'color').join('-');
    if (plain === 'outline') return first('color.border.tertiary');
    if (plain === 'outline-variant') return first('color.border.primary');
    if (/^(secondary|accent)-(foreground|fg)$/.test(plain)) return first('color.interactive.neutral.on-fill');
    if (raw.includes('tint') && w.has('surface')) return [];
    return left.length ? [] : sameKind(raw, w, color(w, left));
  };

  return (name) => {
    const got = answer(read(name));
    if (got.suggestion !== undefined || got.alternatives) return got;
    // Everything but the last part is real: that group's own members, so the reader sees the states it has.
    const parts = name.split(/[.-]/);
    const members = parts.length > 2 ? groupByName.get(parts.slice(0, -1).join('-')) ?? [] : [];
    const raw = wordsOfName(name);
    // `background.text` is not one more background: the rule over every color answer holds here too.
    return answer(parts[0] === 'color' ? sameKind(raw, new Set(raw.map((r) => WORDS[r] ?? r)), members) : members);
  };
};
