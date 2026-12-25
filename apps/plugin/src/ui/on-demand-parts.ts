/**
 * The parts the web fetches on demand, in the plugin (#4869): bundled into the iframe and provided before the studio boots,
 * since a plugin has no server to fetch them from. The web's side is `apps/studio/src/web-on-demand.ts`.
 */
import * as motion from '../../../studio/src/domains/motion-page';
import { motionSlot } from '../../../studio/src/shell/motion-slot';
import * as review from '../../../studio/src/shell/start-review-view';
import { reviewSlot } from '../../../studio/src/shell/start-review-slot';

reviewSlot.provide(review);
motionSlot.provide(motion);
