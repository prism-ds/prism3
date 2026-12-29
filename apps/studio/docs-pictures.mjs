/**
 * The pictures on the component pages (#5983, Q-DS2): each component set drawn from the layout plan the plugin builds it
 * from, in the Prism3 example brand. The drawing is the engine's `drawPicture` (#6412), the function Studio's Components
 * page uses, so there is one. A page shows every value of every axis the Figma set has, and its inverse surface on the
 * inverse ground.
 *
 * The markup names CSS properties and no value; `picturesCss()` gives them, for light and for dark, in one file every page
 * shares. The site build is plain Node and the engine is TypeScript, so the few functions it needs are bundled here, in
 * memory, when this module loads.
 */
import { buildSync } from 'esbuild';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bareMark, lostOn } from './docs-grounds.mjs';
import { esc } from './docs-markdown.mjs';

const here = dirname(fileURLToPath(import.meta.url));
/** What to bundle, for the build below and for `vercel-ignore-check.mjs`, which lists what goes into it. */
export const pictureBundle = { entryPoints: [resolve(here, 'docs-pictures-entry.ts')], bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' };
/** The brand's own brief, read as the engine reads it. */
export const PICTURE_BRAND = resolve(here, '../../packages/engine/examples/prism3.design.md');

const code = buildSync({ ...pictureBundle, write: false }).outputFiles[0].text;
const engine = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const { input } = engine.parseDesignMd(readFileSync(PICTURE_BRAND, 'utf8'));
const theme = engine.brandTheme(input);
const source = engine.pictureSource(engine.brandMaterializer(input, theme));

const used = new Set();
let drawings = 0;
/** One member. A value the set has only beside another, such as a flush button, which is a text button, is drawn on the
 *  first member that has both. Where the set's usual member doesn't have the value, one that isn't a bare provider mark
 *  comes first: Shop Pay has no black button, and is shown as its purple one, not as the mark alone (#6625 question 3). */
const memberOf = (id, coord) => {
  const exact = source.member(id, coord);
  if (exact) return exact;
  let first = null;
  for (const at of Object.entries(source.axes(id)).filter(([a]) => !(a in coord)).flatMap(([a, values]) => values.map((v) => ({ ...coord, [a]: v })))) {
    const node = source.member(id, at);
    if (node && !bareMark(node)) return node;
    first ??= node;
  }
  return first;
};

/** A drawing on one stage: its markup, and in which themes its mark is lost on that stage's ground. */
const picture = (id, coord, stageName = 'pale') => {
  const node = memberOf(id, coord);
  if (!node) return { html: '' };
  let html = engine.drawPicture(node);
  for (const name of engine.pictureVarNames(html)) used.add(name);
  // A provider's mark names its gradients, and a page draws a mark more than once: each drawing gets names of its own.
  const n = ++drawings;
  html = html.replace(/ id="([^"]+)"/g, ` id="$1-${n}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${n})`);
  return { html, lost: lostOn(node, stageName) };
};

/** Sets built to cover a page, drawn as a small piece of one. */
const COVERS = { scrim: ' small', veil: ' small', image: ' photo' };
/** Marks a provider draws for a light ground and for a dark one, under one axis: both grounds show all of them. */
const BOTH_GROUNDS = ['provider-logo'];

const cap = (s) => s[0].toUpperCase() + s.slice(1);
/** A stage: the examples side by side, each with its value under it. The picture is hidden from a screen reader, which gets the words.
 *
 *  A mark lost on the stage's ground in a theme (`lostOn`) is not drawn on it there: `no-light`, `no-dark`, which
 *  `docs.css` hides. Where the other ground's stage isn't on the page to show it, `move` is off and the drawing stays, on a
 *  patch of the other ground: `flip-light`, `flip-dark`. */
const stage = (cells, { inverse = false, move = false, small = '', label, note = '' }) => {
  const drawn = cells.filter(([{ html }]) => html);
  const classes = ({ lost }) => {
    const list = ['light', 'dark'].filter((t) => lost[t]).map((t) => `${move ? 'no' : 'flip'}-${t}`);
    // A patch is the inverse ground's color, so it would not help a drawing already on that ground.
    if (inverse && !move && list.length) throw new Error(`docs-pictures: ${label} draws a mark that is lost on the inverse stage, with no other stage to take it`);
    return list.length ? ` class="${list.join(' ')}"` : '';
  };
  return drawn.length ? `<ul class="stage${inverse ? ' inverse' : ''}${drawn.length > 12 ? ' many' : ''}${small}" aria-label="${esc(label)}">${drawn.map(([pic, value]) => `<li${classes(pic)}><span class="pic" aria-hidden="true">${pic.html}</span><span>${value}${note}</span></li>`).join('')}</ul>` : '';
};

/** The Examples section's HTML for one component: the axis that makes it what it is first, on the pale ground and on the
 *  inverse one where the set has it, then each other axis under its name. */
export const examples = (id, name, word) => {
  drawings = 0;
  const axes = Object.entries(source.axes(id));
  const small = COVERS[id] ?? '', both = BOTH_GROUNDS.includes(id);
  const inverse = axes.some(([a, values]) => a === 'surface' && values.includes('inverse'));
  const rest = axes.filter(([a]) => a !== 'surface');
  const lead = rest.find(([a, values]) => !['size', 'state'].includes(a) && values.join() !== 'false,true');
  /** A value as a reader meets it: the last part of a path, and a slot that is on or off in words. */
  const say = (a, values, v) => (values.join() === 'false,true' ? word(v === 'true' ? 'with' : 'without') : esc(both ? v.replace('/', ' / ') : v.split('/').pop()));
  const row = ([a, values], coord = {}, stageName) => values.map((v) => [picture(id, { ...coord, [a]: v }, stageName), say(a, values, v)]);
  const first = lead ? (coord, stageName) => row(lead, coord, stageName) : (coord, stageName) => [[picture(id, coord, stageName), esc(name)]];
  const label = (a) => `${name}: ${a}`;
  return [
    stage(first({}), { move: both, small, label: label(lead ? lead[0] : name) }),
    both ? stage(first({}, 'inverse'), { inverse: true, move: true, label: label(word('inverse')) }) : '',
    inverse ? stage(first({ surface: 'inverse' }, 'inverse'), { inverse: true, label: label(word('inverse')), note: `, ${word('inverse')}` }) : '',
    `<p class="note">${word('say')}</p>`,
    ...rest.filter((x) => x !== lead).flatMap(([a, values]) => [`<h3 id="examples-${a.replace(/\W+/g, '-')}">${esc(cap(a))}</h3>`, stage(row([a, values]), { small, label: label(a) })]),
  ].filter(Boolean).join('\n');
};

/** The brand's values for every picture drawn, in light and in dark, as the site's one stylesheet of them. Drawn after the
 *  pages, which say which names they use. */
export const picturesCss = (ids) => {
  for (const id of ids) examples(id, id, () => '');
  const { tree } = engine.buildTree(theme);
  const block = (mode, indent) => { const v = engine.pictureVars(tree, mode); return [...used].sort().map((n) => `${indent}${n}: ${v[n]};`).join('\n'); };
  return `/* The Prism3 example brand's values for the component pictures (#5983), written by the site build from the engine. */
.stage {\n${block('light', '  ')}\n}
@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) .stage {\n${block('dark', '    ')}\n  }\n}
:root[data-theme="dark"] .stage {\n${block('dark', '  ')}\n}\n`;
};
