/**
 * WHAT A SHEET IS PLANNED FROM (#4365 PR 3): the component read in order, its definition's spec for the file's brand, its status,
 * and the print the sheet keeps. Pure, and run in the panel, which has the room (`size-budget.json`).
 */
import { componentDefs, componentSpec, type ComponentDef } from '@prism3/engine/components';
import type { ComponentFacts } from './component-facts-model';
import { definitionOrder, specOfFacts } from './component-read';
import type { RecordFacts } from './component-records-model';
import type { SheetRead } from './component-sheet-model';
import { compareToDefinition, fingerprintOf, printText, statusOf } from './component-status';

/** `materialize` resolves a definition for the file's brand; null where that brand can't be read. A library's component is laid
 *  against no definition: the brand it was built with is in its own file. */
export const sheetRead = (facts: ComponentFacts, records: RecordFacts, materialize: ((d: ComponentDef) => ComponentDef) | null): SheetRead => {
  const def = materialize && !records.remote ? componentDefs.find((d) => d.id === records.def) : undefined;
  const spec = def && materialize ? componentSpec(def, { def: materialize(def) }) : null;
  const read = specOfFacts(facts, spec ? definitionOrder(spec.axes) : undefined), ours = !!records.def && records.stamped > 0;
  return { read, ...(facts.key ? { key: facts.key } : {}), status: statusOf(records, spec && compareToDefinition(spec, read, records.retained)), print: printText(fingerprintOf(read)), ours, spec: ours ? spec : null };
};
