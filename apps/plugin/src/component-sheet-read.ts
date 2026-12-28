/**
 * WHAT A SHEET IS PLANNED FROM (#4365 PR 3): the component read in order, its definition's spec for the file's brand, its status,
 * and the print the sheet keeps. Pure, and run in the panel, which has the room (`size-budget.json`).
 */
import { componentDefs, componentSpec, rtlSpec, type ComponentDef } from '@prism3/engine/components';
import { RTL_CHOICES_DATA } from '../../studio/src/state/rtl-choices-data';
import type { ComponentFacts } from './component-facts-model';
import { definitionOrder, specOfFacts } from './component-read';
import type { RecordFacts } from './component-records-model';
import type { SheetRead } from './component-sheet-model';
import { compareToDefinition, fingerprintOf, printText, statusOf } from './component-status';

/** `materialize` resolves a definition for the file's brand; null where that brand can't be read. A library's component is laid
 *  against no definition: the brand it was built with is in its own file. `rtl`: the components the file's brand has right to left,
 *  given only where that brand has a right-to-left script (#5510), so any other brand's sheet is planned from what it was before. */
export const sheetRead = (facts: ComponentFacts, records: RecordFacts, materialize: ((d: ComponentDef) => ComponentDef) | null, rtl?: readonly string[]): SheetRead => {
  const def = materialize && !records.remote ? componentDefs.find((d) => d.id === records.def) : undefined;
  const spec = def && materialize ? componentSpec(def, { def: materialize(def) }) : null;
  const read = specOfFacts(facts, spec ? definitionOrder(spec.axes) : undefined), ours = !!records.def && records.stamped > 0;
  const own = (d: ComponentDef | undefined): ComponentDef | undefined => d && materialize!(d);
  const turned = rtl && ours && spec ? rtlSpec(own(def)!, componentDefs.map((d) => own(d)!)) : null;
  // A listed group brings the row or tile it's made of, and the brand stores only the group (#6751).
  const set = !!def && !!rtl?.some((id) => id === def.id || RTL_CHOICES_DATA.find((c) => c.id === id)?.brings.includes(def.id));
  return { read, ...(facts.key ? { key: facts.key } : {}), status: statusOf(records, spec && compareToDefinition(spec, read, records.retained)), print: printText(fingerprintOf(read)), ours, spec: ours ? spec : null,
    ...(turned ? { rtl: { spec: turned, ...(set ? { set: `rtl/${def!.id}` } : {}) } } : {}) };
};
