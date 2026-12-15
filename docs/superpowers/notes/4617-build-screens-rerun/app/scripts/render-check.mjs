// Step 4 of prism3-build-screens: render every view, then measure what only a render shows.
// Serves the built dist/, screenshots each width x mode x dialog state into ../screenshots/,
// and prints overflow, font, contrast, keyboard, reduced-motion and hover findings as JSON.
import { mkdirSync, writeFileSync } from "node:fs";
import { preview } from "vite";
import { chromium } from "playwright";

const OUT = new URL("../../screenshots/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const server = await preview({ preview: { port: 4317, strictPort: true }, logLevel: "silent" });
const URL_ = "http://localhost:4317/";
const browser = await chromium.launch();
const report = { views: [], contrast: {}, keyboard: {}, reducedMotion: {}, hover: {}, font: {} };

// Resolve any CSS color to sRGB through a canvas, then score WCAG contrast.
const MEASURE = `
  window.__rgb = (c) => { const k = document.createElement('canvas').getContext('2d'); k.fillStyle = '#000'; k.fillStyle = c; k.fillRect(0,0,1,1); const d = k.getImageData(0,0,1,1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  window.__over = (fg, bg) => { const a = fg[3]; return [0,1,2].map(i => fg[i]*a + bg[i]*(1-a)); };
  window.__lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }; return 0.2126*f(c[0]) + 0.7152*f(c[1]) + 0.0722*f(c[2]); };
  window.__ratio = (a, b) => { const x = __lum(a), y = __lum(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
  window.__bgOf = (el) => { let stack = []; for (let n = el; n; n = n.parentElement) { const c = __rgb(getComputedStyle(n).backgroundColor); if (c[3] > 0) stack.push(c); if (c[3] === 1) break; } let base = [255,255,255,1]; for (let i = stack.length-1; i >= 0; i--) base = [...__over(stack[i], base), 1]; return base; };
`;

async function pairs(page, open) {
  return page.evaluate(({ open }) => {
    const out = [];
    const add = (name, el, kind, prop = "color", bgEl = el) => {
      if (!el) return out.push({ name, missing: true });
      const bg = __bgOf(bgEl);
      const fg = __rgb(getComputedStyle(el)[prop]);
      const r = __ratio([...__over(fg, bg)], bg);
      const floor = kind === "text" ? 4.5 : 3;
      out.push({ name, kind, ratio: +r.toFixed(2), floor, pass: r >= floor });
    };
    const q = (s) => document.querySelector(s);
    const qa = (s) => [...document.querySelectorAll(s)];
    add("page title / page", q(".p3-page-title"), "text");
    add("section title / page", q(".p3-section-title"), "text");
    add("secondary text / page", q(".p3-secondary-text"), "text");
    add("field label / page", q('[data-slot="label"]'), "text");
    add("input value / field", q('[data-slot="input"]'), "text");
    add("input border / page", q('[data-slot="input"]'), "ui", "borderTopColor", q("main"));
    add("Save label / neutral fill", q('[data-variant="neutral"]'), "text");
    add("Delete label / destructive fill", q('main [data-variant="destructive-filled"]'), "text");
    add("switch row label / page", q(".p3-switch-row-label"), "text");
    const off = q('[data-slot="switch"][data-state="unchecked"]');
    if (off) {
      const bg = __bgOf(q("main"));
      const sh = getComputedStyle(off).boxShadow.match(/(rgba?\([^)]*\)|oklch\([^)]*\)|#[0-9a-f]+)/i);
      const fg = __rgb(sh ? sh[1] : "transparent");
      const r = __ratio([...__over(fg, bg)], bg);
      out.push({ name: "switch off: track stroke / page", kind: "ui", ratio: +r.toFixed(2), floor: 3, pass: r >= 3 });
      const th = __rgb(getComputedStyle(off.firstElementChild).backgroundColor);
      const tr = __bgOf(off);
      const r2 = __ratio(th, tr);
      out.push({ name: "switch off: thumb / track", kind: "ui", ratio: +r2.toFixed(2), floor: 3, pass: r2 >= 3 });
    }
    const on = q('[data-slot="switch"][data-state="checked"]');
    if (on) {
      add("switch on: track / page", on, "ui", "backgroundColor", q("main"));
      const th = __rgb(getComputedStyle(on.firstElementChild).backgroundColor);
      const r2 = __ratio(th, __bgOf(on));
      out.push({ name: "switch on: thumb / track", kind: "ui", ratio: +r2.toFixed(2), floor: 3, pass: r2 >= 3 });
    }
    if (open) {
      add("dialog title / raised", q('[data-slot="alert-dialog-title"]'), "text");
      add("dialog description / raised", q('[data-slot="alert-dialog-description"]'), "text");
      add("Cancel label / raised", q('[data-slot="alert-dialog-cancel"]'), "text");
      add("Cancel border / raised", q('[data-slot="alert-dialog-cancel"]'), "ui", "borderTopColor", q('[data-slot="alert-dialog-content"]'));
      add("dialog Delete label / destructive fill", q('[data-slot="alert-dialog-action"]'), "text");
    }
    return out;
  }, { open });
}

for (const width of [1280, 390]) {
  for (const mode of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width, height: 1000 }, colorScheme: mode });
    const page = await ctx.newPage();
    await page.addInitScript(MEASURE);
    await page.goto(URL_);
    await page.evaluate(() => document.fonts.ready);
    for (const open of [false, true]) {
      if (open) {
        await page.click('main [data-variant="destructive-filled"]');
        await page.waitForSelector('[data-slot="alert-dialog-content"][data-state="open"]');
        await page.waitForTimeout(600);
      }
      const file = `account-settings-${width}-${mode}-dialog-${open ? "open" : "closed"}.png`;
      await page.screenshot({ path: OUT + file, fullPage: true });
      const view = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        darkClass: document.documentElement.classList.contains("dark"),
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      report.views.push({ file, width, mode, open, ...view, overflowX: view.scrollWidth > view.clientWidth });
      report.contrast[file] = await pairs(page, open);
      if (open) {
        await page.keyboard.press("Escape");
        await page.waitForSelector('[data-slot="alert-dialog-content"]', { state: "detached" });
      }
    }
    if (width === 1280 && mode === "light") {
      report.font = await page.evaluate(() => ({
        inter400: document.fonts.check('400 16px Inter'),
        inter600: document.fonts.check('600 14px Inter'),
        inter700: document.fonts.check('700 28px Inter'),
        loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => `${f.family} ${f.weight}`),
        titleFamily: getComputedStyle(document.querySelector(".p3-page-title")).fontFamily,
      }));
      // Sizes measured against the spec.
      report.sizes = await page.evaluate(() => {
        const box = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return `${r.width.toFixed(1)}x${r.height.toFixed(1)}`; };
        return {
          save: box('[data-variant="neutral"]'),
          input: box('[data-slot="input"]'),
          switchTrack: box('[data-slot="switch"]'),
          switchThumb: box('[data-slot="switch-thumb"]'),
          switchRow: box(".p3-switch-row"),
          deleteButton: box('main [data-variant="destructive-filled"]'),
        };
      });
      // Keyboard path.
      const order = [];
      await page.mouse.click(5, 5);
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press("Tab");
        order.push(await page.evaluate(() => {
          const el = document.activeElement;
          const cs = getComputedStyle(el);
          const ring = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 ? `outline ${cs.outlineWidth} ${cs.outlineStyle}` : (cs.borderTopWidth === "2px" ? "border 2px (field)" : "NONE");
          return `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""} "${(el.getAttribute("aria-label") || el.textContent || el.value || "").trim().slice(0, 30)}" ring=${ring}`;
        }));
      }
      report.keyboard.tabOrder = order;
      await page.focus('main [data-variant="destructive-filled"]');
      await page.keyboard.press("Enter");
      await page.waitForSelector('[data-slot="alert-dialog-content"][data-state="open"]');
      report.keyboard.focusOnOpen = await page.evaluate(() => document.activeElement.textContent.trim());
      report.keyboard.role = await page.evaluate(() => document.querySelector('[data-slot="alert-dialog-content"]').getAttribute("role"));
      await page.keyboard.press("Tab");
      report.keyboard.tabInDialog = await page.evaluate(() => document.activeElement.textContent.trim());
      await page.keyboard.press("Tab");
      report.keyboard.tabWraps = await page.evaluate(() => document.activeElement.textContent.trim());
      await page.keyboard.press("Escape");
      await page.waitForSelector('[data-slot="alert-dialog-content"]', { state: "detached" });
      report.keyboard.focusAfterEscape = await page.evaluate(() => document.activeElement.textContent.trim());
      // Hover: each control's resolved fill against the token it should bind.
      const tok = (n) => page.evaluate((n) => __rgb(getComputedStyle(document.documentElement).getPropertyValue(n).trim() || "transparent").join(","), n);
      const fill = (s) => page.evaluate((s) => __rgb(getComputedStyle(document.querySelector(s)).backgroundColor).join(","), s);
      await page.mouse.move(0, 0);
      const hoverChecks = [
        ['[data-variant="neutral"]', "--refds-color-interactive-neutral-fill-hover"],
        ['main [data-variant="destructive-filled"]', "--refds-color-interactive-destructive-fill-hover"],
        ['[data-slot="switch"][data-state="checked"]', "--refds-color-interactive-primary-fill-hover"],
      ];
      for (const [sel, name] of hoverChecks) {
        await page.hover(sel);
        await page.waitForTimeout(400);
        report.hover[sel] = { got: await fill(sel), want: await tok(name) };
      }
      await page.hover('[data-slot="input"]');
      await page.waitForTimeout(300);
      report.hover['[data-slot="input"] border'] = {
        got: await page.evaluate(() => __rgb(getComputedStyle(document.querySelector('[data-slot="input"]')).borderTopColor).join(",")),
        want: await tok("--refds-color-field-border-hover"),
      };
    }
    await ctx.close();
  }
}

