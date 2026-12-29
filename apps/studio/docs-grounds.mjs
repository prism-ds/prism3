/**
 * Which grounds a provider's mark shows up on (#5983, owner decision B on #6625 question 2). Measured from the artwork's
 * own colors against the colors `docs.css` paints the two stages in each theme, so nobody keeps a list.
 *
 * A mark SHOWS on a ground when at least half of the area it paints, or at least half of its outline, stands out from it by
 * `FLOOR`. Half, because a mark with black words and one small orange stroke is not on view on a black ground; the outline
 * too, because a white shape drawn round in black reads on a white ground. The floor is well under text's 4.5 or a control's
 * 3, because a mark is a shape in a brand's color: Spotify's green on the pale ground measures 1.8 and reads plainly, where
 * white on it, or black on the inverse ground, measures under 1.1.
 *
 * Only a BARE mark is measured: one the component sets down on the page's ground. A drawing that paints a fill or an edge of
 * its own (a payment tile, a button) brings its ground with it.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FLOOR = 1.5;
const CSS = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/public/docs.css');

/** `{ pale, inverse }` for each theme, as `docs.css` declares them: the first `--stage` and `--inverse` are the light
 *  theme's, the last the dark one's. */
let read = null;
export const grounds = () => {
  if (read) return read;
  const css = readFileSync(CSS, 'utf8');
  const all = (name) => {
    const found = [...css.matchAll(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`, 'g'))].map((m) => m[1]);
    if (found.length < 2) throw new Error(`docs-grounds: docs.css declares --${name} ${found.length} times; a light and a dark value are needed`);
    return [found[0], found[found.length - 1]];
  };
  const [pale, inverse] = [all('stage'), all('inverse')];
  return (read = { light: { pale: pale[0], inverse: inverse[0] }, dark: { pale: pale[1], inverse: inverse[1] } });
};

const rgb = (hex) => {
  const h = hex.slice(1), full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
};
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** A path's outlines as closed polygons. The marks use absolute M, L, H, V, C and Z only (`emit-marks.ts` re-serializes
 *  them); anything else stops the build rather than being measured wrong. */
const polygons = (d) => {
  const out = [];
  let ring = [], at = [0, 0];
  const to = (p) => { ring.push(p); at = p; };
  const close = () => { if (ring.length > 2) out.push(ring); ring = []; };
  for (const [, cmd, rest] of d.matchAll(/([A-Za-z])([^A-Za-z]*(?:[eE][+-]?\d+[^A-Za-z]*)*)/g)) {
    const n = (rest.match(/-?(?:\d*\.\d+|\d+\.?)(?:[eE][+-]?\d+)?/g) ?? []).map(Number);
    if (cmd === 'M') { close(); to([n[0], n[1]]); for (let i = 2; i < n.length; i += 2) to([n[i], n[i + 1]]); }
    else if (cmd === 'L') for (let i = 0; i < n.length; i += 2) to([n[i], n[i + 1]]);
    else if (cmd === 'H') for (const x of n) to([x, at[1]]);
    else if (cmd === 'V') for (const y of n) to([at[0], y]);
    else if (cmd === 'C') for (let i = 0; i < n.length; i += 6) {
      const p = [at, [n[i], n[i + 1]], [n[i + 2], n[i + 3]], [n[i + 4], n[i + 5]]];
      for (let k = 1; k <= 12; k++) {
        const t = k / 12, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
        to([0, 1].map((axis) => w.reduce((sum, weight, j) => sum + weight * p[j][axis], 0)));
      }
    }
    else if (cmd === 'Z') { const start = ring[0]; close(); if (start) at = start; }
    else throw new Error(`docs-grounds: a mark's path uses '${cmd}', which is not measured`);
  }
  close();
  return out;
};

/** The spans of one scan line that a path paints, by its fill rule. */
const spans = (rings, y, evenOdd) => {
  const cuts = [];
  for (const r of rings) for (let i = 0; i < r.length; i++) {
    const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length];
    if ((ay > y) !== (by > y)) cuts.push([ax + ((y - ay) / (by - ay)) * (bx - ax), by > ay ? 1 : -1]);
  }
  cuts.sort((p, q) => p[0] - q[0]);
  let winding = 0;
  return cuts.slice(0, -1).flatMap(([x, way], i) => { winding += way; return (evenOdd ? i % 2 === 0 : winding !== 0) ? [[x, cuts[i + 1][0]]] : []; });
};

const painted = new Map();
/** The colors an SVG document's paths paint over a grid of its artboard, the last path winning: every painted sample, and the
 *  ones at the edge of the painted shape. */
const samples = (svg) => {
  const hit = painted.get(svg);
  if (hit) return hit;
  const [, , w, h] = /viewBox="([^"]+)"/.exec(svg)[1].split(/\s+/).map(Number);
  const gradients = new Map([...svg.matchAll(/<(linearGradient|radialGradient) id="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)]
    .map((m) => [m[2], [...m[3].matchAll(/stop-color="([^"]+)"/g)].map((s) => s[1])]));
  const paths = [...svg.matchAll(/<path\b([^>]*)\/>/g)].flatMap(([, attrs]) => {
    const fill = / fill="([^"]+)"/.exec(attrs)?.[1] ?? '';
    // A gradient is measured as each of its stops in turn, sample by sample.
    const colors = fill.startsWith('url(') ? gradients.get(/#([^)]+)/.exec(fill)[1]) : [fill];
    if (!colors?.every((c) => /^#([0-9a-fA-F]{3}){1,2}$/.test(c))) throw new Error(`docs-grounds: a mark is filled '${fill}', which is not measured`);
    return [{ colors, rings: polygons(/ d="([^"]+)"/.exec(attrs)[1]), evenOdd: / fill-rule="evenodd"/.test(attrs) }];
  });
  const across = 120, down = Math.max(1, Math.round((across * h) / w));
  const grid = [];
  for (let j = 0; j < down; j++) {
    const row = new Array(across);
    for (const { colors, rings, evenOdd } of paths) {
      for (const [from, to] of spans(rings, ((j + 0.5) / down) * h, evenOdd)) {
        for (let i = Math.max(0, Math.ceil((from / w) * across - 0.5)); i < Math.min(across, (to / w) * across - 0.5); i++) row[i] = colors[(i + j) % colors.length];
      }
    }
    grid.push(row);
  }
  const area = [], outline = [];
  grid.forEach((row, j) => row.forEach((color, i) => {
    area.push(color);
    if (!row[i - 1] || !row[i + 1] || !grid[j - 1]?.[i] || !grid[j + 1]?.[i]) outline.push(color);
  }));
  const out = { area, outline };
  painted.set(svg, out);
  return out;
};

/** The share of a mark that stands out from a ground: of its painted area or of its outline, whichever is more. */
export const standsOut = (svg, ground) => {
  const share = (colors) => (colors.length ? colors.filter((c) => contrast(c, ground) >= FLOOR).length / colors.length : 0);
  const { area, outline } = samples(svg);
  return Math.max(share(area), share(outline));
};

const nodes = (n) => [n, ...n.children.flatMap(nodes)];
const paints = (n) => !!(n.gradientFill || n.effectStyle || n.paints?.fills || n.literalPaints?.fills || n.literalPaints?.strokes
  || (n.paints?.strokes && !/\/transparent$/.test(n.paints.strokes)));

/** The provider artwork a drawing sets down bare on the page's ground, or null where it draws none that way. */
export const bareMark = (node) => {
  const all = nodes(node);
  if (all.some(paints) || all.some((n) => n.type === 'TEXT')) return null;
  const glyphs = all.filter((n) => n.type === 'GLYPH');
  return glyphs.length && glyphs.every((n) => !n.ink && / fill="(#|url\()/.test(n.glyphSvg)) ? glyphs.map((n) => n.glyphSvg) : null;
};

/** Where a drawing does not show: `{ light, dark }`, true where its mark is lost on that stage's ground in that theme. */
export const lostOn = (node, stage) => {
  const marks = bareMark(node);
  const g = grounds();
  const lost = (theme) => !!marks && marks.some((svg) => standsOut(svg, g[theme][stage]) < 0.5);
  return { light: lost('light'), dark: lost('dark') };
};
