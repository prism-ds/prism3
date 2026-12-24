/**
 * THE WEB'S LOADER FOR START'S REVIEW (#4869). `./shell/start-review-view.js` is not bundled into `main.js`: the web builds
 * write it beside it as `dist/start-review.js` and leave this `import()` to run time (`on-demand.mjs`). Only the web entry
 * imports this module.
 */
import { provideReviewLoader } from './shell/start-review-slot';

provideReviewLoader(() => import('./shell/start-review-view.js'));
