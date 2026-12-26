/**
 * The token pages (#5983, spec in design pass 3): Color, Type, Space and size, Shape and Motion, each for the three brands
 * the site hosts (Q-DS10: Prism3, with a switch to Aurora and Harbor under the title). Drawn from `docs-data/tokens.mjs`,
 * which reads the engine's committed output, so a value, a ratio or a purpose here is the engine's; the pages' own words
 * are in `_page.html`.
 *
 * `PAGES` places every token a brand ships in one section of one page, by the start of its path, and a token it doesn't
 * place stops the build. A color role's "avoid when" isn't drawn: the approved row is a name, its purpose and its values.
 */
import { HOSTED } from './registry-hosted.mjs';
import { tokenPages } from './docs-data/tokens.mjs';
import { esc, partsOf, shell } from './docs-markdown.mjs';

/** Each page's sections: `[id, how its rows are drawn, the paths it holds]`. A path starts with one of them. */
const PAGES = {
  color: [
    ['palette', 'ramp', ['core.palette.']],
    ['text', 'swatch', ['color.text.', 'color.icon.']],
    ['surfaces', 'swatch', ['color.background.', 'color.foreground.']],
    ['borders', 'swatch', ['color.border.']],
    ['controls', 'swatch', ['color.interactive.', 'color.disabled.', 'color.field.', 'color.track']],
    ['over', 'swatch', ['color.scrim.', 'color.veil.', 'color.glass.']],
    ['inverse', 'swatch', ['color.inverse.']],
    ['gradients', 'gradient', ['gradient.']],
  ],
  type: [
    ['styles', 'type', ['type.']],
    ['faces', 'plain', ['core.font.family.', 'core.font.typeface.']],
    ['scale', 'plain', ['core.font.size.', 'core.font.weight', 'core.font.line-height', 'core.font.letter-spacing']],
  ],
  space: [
    ['space', 'bar', ['space.']],
    ['heights', 'height', ['size.']],
    ['parts', 'bar', ['control.size.', 'icon.size.']],
    ['layout', 'plain', ['grid.', 'breakpoint.', 'container.']],
    ['steps', 'bar', ['core.dimension.']],
  ],
  shape: [
    ['radius', 'radius', ['radius.']],
    ['widths', 'bar', ['border-width.', 'focus.ring.']],
    ['shadows', 'shadow', ['shadow.', 'elevation.']],
    ['effects', 'plain', ['blur.', 'opacity.']],
  ],
  motion: [
    ['presets', 'plain', ['motion.preset.']],
    ['durations', 'plain', ['motion.duration.', 'motion.duration-reduced.', 'motion.delay.', 'motion.stagger', 'motion.distance']],
    ['easings', 'plain', ['motion.easing-role.', 'motion.easing.']],
    ['springs', 'plain', ['motion.spring.', 'motion.spring-duration.', 'motion.spring-easing.']],
    ['steps', 'plain', ['motion.duration-ms.']],
  ],
};
/** `type.body.md.paragraph-spacing` and its like are lengths, not text styles. */
const isStyle = (r) => r.type === 'typography';

const brands = new Map(HOSTED.map((b) => {
  const data = tokenPages(b), at = new Map(data.rows.map((r) => [r.path, r]));
  const placed = data.rows.map((r) => [r, Object.values(PAGES).flat().filter(([, , paths]) => paths.some((p) => r.path.startsWith(p))).length]);
  const wrong = placed.filter(([, n]) => n !== 1).map(([r, n]) => `${r.path} (${n})`);
  if (wrong.length) throw new Error(`docs-tokens: PAGES places these ${b} tokens more or less than once: ${wrong.slice(0, 8).join(', ')}`);
  return [b, { ...data, at }];
}));

/** Where a Prism3 token is on the site: its row, or, for a palette step, its strip. */
export const tokenPage = (path) => {
  const [name] = Object.entries(PAGES).find(([, sections]) => sections.some(([, , paths]) => paths.some((p) => path.startsWith(p))));
  return `${tokenPath(name, 'prism3')}#${path.startsWith('core.palette.') ? 'palette' : path}`;
};

/** The page's address for a brand: Prism3's has the plain one. */
export const tokenPath = (name, brand) => `foundations/${name}${brand === 'prism3' ? '' : `-${brand}`}.html`;

