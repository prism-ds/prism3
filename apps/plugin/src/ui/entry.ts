/**
 * The plugin iframe's entry (#110 + the agent link). It IS the shared studio UI — `apps/studio/src/entry.ts`,
 * the studio's own entry, imported whole and unchanged (one UI, no fork) — plus the one plugin-only control that is not part of it:
 * the Agent tile (`agent-link-ui.ts`, T7), which it places at the rail's foot, in its `rail-agent` slot (#5866). Mounted here
 * rather than inside the studio's body, so the web build carries none of it. It also keeps the plugin's Theme choice
 * (below).
 */
// #4365 PR 3 — plans a component's sheet from what the main thread read of it.
import './component-sheet';
// The component catalog, computed from the definitions this bundle carries, provided BEFORE the studio evaluates
// (an import's body runs in import order), so the studio's Components page reads it from its first render (S8.1).
import './component-catalog';
// #3425 — Export component specs, computed from the same bundled definitions and provided the same way.
import './component-specs-export';
// #4869 — Start's review, which the web loads on demand.
import './on-demand-parts';
// #5484: the components' pictures, drawn from those definitions and provided the same way.
import './component-pictures';
import '../../../studio/src/entry';
import { mountAgentLink } from '../agent-link-ui';
import { initFigmaTheme, restoreFigmaTheme } from '../../../studio/src/shell/theme';
import { keepSides, restoreSides } from '../../../studio/src/state/preview-side';
import { openUpdateFile } from '../../../studio/src/shell/update-file';
import { onRunKept, setKeptHistory } from '../../../studio/src/shell/activity';
import type { UiToMain } from '../messages';

/**
 * The chrome's theme (UI redesign S1.2, owner decision F3; the plugin's choice, the owner's top-bar decision of
 * 2026-10-05). The Theme menu offers Match Figma (the default), Light and Dark (`shell/theme.ts`). Match Figma maps
 * Figma's `figma-light` and `figma-dark` classes onto `data-theme`, live: `figma.showUI` passes `themeColors: true`,
 * so Figma marks `<html>` before this runs and swaps the class when the designer changes theme. The choice is kept
 * per person in `figma.clientStorage`, which only the main thread can reach: a choice is posted as `set-theme-pref`,
 * and the main thread answers `ui-ready` with the kept one as `theme-pref` (`../main.ts`).
 */
const postMain = (m: UiToMain): void => parent.postMessage({ pluginMessage: m }, '*');
initFigmaTheme((pref) => postMain({ type: 'set-theme-pref', pref }));
keepSides((pages) => postMain({ type: 'set-preview-lists', pages: [...pages] }));
// #5176 (owner decision A): each run History draws a result for is kept in the file's History by the main thread.
onRunKept((run) => postMain({ type: 'history-keep', run }));
window.addEventListener('message', (e: MessageEvent) => {
  const m = e.data && (e.data as { pluginMessage?: { type?: unknown; pref?: unknown } }).pluginMessage;
  if (m && m.type === 'theme-pref') restoreFigmaTheme(m.pref);
  // #5484: the previews this person left on their full list, kept as the theme is.
  if (m && m.type === 'preview-lists') restoreSides((m as { pages?: unknown }).pages);
  // #7256: answered here, after every earlier message was handled and so after its History row was posted.
  if (m && m.type === 'step-ask') postMain({ type: 'step-answer', n: (m as unknown as { n: number }).n });
  // #4864: the add notice's View updates (`../add-notice.ts`): Update file, as its own button opens it.
  if (m && m.type === 'open-update-file') openUpdateFile();
  // #5176 (owner decision A): the file's kept History, read by the main thread at start.
  if (m && m.type === 'history-kept') { const k = m as { runs?: unknown; you?: unknown }; setKeptHistory({ runs: Array.isArray(k.runs) ? k.runs : [], you: typeof k.you === 'string' ? k.you : '' }); }
});
// #4992 S4, #5129: the Activity drawer at the foot, and its kept height (#2176), are gone, and the main thread no longer
// keeps or sends that height.

mountAgentLink();
