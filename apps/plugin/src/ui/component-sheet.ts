/**
 * THE PANEL'S HALF OF A COMPONENT SHEET (#4365 PR 3): the main thread sends what it read of the selected component, and this
 * answers with the sheet's plan. Reading, comparing and laying out need no Figma, so they run here and not in `main.js`.
 * The brand is the FILE'S, as the main thread read it, never the one open in Theme, which may not be applied.
 */
import { componentDefs, componentSpec } from '@prism3/engine/components';
import { materializerFor } from '../brand-def';
import { definitionOrder, specOfFacts } from '../component-read';
import { planSheet } from '../component-sheet-plan';
import type { SheetPlan } from '../component-sheet-model';
import { compareToDefinition, statusOf } from '../component-status';
import type { MainToUi, UiToMain } from '../messages';

/** The plan for one read. Exported for its test. */
export const planFor = (m: Extract<MainToUi, { type: 'sheet-facts' }>): SheetPlan => {
  const { facts, records } = m, def = componentDefs.find((d) => d.id === records.def);
  const spec = def && !records.remote && m.brand !== undefined ? componentSpec(def, { def: materializerFor(m.brand)(def) }) : null;
  const read = specOfFacts(facts, spec ? definitionOrder(spec.axes) : undefined), ours = !!def && records.stamped > 0;
  return planSheet(read, facts.key, { status: statusOf(records, spec && compareToDefinition(spec, read)), spec: ours ? spec : null, ours, written: m.written, ...(m.leaveOut ? { leaveOut: true } : {}), ...(m.brand?.name && !facts.remote ? { brand: m.brand.name } : {}) });
};

if (typeof window !== 'undefined') window.addEventListener('message', (e: MessageEvent) => {
  const m = (e.data as { pluginMessage?: MainToUi } | null)?.pluginMessage;
  if (m?.type !== 'sheet-facts') return;
  let reply: UiToMain;
  try { reply = { type: 'sheet-plan', id: m.id, plan: planFor(m) }; }
  catch (err) { console.warn('[prism3 #4365] the sheet could not be planned', err); reply = { type: 'sheet-plan', id: m.id, plan: null }; }
  parent.postMessage({ pluginMessage: reply }, '*');
});