const code = (s) => `<code>${esc(String(s))}</code>`;
/** What an alias names, without the brand's root: `{pds3.core.palette.neutral.950}` → `core.palette.neutral.950`. */
const aliasOf = (value) => (typeof value === 'string' ? /^\{[^.}]+\.([^}]+)\}$/.exec(value)?.[1] : undefined);
/** A value with every alias inside it followed. */
const solid = (brand, value) => {
  const to = aliasOf(value);
  if (to) return solid(brand, brand.at.get(to)?.values.light.value);
  if (Array.isArray(value)) return value.map((v) => solid(brand, v));
  return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, solid(brand, v)])) : value;
};
/** The engine's fallback faces for a family: the list on the typeface its alias ends at. */
const fallbacks = (brand, value) => {
  const at = brand.at.get(aliasOf(value));
  return at ? at.values.light.fallback ?? fallbacks(brand, at.values.light.value) : [];
};
const shadowCss = (layers) => [layers].flat().map((l) => `${l.inset ? 'inset ' : ''}${l.offsetX} ${l.offsetY} ${l.blur} ${l.spread} ${l.color}`).join(', ');
/** A value as a person writes it in CSS. */
const written = (type, v) => (type === 'transition' ? `${v.duration} cubic-bezier(${v.timingFunction.join(', ')}) ${v.delay}`
  : type === 'cubicBezier' ? `cubic-bezier(${v.join(', ')})` : type === 'shadow' ? shadowCss(v)
  : type === 'spring' ? Object.entries(v).map(([k, x]) => `${k} ${x}`).join(', ') : Array.isArray(v) ? v.join(', ') : String(v));

/** A token's name, with its purpose under it. The engine opens some purposes with the name again. A name is one long word,
 *  so it may break after a dot, as on a component's specs page; without that it runs under the swatch beside it.
 *  Where the engine says something else of a mode, such as a lower floor in dark, each sentence names its modes. */
