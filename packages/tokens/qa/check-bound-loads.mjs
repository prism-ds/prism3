/**
 * THE BORROWED BOUND STILL LOADS UNDER PLAIN NODE (#4657).
 *
 * `qa/render-qa.mjs` imports `boundedEvaluate` from `@prism3/engine/shadcn-browser` and runs under plain `node` (type
 * stripping, no `tsx`). `qa:render` is kept out of CI, so two ordinary engine edits broke it with every gate green: the
 * `./shadcn-browser` entry dropped from the engine's `exports` (ERR_PACKAGE_PATH_NOT_EXPORTED), and an extensionless
 * relative import added to `shadcn-browser.ts`, the engine's house style (ERR_MODULE_NOT_FOUND). This loads the module
 * by the same name, the same way, and fails by name when it no longer does. It is its own gate, `check:bound-loads`, with
 * its own ci.yml step and `verify.ts` entry, so `lint-doc-gates` names it by name if any of them drops it.
 *
 * It lives here, not in `apps/studio/test-chrome.mjs`: apps import only the engine's public entries
 * (`lint-engine-facade`), and this deep subpath is not one. This package is not a surface, so the facade does not reach it.
 */
const NAME = '#4657 check-bound-loads: @prism3/engine/shadcn-browser loads under plain node and exports boundedEvaluate';
let why = '';
try {
  const m = await import('@prism3/engine/shadcn-browser');
  if (typeof m.boundedEvaluate !== 'function') why = `boundedEvaluate is ${typeof m.boundedEvaluate}`;
} catch (e) {
  why = `${e?.code ?? 'error'}: ${String(e?.message ?? e).split('\n')[0]}`;
}
if (why) {
  console.error(`✗ ${NAME} — ${why}`);
  process.exit(1);
}
console.log(`✓ ${NAME}`);
