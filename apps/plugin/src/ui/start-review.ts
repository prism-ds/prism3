/**
 * Start's review in the plugin (#4869): bundled into the iframe and provided before the studio boots, since a plugin has no
 * server to fetch it from. The web fetches the same module once its page is idle (`apps/studio/src/web-start-review.ts`).
 */
import * as view from '../../../studio/src/shell/start-review-view';
import { provideReviewView } from '../../../studio/src/shell/start-review-slot';

provideReviewView(view);
