/**
 * THE PICTURES AS A BROWSER PAINTS THEM (#5484 round two, PR A). `test-plan-picture.ts` holds the data; this measures the
 * result: what a person sees of each set, laid out and painted in Chromium.
 *
 *   npx tsx test-picture-paint.mjs      (the tail of `npm run test:smoke`, whose CI job has the browser)
 *
 * A machine without Inter draws a wider fallback, so a width that follows its words is never typed: the button's is its
 * minimum.
 *
 * WHAT IT ASSERTS, each failure starting with the name a mutation must produce:
 *   SHOWS     every one of the 78 sets, at rest and in each state, in each hosted brand, paints something a person can
 *             see on the brand's own page: words, an outline, or a box in another color.
 *   BUTTON, BAR, SWITCH, RING, IMAGE, DIVIDER, ICON BUTTON, FIELD: the box and the paint equal numbers TYPED below, read by
 *             a person from `out/<brand>.tokens.json` on 2026-12-24 and never from the function under test (docs/34).
 *   TOOL THEME  a picture is the brand's: a dark system setting and a page with its own ink change nothing in it.
 *   NARROW    a card's `--pv-width` lays a wide component out narrower and leaves its type alone.
 */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { boundEvaluates } from './test-bounded.mjs';
import { brandTheme, buildTree, drawPicture, pictureVars } from '@prism3/engine';
import { brandMaterializer, componentDefs, pictureSource } from '@prism3/engine/components';

const brands = JSON.parse(readFileSync(new URL('../../packages/engine/schema/example-brands.json', import.meta.url), 'utf8'));
let executed = 0, failed = 0, lastCheck = '';
const ok = (pass, name) => { executed++; lastCheck = name; if (!pass) { failed++; console.error(`✗ ${name}`); } };

const TYPED = {
  prism3: { fill: 'rgb(2, 109, 253)', focus: 'rgb(2, 109, 253)', tab: 'rgb(0, 96, 226)', rule: 'rgb(179, 180, 181)', field: 'rgb(128, 130, 132)', image: 'rgb(233, 233, 233)', radius: 4, least: 80, weight: '500' },
  aurora: { fill: 'rgb(0, 124, 187)', focus: 'rgb(0, 124, 187)', tab: 'rgb(0, 110, 153)', rule: 'rgb(180, 180, 182)', field: 'rgb(129, 130, 134)', image: 'rgb(233, 233, 234)', radius: 8, least: 104, weight: '500' },
  harbor: { fill: 'rgb(0, 102, 102)', focus: 'rgb(0, 102, 102)', tab: 'rgb(0, 102, 102)', rule: 'rgb(181, 179, 178)', field: 'rgb(131, 129, 126)', image: 'rgb(243, 240, 236)', radius: 4, least: 104, weight: '600' },
};
const INK = 'rgb(255, 0, 255)';   // the tool's own ink, a color no brand here has

const pageOf = (vars, cells) => `<!doctype html><meta charset="utf-8"><style>
  :root{color-scheme:light dark} body{margin:0;color:${INK};${Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';')}}
  .cell{padding:40px;width:max-content;background:var(--pv-color-background-primary)}</style>${cells.map(([k, h, css = '']) => `<div class="cell" data-k="${k}" style="${css}">${h}</div>`).join('')}`;

