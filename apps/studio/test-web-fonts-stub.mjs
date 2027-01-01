/**
 * THE BROWSER SUITES' GOOGLE FONTS STAND-IN (#3138).
 *
 * The web studio and the "Prism3 Studio" plugin ask Google Fonts for a brand face this device lacks (`ui/web-fonts.ts`).
 * A suite must not reach Google: a run would draw different faces with and without the runner's network, and a request
 * that fails logs a console error, which every section's "0 console errors" arm counts. So each browser this returns
 * answers every request to the two Google Fonts hosts with an empty stylesheet, silently: the loader reads it as "not on
 * Google Fonts" and the line keeps its labeled fallback, exactly as offline. A section that tests the loader serves its
 * own fixture with `page.route`, which Playwright tries before this context-level route.
 */
/** #5484: Color's and Type's previews open on their sample, with the full list one press away. The suites read the lists, so
 *  every page starts as if the person had chosen them, through what each host keeps: the web's stored choice, and the plugin's
 *  main-thread reply. `samples: true`, on a context or a page, opts out: for the sections
 *  that hold the sample and the switch, and for a suite that runs the plugin's real main thread, which keeps the choice itself. */
const FULL_LISTS = ['palettes', 'fills', 'interactive', 'contrast', 'type'];
const chooseLists = (pages) => {
  try { localStorage.setItem('prism3:previewLists', JSON.stringify(pages)); } catch { /* a page with no storage */ }
  addEventListener('load', () => postMessage({ pluginMessage: { type: 'preview-lists', pages } }, '*'));
};
const GOOGLE_FONTS = /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//;
const answer = (route) => route.fulfill({ status: 200, contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: '' });

/** `chromium.launch(opts)`, with every context and page it makes answering the Google Fonts hosts with nothing. */
export const launchWithoutWebFonts = async (chromium, opts) => {
  const browser = await chromium.launch(opts);
  const newContext = browser.newContext.bind(browser);
  const newPage = browser.newPage.bind(browser);
  browser.newContext = async ({ samples = false, ...o } = {}) => { const ctx = await newContext(o); await ctx.route(GOOGLE_FONTS, answer); if (!samples) await ctx.addInitScript(chooseLists, FULL_LISTS); return ctx; };
  // Playwright's `newPage` makes its context through the `newContext` above, which chooses the lists and reads `samples`.
  browser.newPage = async (...a) => { const page = await newPage(...a); await page.route(GOOGLE_FONTS, answer); return page; };
  return browser;
};
