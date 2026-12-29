/** THE PANEL'S HALF OF A SPECS SHEET, for a test that runs the real `main.ts` with no panel: each `sheet-facts` it posts is answered with
 *  the panel's own plan (`src/ui/component-sheet.ts`), as the open panel does. */
import { planFor } from './src/ui/component-sheet';

type Ui = { postMessage: (m: never) => void; onmessage: null | ((m: never) => unknown) };
export const answerSheets = (ui: unknown): void => {
  const u = ui as Ui, was = u.postMessage;
  u.postMessage = (m) => {
    was(m);
    const f = m as unknown as Parameters<typeof planFor>[0];
    if (f.type === 'sheet-facts') queueMicrotask(() => { let plan: ReturnType<typeof planFor> | null = null; try { plan = planFor(f); } catch (e) { console.error(e); } u.onmessage?.({ type: 'sheet-plan', id: f.id, plan } as never); });
  };
};
