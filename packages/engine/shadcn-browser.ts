/**
 * Prism3 — the shared browser reader for the shadcn gates 1 and 2 (#2997 PR 2).
 *
 * Loads one emitted shadcn CSS file into headless Chromium and reads colors back as 8-bit sRGB, through the browser's
 * own CSS parser and its canvas, so neither gate converts a color with `color.ts`, the code the projector uses.
 * `shadows` reads a `box-shadow` back the same way: Chromium's computed layers, each color painted on the canvas (#4355).
 *
 * Playwright is loaded at run time from the workspace (it is an `apps/studio` and `apps/plugin` devDependency, #767),
 * the way `tools/block-capture` loads it. The engine package itself still declares no dependency.
 *
 * EVERY EVALUATE HAS A BOUND (#4657). Playwright sends `page.evaluate` with no timeout at all, so on a page whose main
 * thread is busy a read waited for the CI job's own timeout, naming nothing. The browser suites under `apps/` are
 * bounded by `boundEvaluates` (`apps/studio/test-bounded.mjs`, #4342, #4647), which the engine cannot import, so this
 * file carries its own small bound: every evaluate goes through `boundedEvaluate`, which rejects after `EVAL_MS` with
 * the read it was making, and closing the browser is bounded the same way. `lint-chrome-bounds` (test-chrome section
 * 20) holds that no evaluate here goes around it, and `lint-shadcn-roundtrip` proves the bound on a real page: an
 * evaluate that never resolves fails by name within it.
 *
 * LOADED BY PLAIN NODE (#4657). `packages/tokens/qa/render-qa.mjs` imports `boundedEvaluate` from
 * `@prism3/engine/shadcn-browser` and runs under plain `node` (type stripping), not `tsx`. So this file keeps its
 * `./shadcn-browser` entry in the package's `exports`, has no extensionless relative import (write `./x.ts`), and uses
 * no TypeScript syntax that only runs after a compile (enums, namespaces, parameter properties).
 * `packages/tokens/qa/check-bound-loads.mjs` (the `check:bound-loads` gate) loads it the same way and fails by name when it no
 * longer loads.
 */
export type Rgba = [number, number, number, number];
/** One `box-shadow` layer as Chromium computes it: lengths in px, the color painted like `read` (opaque rgb + raw alpha). */
export type ShadowLayer = { inset: boolean; lengths: number[]; rgba: Rgba };
/** A focus-ring probe: markup carrying stock classes, the element to focus (none for a ring set by a data attribute),
 *  and the element whose ring is read. */
export type RingProbe = { html: string; focus?: string; read: string };
export type ShadcnPage = {
  /** Each expression's color, drawn alone on a cleared canvas: [r, g, b, alpha byte]. */
  read: (mode: 'light' | 'dark', exprs: readonly string[]) => Promise<Rgba[]>;
  /** Each [ink, ground] pair, the ground drawn opaque and the ink composited over it: the opaque [r, g, b] pair. With a
   *  third entry, `under`, that is drawn opaque first and the ground composited over it at its own alpha (a faded fill,
   *  such as `bg-input/30`, over the page). */
  over: (mode: 'light' | 'dark', pairs: ReadonlyArray<readonly [string, string, string?]>) => Promise<Array<{ ink: Rgba; ground: Rgba }>>;
  /** `css` added to the page and `probe.html` drawn, then `probe.focus` (when given) focused by script: the computed
   *  `--tw-ring-color` on `probe.read`, `var()` resolved (empty when no rule sets it). */
  ringColor: (mode: 'light' | 'dark', css: string, probe: RingProbe) => Promise<{ value: string }>;
  /** `css` added and `probe.html` drawn, then `probe.read` hovered with the real pointer or focused: its computed text,
   *  background and top border colors, transitions off so the settled state is read (#5988). */
  drawn: (mode: 'light' | 'dark', css: string, probe: RingProbe, state?: 'hover' | 'focus') => Promise<{ color: string; background: string; border: string }>;
  /** Each expression set as an element's `box-shadow`, read back from the computed style, split into layers;
   *  `null` when Chromium computed `none` (an unset or unparsed value). */
  shadows: (mode: 'light' | 'dark', exprs: readonly string[]) => Promise<Array<ShadowLayer[] | null>>;
  close: () => Promise<void>;
};

