/** Where Start finds its review (#4869): the plugin has it from the start, and the web fetches it once its page is idle. */
import { slot } from './on-demand-slot';

export const reviewSlot = slot<typeof import('./start-review-view')>("Start's review");
export const { get: reviewView, load: loadReviewView } = reviewSlot;
