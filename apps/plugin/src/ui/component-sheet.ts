/**
 * THE PANEL'S HALF OF A COMPONENT SHEET (#4365 PR 3): the main thread sends what it read of the selected component, and this
 * answers with the sheet's plan. Comparing and laying out run here and not in `main.js`. The definition's
 * spec comes with what was read, resolved for the FILE'S brand, never the one open in Theme, which may not be applied.
 */
import { planSheet } from '../component-sheet-plan';
import type { SheetPlan } from '../component-sheet-model';
import { compareToDefinition, statusOf } from '../component-status';
import type { MainToUi, UiToMain } from '../messages';

/** The plan for one read. Exported for its test. */
export const planFor = (m: Extract<MainToUi, { type: 'sheet-facts' }>): SheetPlan => {
  const { read, records, spec } = m, ours = !!records.def && records.stamped > 0;
  return planSheet(read, m.key, { status: statusOf(records, spec && compareToDefinition(spec, read, records.retained)), spec: ours ? spec : null, ours, written: m.written, ...(m.leaveOut ? { leaveOut: true } : {}), ...(m.brand && !read.remote ? { brand: m.brand } : {}) });
};

if (typeof window !== 'undefined') window.addEventListener('message', (e: MessageEvent) => {
  const m = (e.data as { pluginMessage?: MainToUi } | null)?.pluginMessage;
  if (m?.type !== 'sheet-facts') return;
  let reply: UiToMain;
  try { reply = { type: 'sheet-plan', id: m.id, plan: planFor(m) }; }
  catch (err) { console.warn('[prism3 #4365] the sheet could not be planned', err); reply = { type: 'sheet-plan', id: m.id, plan: null }; }
  parent.postMessage({ pluginMessage: reply }, '*');
});
