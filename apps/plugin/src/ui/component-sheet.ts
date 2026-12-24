/**
 * THE PANEL'S HALF OF A COMPONENT SHEET (#4365 PR 3): the main thread sends what it read of the selected component, with its
 * status (`component-sheet-read.ts`), and this answers with the sheet's plan.
 */
import { planSheet } from '../component-sheet-plan';
import type { SheetPlan } from '../component-sheet-model';
import type { MainToUi, UiToMain } from '../messages';

/** The plan for one read. Exported for its test. */
export const planFor = (m: Extract<MainToUi, { type: 'sheet-facts' }>): SheetPlan => planSheet(m.read, m.key, m);

if (typeof window !== 'undefined') window.addEventListener('message', (e: MessageEvent) => {
  const m = (e.data as { pluginMessage?: MainToUi } | null)?.pluginMessage;
  if (m?.type !== 'sheet-facts') return;
  let reply: UiToMain;
  try { reply = { type: 'sheet-plan', id: m.id, plan: planFor(m) }; }
  catch (err) { console.warn('[prism3 #4365] the sheet could not be planned', err); reply = { type: 'sheet-plan', id: m.id, plan: null }; }
  parent.postMessage({ pluginMessage: reply }, '*');
});
