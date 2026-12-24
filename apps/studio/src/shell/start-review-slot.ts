/**
 * WHERE START FINDS ITS REVIEW (#4869). Start draws its review through this slot and never imports it, so the web page can
 * leave the review out until a scan is opened. The plugin's iframe entry provides the module before the studio boots
 * (`apps/plugin/src/ui/start-review.ts`), and the web's provides a loader (`src/web-start-review.ts`).
 */
type ReviewView = typeof import('./start-review-view');

let view: ReviewView | null = null;
let loader: (() => Promise<ReviewView>) | null = null;
export const provideReviewView = (v: ReviewView): void => { view = v; };
export const provideReviewLoader = (l: () => Promise<ReviewView>): void => { loader = l; };
/** The review in hand: the plugin's, or the web's once it has loaded. */
export const reviewView = (): ReviewView | null => view;
export const loadReviewView = async (): Promise<void> => {
  if (view) return;
  if (!loader) throw new Error('Start has no review: the host provided neither the module nor a loader');
  view = await loader();
};