// Reduced motion: the dialog fades only, and the switch thumb doesn't travel.
for (const reducedMotion of ["no-preference", "reduce"]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion });
  const page = await ctx.newPage();
  await page.goto(URL_);
  const sw = await page.evaluate(() => {
    const t = getComputedStyle(document.querySelector('[data-slot="switch-thumb"]'));
    return { thumbTransition: t.transitionProperty, thumbDuration: t.transitionDuration };
  });
  await page.click('main [data-variant="destructive-filled"]');
  await page.waitForSelector('[data-slot="alert-dialog-content"][data-state="open"]');
  const open = await page.evaluate(() => {
    const c = getComputedStyle(document.querySelector('[data-slot="alert-dialog-content"]'));
    const o = getComputedStyle(document.querySelector('[data-slot="alert-dialog-overlay"]'));
    const h = getComputedStyle(document.querySelector('[data-slot="alert-dialog-header"]'));
    return { panel: `${c.animationName} ${c.animationDuration}`, scrim: `${o.animationName} ${o.animationDuration}`, content: `${h.animationName} ${h.animationDuration}` };
  });
  await page.click('[data-slot="alert-dialog-cancel"]');
  const closing = await page.evaluate(() => {
    const el = document.querySelector('[data-slot="alert-dialog-content"]');
    if (!el) return "unmounted at once";
    const c = getComputedStyle(el);
    return `${c.animationName} ${c.animationDuration}`;
  });
  await page.waitForSelector('[data-slot="alert-dialog-content"]', { state: "detached" });
  report.reducedMotion[reducedMotion] = { ...sw, open, closing };
  await ctx.close();
}

await browser.close();
await new Promise((r) => server.httpServer.close(r));
writeFileSync(new URL("../render-check.json", import.meta.url).pathname, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