/** How long one evaluate, or closing the browser, may take (#4657). Each read is one synchronous pass over a few dozen
 *  values on a 1×1 canvas, measured in milliseconds; the bound is there for a page that stopped answering. */
export const EVAL_MS = 30000;

/** A promise that settles as `p` does, or rejects after `ms` naming `what` (#4657). The timer is cleared either way, so
 *  a settled call leaves nothing to keep the process alive. */
const bound = <T>(what: string, p: Promise<T>, ms: number): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stall = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`shadcn-browser: ${what} did not answer within ${ms} ms, so the page stopped answering (#4657)`)), ms);
  });
  return Promise.race([p, stall]).finally(() => clearTimeout(timer));
};

/** `page.evaluate(expr)`, bounded (#4657). The one place in this file that calls `evaluate`; `lint-chrome-bounds` fails by
 *  name on any other. */
export const boundedEvaluate = <T = unknown>(page: { evaluate: (expr: string) => Promise<unknown> }, expr: string, what: string, ms = EVAL_MS): Promise<T> =>
  bound(what, page.evaluate(expr) as Promise<T>, ms);

/** Chromium launched with one blank page, through the workspace's Playwright. `close` is bounded (#4657). */
export const launchShadcnBrowser = async (): Promise<{ page: any; close: () => Promise<void> }> => {
  let chromium: { launch: () => Promise<any> };
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    throw new Error('playwright did not load. It is an apps/studio devDependency (#767): run `npm ci` at the repo root.');
  }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  // A browser that does not close in time is left to the process's exit, which ends it; the run is not held for it.
  return { page, close: () => bound('closing the browser', browser.close() as Promise<void>, EVAL_MS).catch(() => {}) };
};