/** In the page: each picture's boxes, with what each paints. */
const readAll = () => Object.fromEntries([...document.querySelectorAll('.cell')].map((cell) => {
  const page = getComputedStyle(cell).backgroundColor;
  const at = cell.getBoundingClientRect();
  const boxes = [...cell.querySelectorAll('span,path')].map((el) => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    const words = el.tagName === 'SPAN' && el.childElementCount === 0 ? el.textContent : '';
    return { tag: el.tagName, x: r.x - at.x - 40, y: r.y - at.y - 40, w: r.width, h: r.height, least: s.minWidth, bg: s.backgroundColor, img: s.backgroundImage, shadow: s.boxShadow, radius: s.borderTopLeftRadius, color: s.color, fill: s.fill, font: s.fontSize, weight: s.fontWeight, family: s.fontFamily, words };
  });
  const clear = /rgba\(.*, 0\)$/;
  const seen = boxes.filter((b) => b.w > 0 && b.h > 0 && (
    (b.words && b.color !== page) || (b.tag === 'path' && b.fill !== 'none' && b.fill !== page)
    || (!clear.test(b.bg) && b.bg !== page) || b.img !== 'none' || (b.shadow !== 'none' && !b.shadow.split(/,(?![^(]*\))/).every((l) => /rgba\([^)]*, 0\)/.test(l)))));
  return [cell.dataset.k, { boxes, seen: seen.length, inked: seen.filter((b) => (b.words && b.color === 'rgb(255, 0, 255)') || (b.tag === 'path' && b.fill === 'rgb(255, 0, 255)')).length }];
}));

