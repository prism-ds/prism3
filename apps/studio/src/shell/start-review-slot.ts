/**
 * WHERE START FINDS ITS REVIEW (#4869). Start draws its review through this slot and never imports it, so the web page can
 * leave the review out and fetch it once it is idle. The plugin's iframe entry provides the module before the studio boots
 * (`apps/plugin/src/ui/start-review.ts`), and the web's provides a loader (`src/web-start-review.ts`).
 */
type ReviewView = typeof import('./start-review-view');

let view: ReviewView | null = null;
let loader: (() => Promise<ReviewView>) | null = null;
let loading: Promise<void> | null = null;
export const provideReviewView = (v: ReviewView): void => { view = v; };
export const provideReviewLoader = (l: () => Promise<ReviewView>): void => { loader = l; };
/** The review in hand: the plugin's, or the web's once it has loaded. */
export const reviewView = (): ReviewView | null => view;
/** Fetch it, once: a call while it is on its way waits for the same fetch, and one after a failure asks again. */
export const loadReviewView = async (): Promise<void> => {
  if (view) return;
  if (!loader) throw new Error('Start has no review: the host provided neither the module nor a loader');
  await (loading ??= loader().then((v) => { view = v; }).finally(() => { loading = null; }));
};