/** `brand` puts that `data-brand` on the page (#4472), so an added brand is read as a page set to it shows it. */
export const openShadcnPage = async (css: string, brand?: string): Promise<ShadcnPage> => {
  const { page, close } = await launchShadcnBrowser();
  await page.setContent(`<!doctype html><html${brand ? ` data-brand="${brand}"` : ''}><head><style>${css}</style></head><body><div id="probe"></div></body></html>`);
  // A string, not a function: tsx's transform would inject helpers (`__name`) the page does not have.
  await boundedEvaluate(page, `(() => {
    const el = document.getElementById('probe');
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const g = cv.getContext('2d', { colorSpace: 'srgb', willReadFrequently: true });
    const resolve = (expr) => { el.style.color = ''; el.style.color = expr; return getComputedStyle(el).color; };
    const px = () => Array.from(g.getImageData(0, 0, 1, 1).data);
    // Top-level commas only: a color function's own commas (rgba(…)) stay inside its layer.
    const splitTop = (s) => { const out = []; let d = 0, cur = '';
      for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; }
      if (cur.trim()) out.push(cur.trim()); return out; };
    const paint = (c) => { g.clearRect(0, 0, 1, 1); g.fillStyle = resolve(c); g.fillRect(0, 0, 1, 1); return px(); };
    window.__shadcn = {
      shadows: (exprs) => exprs.map((e) => {
        el.style.boxShadow = ''; el.style.boxShadow = e;
        const cs = getComputedStyle(el).boxShadow;
        if (!cs || cs === 'none') return null;
        return splitTop(cs).map((layer) => {
          const fn = /[a-z-]+\\([^()]*(?:\\([^()]*\\)[^()]*)*\\)/i.exec(layer);
          const color = fn ? fn[0] : 'transparent';
          const rest = (fn ? layer.replace(color, ' ') : layer).trim().split(/\\s+/);
          const inset = rest.includes('inset');
          const lengths = rest.filter((t) => t !== 'inset').map((t) => parseFloat(t));
          const raw = paint(color), opaque = paint('oklch(from ' + color + ' l c h / 1)');
          return { inset, lengths, rgba: [opaque[0], opaque[1], opaque[2], raw[3]] };
        });
      }),
      read: (exprs) => exprs.map((e) => { g.clearRect(0, 0, 1, 1); g.fillStyle = resolve(e); g.fillRect(0, 0, 1, 1); return px(); }),
      over: (pairs) => pairs.map(([ink, ground, under]) => {
        g.clearRect(0, 0, 1, 1);
        if (under) {
          g.fillStyle = resolve('oklch(from ' + under + ' l c h / 1)'); g.fillRect(0, 0, 1, 1);
          g.fillStyle = resolve(ground); g.fillRect(0, 0, 1, 1);
        } else {
          g.fillStyle = resolve('oklch(from ' + ground + ' l c h / 1)'); g.fillRect(0, 0, 1, 1);
        }
        const gp = px();
        g.fillStyle = resolve(ink); g.fillRect(0, 0, 1, 1);
        return { ink: px(), ground: gp };
      }),
      ringColor: ([css, probe]) => {
        let st = document.getElementById('extra-css');
        if (!st) { st = document.createElement('style'); st.id = 'extra-css'; document.head.appendChild(st); }
        st.textContent = css;
        let host = document.getElementById('ring-probe');
        if (!host) { host = document.createElement('div'); host.id = 'ring-probe'; document.body.appendChild(host); }
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        host.innerHTML = probe.html;
        if (probe.focus) host.querySelector(probe.focus).focus();
        return { value: getComputedStyle(host.querySelector(probe.read)).getPropertyValue('--tw-ring-color').trim() };
      },
      drawnColors: (read) => {
        const cs = getComputedStyle(document.querySelector('#ring-probe ' + read));
        return { color: cs.color, background: cs.backgroundColor, border: cs.borderTopColor };
      },
    };
  })()`, 'installing the page readers');
  const call = <T>(fn: 'read' | 'over' | 'ringColor' | 'drawnColors' | 'shadows', mode: 'light' | 'dark', arg: unknown) =>
    boundedEvaluate<T>(page, `(() => { document.documentElement.className = ${JSON.stringify(mode === 'dark' ? 'dark' : '')}; return window.__shadcn.${fn}(${JSON.stringify(arg)}); })()`,
      `the ${fn} read in ${mode}`);
  return {
    read: (mode, exprs) => call('read', mode, exprs),
    over: (mode, pairs) => call('over', mode, pairs),
    ringColor: (mode, css, probe) => call('ringColor', mode, [css, probe]),
    drawn: async (mode, css, probe, state) => {
      await page.mouse.move(0, 0);
      await call('ringColor', mode, [`${css}\n#ring-probe { position: fixed; inset: 40px auto auto 40px; }\n#ring-probe * { transition: none !important; }`,
        state === 'focus' ? { ...probe, focus: probe.read } : { ...probe, focus: undefined }]);
      if (state === 'hover') await page.hover(`#ring-probe ${probe.read}`, { timeout: EVAL_MS });
      return call('drawnColors', mode, probe.read);
    },
    shadows: (mode, exprs) => call('shadows', mode, exprs),
    close,
  };
};

/** WCAG 2 contrast of two opaque 8-bit sRGB colors, written here rather than imported, so the gates share no color
 *  code with the projector. */
export const wcagRatio = (a: readonly number[], b: readonly number[]): number => {
  const lum = (c: readonly number[]): number => {
    const [r, g, bl] = [c[0]!, c[1]!, c[2]!].map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const la = lum(a) + 0.05, lb = lum(b) + 0.05;
  return Math.max(la, lb) / Math.min(la, lb);
};

/** Floored to two places, the way the engine reports a ratio. */
export const floor2 = (r: number): number => Math.floor(r * 100) / 100;