const near = (a, b) => Math.abs(a - b) <= 0.51;
const browser = await chromium.launch();
// #4647: every evaluate is bounded, so a busy page fails by name in 60 s, not at the job timeout.
await boundEvaluates(browser, { ms: 60000, where: () => (lastCheck ? `after "${lastCheck.slice(0, 80)}"` : 'before the first check') });
try {
  for (const [id, want] of Object.entries(TYPED)) {
    const input = brands[id], theme = brandTheme(input);
    const vars = pictureVars(buildTree(theme).tree), source = pictureSource(brandMaterializer(input, theme));
    const cells = [];
    const add = (key, set, coord, css) => { const n = source.member(set, coord); if (n) cells.push([key, drawPicture(n), css]); };
    for (const def of componentDefs) {
      add(def.id, def.id, {});
      for (const state of source.axes(def.id).state ?? []) add(`${def.id}/${state}`, def.id, { state });
    }
    add('switch-off', 'switch-control', { selection: 'off' });
    add('narrow', 'text-field', {}, '--pv-width:200px');

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.setContent(pageOf(vars, cells));
    const got = await page.evaluate(readAll);
    await page.emulateMedia({ colorScheme: 'dark' });
    const dark = await page.evaluate(readAll);
    await page.close();

    const blank = Object.entries(got).filter(([, c]) => !c.seen).map(([k]) => k);
    ok(!blank.length && componentDefs.every((d) => got[d.id]), `SHOWS: ${id} paints all ${componentDefs.length} sets and their states (${Object.keys(got).length} pictures; blank: ${blank.join(', ')})`);
    ok(Object.keys(got).length > 180, `SHOWS: ${id} drew the states too (${Object.keys(got).length} pictures)`);
    const inked = Object.entries(got).filter(([, c]) => c.inked).map(([k]) => k);
    ok(!inked.length, `TOOL THEME: ${id} draws nothing in the page's own ink (${inked.join(', ')})`);
    ok(JSON.stringify(got) === JSON.stringify(dark), `TOOL THEME: ${id} looks the same under a dark system setting`);

    const root = (k) => got[k].boxes[0];
    const inset = (b, w, c) => b.shadow === `${c} 0px 0px 0px ${w}px inset`;
    const btn = root('button'), label = got.button.boxes.find((b) => b.words === 'Button');
    ok(btn.h === 44 && btn.least === `${want.least}px` && btn.w >= want.least && btn.bg === want.fill && btn.radius === `${want.radius}px`, `BUTTON: ${id} is at least ${want.least} by 44, ${want.fill}, corners ${want.radius} (${btn.w} by ${btn.h}, ${btn.bg}, ${btn.radius})`);
    ok(label.color === 'rgb(255, 255, 255)' && label.font === '14px' && label.weight === want.weight && /^Inter,/.test(label.family), `BUTTON: ${id} labels it in white, 14px Inter at ${want.weight} (${label.color}, ${label.font}, ${label.weight}, ${label.family})`);
    ok(near(label.x + label.w / 2, btn.w / 2) && near(label.y + label.h / 2, 22), `BUTTON: ${id} centers its label`);

    // The selected tab's bar: 2px across the whole foot of the tab.
    const tab = root('tab-item'), bar = got['tab-item'].boxes.find((b) => b.shadow.includes(want.tab) || b.bg === want.tab);
    ok(!!bar && near(bar.w, tab.w) && bar.h === 2 && near(bar.y + bar.h, tab.h), `BAR: ${id} draws a 2px bar across the foot of the selected tab (${bar && [bar.w, bar.h, bar.y]} of ${[tab.w, tab.h]})`);

    // A switch: a 28px thumb in a 64 by 32 track, against the far end when it is on.
    const thumb = (k) => got[k].boxes.find((b) => b.w === 28 && b.h === 28);
    const on = thumb('switch-control'), off = thumb('switch-off');
    ok(root('switch-control').w === 64 && root('switch-control').h === 32 && root('switch-control').bg === want.fill, `SWITCH: ${id} fills a switch that is on with ${want.fill} (${root('switch-control').bg})`);
    ok(!!on && !!off && near(on.y, 2) && near(on.x, 33) && near(off.x, 3), `SWITCH: ${id} holds the thumb 3px in, its 2px inset and the 1px edge, at the far end when it is on (on at ${on?.x}, off at ${off?.x})`);

    // The focus ring: 2px, 2px clear of its host, so 4 out on every side, with the host's corner plus those 4.
    for (const [set, r] of [['button', want.radius + 4], ['tag', 132]]) {
      const host = root(`${set}/focus-visible`), ring = got[`${set}/focus-visible`].boxes.find((b) => near(b.x, -4));
      ok(!!ring && near(ring.y, -4) && near(ring.w, host.w + 8) && near(ring.h, host.h + 8) && ring.radius === `${r}px` && inset(ring, 2, want.focus),
        `RING: ${id} rings ${set} 4px out on every side, corners ${r} (${ring && [ring.x, ring.y, ring.w, ring.h, ring.radius, ring.shadow]} around ${[host.w, host.h]})`);
    }

    const img = root('image'), pic = got.image.boxes.find((b) => b.w === 180 && b.h === 180);
    ok(img.w === 720 && img.h === 540 && img.bg === want.image && !!pic && near(pic.x, 270) && near(pic.y, 180), `IMAGE: ${id} centers its 180px picture mark in a 720 by 540 box (${[img.w, img.h, img.bg]}; ${pic && [pic.x, pic.y]})`);
    const rule = got.divider.boxes.at(-1);
    ok(rule.w === 720 && rule.h === 1 && inset(rule, 1, want.rule), `DIVIDER: ${id} draws a 1px rule in ${want.rule} across its width (${[rule.w, rule.h, rule.shadow]})`);
    const icon = got['icon-button'].boxes.find((b) => b.tag === 'path');
    ok(root('icon-button').w === 44 && icon.fill === want.tab && near(icon.x + icon.w / 2, 22), `ICON BUTTON: ${id} centers an icon in ${want.tab} (${icon.fill}, at ${icon.x + icon.w / 2})`);

    const field = got['text-field'].boxes.find((b) => inset(b, 1, want.field));
    ok(!!field && field.w === 320 && field.h === 44, `FIELD: ${id} edges a 320 by 44 field in ${want.field} (${field && [field.w, field.h]})`);
    const small = got.narrow.boxes.find((b) => inset(b, 1, want.field)), words = (k) => got[k].boxes.find((b) => b.words === 'Placeholder');
    ok(small?.w === 200 && words('narrow').font === words('text-field').font, `NARROW: ${id} lays a field out at 200 and keeps its type (${small?.w}, ${words('narrow').font})`);
  }
} finally { await browser.close(); }

console.log(`\n${executed - failed}/${executed} picture-paint assertions passed.`);
if (failed) process.exit(1);
