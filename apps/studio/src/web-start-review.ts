/**
 * THE WEB'S LOADER FOR START'S REVIEW (#4869). `./shell/start-review-view.js` is not bundled into `main.js`: the web builds
 * write it beside it as `dist/start-review.js` and leave this `import()` to run time (`on-demand.mjs`). Only the web entry
 * imports this module.
 *
 * It is fetched once the page has loaded and is idle, so it never delays the page, and a scan opens offline as it did when the
 * review was in `main.js`. If that fetch fails, opening a scan asks again.
 */
import { loadReviewView, provideReviewLoader } from './shell/start-review-slot';

type View = typeof import('./shell/start-review-view');
/** A browser keeps a failed `import()` for the life of the page (#5913), so each load after a failure asks at an address of
 *  its own. In a variable, so esbuild leaves it to run time. The file borrows from the same `main.js` at any address. */
let failed = 0;
provideReviewLoader(async () => {
  const again = `./start-review.js?again=${failed}`;
  try {
    return (failed ? await import(again) : await import('./shell/start-review-view.js')) as View;
  } catch (e) { failed++; throw e; }
});

const early = (): void => { loadReviewView().catch(() => {}); };   // a failure here is said when a scan is opened
const idle = (): void => { if ('requestIdleCallback' in window) requestIdleCallback(early); else setTimeout(early, 1000); };
if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
