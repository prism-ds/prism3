/**
 * WHAT A SHEET IS PLANNED FROM (#4365 PR 3), put together in the main thread: the component read in order, its definition's spec
 * for this file's brand, its status, and the print the sheet keeps. The panel lays it out (`component-sheet-plan.ts`). Neither
 * bundle has the room for both halves (`size-budget.json`), and everything here is already in this one.
 */
import type { ComponentDef } from '@prism3/engine/components';
import type { ComponentFacts } from './component-facts-model';
import { definitionOrder, specOfFacts } from './component-read';
import { specFor } from './component-records';
import type { RecordFacts } from './component-records-model';
import type { SheetRead } from './component-sheet-model';
import { compareToDefinition, fingerprintOf, printText, statusOf } from './component-status';

/** `materialize` resolves a definition for the file's brand; null where that brand can't be read. */
export const sheetRead = (facts: ComponentFacts, records: RecordFacts, materialize: ((d: ComponentDef) => ComponentDef) | null): SheetRead => {
  const spec = specFor(records, materialize), read = specOfFacts(facts, spec ? definitionOrder(spec.axes) : undefined), ours = !!records.def && records.stamped > 0;
  return { read, ...(facts.key ? { key: facts.key } : {}), status: statusOf(records, spec && compareToDefinition(spec, read, records.retained)), print: printText(fingerprintOf(read)), ours, spec: ours ? spec : null };
};
