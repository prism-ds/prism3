/**
 * THE PANEL'S HALF OF A COMPONENT SHEET (#4365 PR 3): the main thread sends what it read of the selected component, and this
 * answers with the sheet's plan. Ordering, comparing and laying out need no Figma, so they run here and not in `main.js`. The
 * brand is the FILE'S, as the main thread read it, never the one open in Theme, which may not be applied.
 */
import { currentRtlComponents } from '@prism3/engine';
import { materializerFor } from '../brand-def';
import { sheetRead } from '../component-sheet-read';
import { planSheet } from '../component-sheet-plan';
import type { SheetPlan } from '../component-sheet-model';
import type { MainToUi, UiToMain } from '../messages';

/** The plan for one read. Exported for its test. */
export const planFor = (m: Extract<MainToUi, { type: 'sheet-facts' }>): SheetPlan => {
  // Every script the engine takes reads right to left (`rtl-components.ts`), so a brand with any has these specs.
  const rtl = Object.keys(m.brand?.typography?.scripts ?? {}).length ? currentRtlComponents(m.brand!.rtlComponents ?? []) : undefined;
  const ready = sheetRead(m.facts, m.records, m.brand === undefined ? null : materializerFor(m.brand), rtl, m.turned);
  return planSheet(ready.read, ready.key, { ...ready, written: m.written, ...(m.leaveOut ? { leaveOut: true } : {}), ...(m.brand?.name && !m.facts.remote ? { brand: m.brand.name } : {}) });
};

if (typeof window !== 'undefined') window.addEventListener('message', (e: MessageEvent) => {
  const m = (e.data as { pluginMessage?: MainToUi } | null)?.pluginMessage;
  if (m?.type !== 'sheet-facts') return;
  let reply: UiToMain;
  try { reply = { type: 'sheet-plan', id: m.id, plan: planFor(m) }; }
  catch (err) { console.warn('[prism3 #4365] the sheet could not be planned', err); reply = { type: 'sheet-plan', id: m.id, plan: null }; }
  parent.postMessage({ pluginMessage: reply }, '*');
});
