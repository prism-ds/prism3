/**
 * `@prism3/engine/paste` — the CLI and MCP paste shell: a plan turned into plugin JS for `figma_execute` (#5000).
 * For the paste callers only (`apps/plugin/mcp-paste.ts` and its tests). NEVER for a bundled root: the plugin runs its
 * own executor, and `lint-engine-facade.ts` (`PASTE ONLY`) refuses this entry under `apps/plugin/src`, `apps/studio/src`
 * and `apps/studio/chrome`, so the payload templates never reach a plugin bundle. The entry map and the rule are in
 * `index.ts`.
 */
export { SET_CHUNK_BYTES, planSetChunks, planSetToPluginJs, planToPluginJs, settleChunks, stripPayloadComments } from './anatomy-paste';