const nameCell = (brand, r, word) => {
  const sentence = (text) => { const said = text.replace(/^`[^`]+` — /, ''); return esc(said[0].toUpperCase() + said.slice(1)).replace(/`([^`]+)`/g, '<code>$1</code>'); };
  const said = Map.groupBy(brand.modes.filter((m) => r.values[m]), (m) => r.values[m].words ?? r.words.description);
  const under = said.size < 2 ? `<small>${sentence(r.words.description)}</small>` : [...said].map(([text, modes]) => `<small>${modes.map((m) => word(`mode-${m}`)).join(', ')}: ${sentence(text)}</small>`).join('');
  return `${code(r.path).replace(/\./g, '.<wbr>')}${under}`;
};

/** A table of tokens. Each row's id is its token's path, which search lands on. */
const table = (cls, heads, rows) => `<div class="tw wrap ${cls}"><table><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr id="${/^<code>([^<]+)/.exec(r[0].replaceAll('<wbr>', ''))[1]}">${r.map((v, c) => (c ? `<td data-label="${heads[c]}"><div>${v}</div></td>` : `<td>${v}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

/** The page's color in a mode, which a see-through color, a text color or a border stands on where nothing else is named. */
const pageIn = (brand, mode) => brand.at.get('color.background.primary').values[mode].literal;
/** How a color role is shown: as text, as an edge, or as a fill. */
const kindOf = (path) => (/\.(text|icon|on-[\w-]+|caret|placeholder)(\.|$)/.test(path) ? 'ink' : /\.border(\.|$)/.test(path) ? 'edge' : 'fill');
const swatch = (brand, r, mode, word) => {
  const v = r.values[mode] ?? r.values.light, kind = kindOf(r.path), to = aliasOf(v.value);
  const under = v.against && (brand.at.get(`color.${v.against}`) ?? brand.at.get(`core.palette.${v.against}`));
  const ground = under ? (under.values[mode] ?? under.values.light).literal : pageIn(brand, mode);
  const paint = kind === 'ink' ? `background:${ground};color:${v.literal}` : kind === 'edge' ? `background:${ground};border-color:${v.literal}` : `background:linear-gradient(${v.literal},${v.literal}),${pageIn(brand, mode)}`;
  const step = to ? to.replace('core.palette.', '') : word('own');
  // Text and an edge are drawn on the color they were measured on. A fill isn't, so its cell says what that was.
  const measured = v.ratio ? `<small>${v.ratio}${kind === 'fill' && v.against !== 'background.primary' ? ` ${word('on')} ${esc(v.against)}` : ''}</small>` : '';
  return `<span class="sw ${kind}" style="${paint}" aria-hidden="true">${kind === 'ink' ? 'Aa' : ''}</span><span class="val">${code(v.literal)}<small>${esc(step)}</small>${measured}</span>`;
};

/** How each kind of section draws its rows. */
const DRAW = {
  /** The palette: a strip for each ramp, its steps named under it. */
  ramp: (brand, rows, word) => {
    const ramps = Map.groupBy(rows, (r) => (r.path.split('.').length > 3 ? r.path.split('.')[2] : 'single'));
    const inOrder = (list) => [...list].sort((a, b) => parseInt(a.path.split('.').pop(), 10) - parseInt(b.path.split('.').pop(), 10));
    return [...ramps].map(([name, list]) => {
      const steps = name === 'single' ? list : inOrder(list);
      return `<h3>${name === 'single' ? word('singles') : esc(name[0].toUpperCase() + name.slice(1).replace('-', ' '))}</h3><ul class="ramp">${steps.map((r) => `<li><span class="sw fill" style="background:linear-gradient(${r.values.light.literal},${r.values.light.literal}),${pageIn(brand, name === 'white-alpha' ? 'dark' : 'light')}" aria-hidden="true"></span>${esc(r.path.split('.').pop())}<small>${esc(r.values.light.literal)}</small></li>`).join('')}</ul>`;
    }).join('');
  },
  /** Color roles, one cell a mode. The larger families are headed by what they are part of. */
  swatch: (brand, rows, word) => [...Map.groupBy(rows, (r) => r.path.split('.').slice(1, r.path.split('.')[1] === 'inverse' ? 3 : 2).join('.'))].map(([family, list], _, all) =>
    `${all.length > 1 ? `<h3>${code(`color.${family}`)}</h3>` : ''}${table('roles', [word('col-role'), ...brand.modes.map((m) => word(`mode-${m}`))], list.map((r) => [nameCell(brand, r, word), ...brand.modes.map((m) => swatch(brand, r, m, word))]))}`).join(''),
  // A gradient's CSS is the engine's: its stops alone say neither its kind (linear or radial) nor the space it mixes in.
  gradient: (brand, rows, word) => table('shown', [word('col-token'), word('col-value'), word('col-shown')], rows.map((r) => { const v = r.values.light.css; return [nameCell(brand, r, word), code(v), `<span class="wide-sw" style="background:${esc(v)}" aria-hidden="true"></span>`]; })),
  type: (brand, rows, word) => {
    const styles = rows.filter(isStyle), lengths = rows.filter((r) => !isStyle(r));
    return `${table('styles', [word('col-style'), word('col-set'), word('col-shown')], styles.map((r) => {
      const v = solid(brand, r.values.light.value), px = parseFloat(v.fontSize) * (String(v.fontSize).endsWith('rem') ? 16 : 1);
      const face = [...[v.fontFamily].flat(), ...fallbacks(brand, r.values.light.value.fontFamily)].map((f) => (/\s/.test(f) ? `'${f}'` : f)).join(',');
      const css = `font:${v.fontStyle ?? 'normal'} ${v.fontWeight} ${Math.min(px, 48)}px/${v.lineHeight} ${face};letter-spacing:${typeof v.letterSpacing === 'number' ? `${v.letterSpacing}em` : v.letterSpacing}${v.textDecoration ? `;text-decoration:${v.textDecoration}` : ''}${v.textCase ? `;text-transform:${v.textCase}` : ''}`;
      return [nameCell(brand, r, word), `${esc([v.fontFamily].flat()[0])}<small>${px}px, ${word('weight')} ${v.fontWeight}, ${word('line')} ${v.lineHeight}, ${word('tracking')} ${typeof v.letterSpacing === 'number' ? `${v.letterSpacing}em` : esc(String(v.letterSpacing))}</small>`, `<span style="${esc(css)}">${word('sample')}</span>`];
    }))}${lengths.length ? `<h3>${word('type-lengths')}</h3>${DRAW.plain(brand, lengths, word)}` : ''}`;
  },
  plain: (brand, rows, word) => table('plain-rows', [word('col-token'), word('col-value')], rows.map((r) => [nameCell(brand, r, word), `${code(written(r.type, solid(brand, r.values.light.value)))}${aliasOf(r.values.light.value) ? `<small>${esc(aliasOf(r.values.light.value))}</small>` : ''}`])),
  bar: (brand, rows, word) => shown(brand, rows, word, (px) => `<span class="bar" style="width:${px}px" aria-hidden="true"></span>`),
  height: (brand, rows, word) => shown(brand, rows, word, (px) => `<span class="hbox" style="height:${px}px" aria-hidden="true"></span>`),
  radius: (brand, rows, word) => shown(brand, rows, word, (px) => `<span class="hbox corner" style="border-radius:${px}px" aria-hidden="true"></span>`),
  shadow: (brand, rows, word) => table('roles shades', [word('col-token'), ...brand.modes.map((m) => word(`mode-${m}`))], rows.map((r) => [nameCell(brand, r, word), ...brand.modes.map((m) => { const css = written('shadow', solid(brand, (r.values[m] ?? r.values.light).value)); return `<span class="shade" style="background:${pageIn(brand, m)}" aria-hidden="true"><span style="background:${brand.at.get('color.foreground.raised').values[m].literal};box-shadow:${css}"></span></span><small>${esc(css)}</small>`; })])),
};
/** A length, its value, and the length itself. */
const shown = (brand, rows, word, draw) => table('shown', [word('col-token'), word('col-value'), word('col-shown')], rows.map((r) => {
  const v = solid(brand, r.values.light.value);
  return [nameCell(brand, r, word), `<span class="num">${esc(String(v))}</span>`, parseFloat(v) > 0 || r.path.startsWith('radius.') ? draw(parseFloat(v)) : ''];
}));

/** A scale by size: the engine writes `space.100` before `space.025`. Any other group keeps the engine's order. */
const SCALES = ['space.', 'radius.', 'core.dimension.'];
const inSize = (brand, rows) => (SCALES.some((s) => rows.every((r) => r.path.startsWith(s))) ? [...rows].sort((x, y) => parseFloat(solid(brand, x.values.light.value)) - parseFloat(solid(brand, y.values.light.value))) : rows);

const draw = (name, b) => (docsDir) => {
  const part = partsOf(docsDir), word = (k, slots = {}) => part(`tokens-${k}`, slots), brand = brands.get(b);
  const at = tokenPath(name, b), label = (x) => x[0].toUpperCase() + x.slice(1);
  const sections = PAGES[name].map(([id, kind, paths]) => ({ id, rows: inSize(brand, brand.rows.filter((r) => paths.some((p) => r.path.startsWith(p)))), kind })).filter((s) => s.rows.length);
  const names = Object.keys(PAGES), i = names.indexOf(name);
  return shell(docsDir, {
    at, root: '../', current: tokenPath(name, 'prism3'),
    slots: () => {
      const links = sections.map((s) => `<a href="#${s.id}">${word(`${name}-${s.id}`)}</a>`);
      const switcher = HOSTED.map((x) => x).sort((x) => (x === 'prism3' ? -1 : 1)).map((x) => (x === b ? `<b aria-current="true">${label(x)}</b>` : `<a href="${tokenPath(name, x).split('/')[1]}">${label(x)}</a>`)).join(' ');
      const facts = `<ul class="facts"><li class="brands">${word('brand')} ${switcher}</li><li>${word('count')} <b>${sections.reduce((n, s) => n + s.rows.length, 0)}</b></li></ul>\n`;
      const drawn = sections.map((s) => `<section class="sec wide" aria-labelledby="${s.id}"><div class="sec-h"><h2 id="${s.id}">${word(`${name}-${s.id}`)}</h2><p class="sec-d">${word(`${name}-${s.id}-note`)}</p></div><div class="sec-b">${DRAW[s.kind](brand, s.rows, word)}</div></section>`);
      const using = `<section class="sec" aria-labelledby="using"><div class="sec-h"><h2 id="using">${word('using')}</h2><p class="sec-d">${word('using-note')}</p></div><div class="sec-b"><p>${word(`${name}-using`)}</p><pre tabindex="0"><code>${esc(word(`${name}-css`, { root: brand.root }).trim())}</code></pre></div></section>`;
      return {
        title: part('title', { text: `${word(`${name}-title`)}${b === 'prism3' ? '' : `, ${label(b)}`}` }),
        path: part('path-foundations', { root: '../', text: word(`${name}-title`) }),
        article: [part('head', { title: word(`${name}-title`), plain: '', lede: `<p class="lede">${word(`${name}-lede`)}</p>\n${facts}`, tabs: part('tabs', { links: `${links.join('')}<a href="#using">${word('using')}</a>` }), list: part('list', { links: [...links, `<a href="#using">${word('using')}</a>`].map((l) => `<li>${l}</li>`).join('') }) }), ...drawn, using].join('\n'),
        pager: part('pager', Object.fromEntries([['prev', names[i - 1]], ['next', names[i + 1]]].map(([k, n]) => [k, n ? part(k, { href: tokenPath(n, b).split('/')[1], text: word(`${n}-title`) }) : '']))),
        source: word('source', { brand: b }),
      };
    },
  });
};

/** Every token page, by its address below `/docs/`: `(docsDir) => html`. */
export const TOKEN_PAGES = Object.fromEntries(Object.keys(PAGES).flatMap((name) => HOSTED.map((b) => [tokenPath(name, b), draw(name, b)])));
