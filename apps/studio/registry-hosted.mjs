/**
 * The shadcn registry items the site hosts at `/r/<brand>.json` (#2997, Q2997.19 A, #4373), in one place for the two
 * things that place or read them: the site build (`build-site.mjs`), which copies each item into `public/r/`, and the
 * daily production monitor (`.github/scripts/registry-served.mjs`, #4660), which reads each one back from production.
 * No side effects, so the monitor can import it without running a build.
 *
 * HOSTED is an allow-list, never "every item in out/shadcn/" (owner decision on #4373, 2026-11-20): the house brand and
 * the engine's made-up example brands only. The reference brand and any other real-brand fixture keep their registry
 * items in the repo as test fixtures and get no public install address. A brand added to the engine is therefore not
 * hosted until it is named here, and `test-shadcn-registry.ts` fails if any brand outside its own copy of this list
 * reaches `public/r/`.
 */
export const HOSTED = ['aurora', 'harbor', 'prism3'];

/** Where each item comes from, repo-relative: the committed regen artifact. */
export const REGISTRY_SRC_DIR = 'packages/engine/out/shadcn';
export const REGISTRY_SUFFIX = '.registry-item.json';
export const registrySource = (brand) => `${REGISTRY_SRC_DIR}/${brand}${REGISTRY_SUFFIX}`;

/** Where each item is served, relative to the site root (and to `public/`, which `vercel.json` publishes). */
export const registryPath = (brand) => `r/${brand}.json`;
