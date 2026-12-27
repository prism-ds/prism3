/**
 * THE WEB'S LOADERS FOR ITS ON-DEMAND PARTS (#4869). Each part is a file beside `main.js` that the web builds write
 * (`on-demand.mjs`), and these `import()`s are left to run time. Only the web entry imports this module.
 *
 * A part is fetched once the page has loaded and is idle, so it never delays the page, and works offline as it did when it
 * was in `main.js`. If that fetch fails, opening the part asks again.
 */
import { motionSlot } from './shell/motion-slot';
import type { Slot } from './shell/on-demand-slot';
import { reviewSlot } from './shell/start-review-slot';

const later = <T>(into: Slot<T>, file: string, first: () => Promise<T>): void => {
  /** A browser keeps a failed `import()` for the life of the page (#5913), so each load after a failure asks at an address of
   *  its own. In a variable, so esbuild leaves it to run time. The file borrows from the same `main.js` at any address. */
  let failed = 0;
  into.provideLoader(async () => {
    const again = `./${file}?again=${failed}`;
    try {
      return failed ? await import(again) as T : await first();
    } catch (e) { failed++; throw e; }
  });
  const early = (): void => { into.load().catch(() => {}); };   // a failure here is said when the part is opened
  const idle = (): void => { if ('requestIdleCallback' in window) requestIdleCallback(early); else setTimeout(early, 1000); };
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
};

later(reviewSlot, 'start-review.js', () => import('./shell/start-review-view.js'));
later(motionSlot, 'motion.js', () => import('./domains/motion-page.js'));
