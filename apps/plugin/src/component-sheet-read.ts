/**
 * WHAT A SHEET IS PLANNED FROM (#4365 PR 3): the component read in order, its definition's spec for the file's brand, its status,
 * and the print the sheet keeps. Pure, and run in the panel, which has the room (`size-budget.json`).
 */
import { sourceIdOf } from '@prism3/engine';
import { componentDefs, componentSpec, rtlSpec, type ComponentDef } from '@prism3/engine/components';
import { RTL_CHOICES_DATA } from '../../studio/src/state/rtl-choices-data';
import { agentFacts } from './agent-facts';
import type { ComponentFacts } from './component-facts-model';
import { definitionOrder, specOfFacts } from './component-read';
import type { RecordFacts } from './component-records-model';
import type { SheetRead, TurnedSet } from './component-sheet-model';
import { compareToDefinition, fingerprintOf, printText, statusOf } from './component-status';

/** `materialize` resolves a definition for the file's brand; null where that brand can't be read. A library's component is laid
 *  against no definition: the brand it was built with is in its own file. `rtl`: the components the file's brand has right to left,
 *  given only where that brand has a right-to-left script (#5510), so any other brand's sheet is planned from what it was before.
 *  `turned`: its right-to-left set in this file. A right-to-left set read by itself, where the file lacks the component it comes from,
 *  takes that component's definition for what a file can't hold. Its values are held to its own record and never to that definition,
 *  which is laid out the other way. */
export const sheetRead = (facts: ComponentFacts, records: RecordFacts, materialize: ((d: ComponentDef) => ComponentDef) | null, rtl?: readonly string[], turned?: TurnedSet): SheetRead => {
  const from = records.def && sourceIdOf(records.def), itself = from !== records.def;
  const def = materialize && !records.remote ? componentDefs.find((d) => d.id === from) : undefined;
  const spec = def && materialize ? componentSpec(def, { def: materialize(def) }) : null;
  const read = specOfFacts(facts, spec ? definitionOrder(spec.axes) : undefined), ours = !!records.def && records.stamped > 0;
  const own = (d: ComponentDef | undefined): ComponentDef | undefined => d && materialize!(d);
  const changes = rtl && ours && spec ? rtlSpec(own(def)!, componentDefs.map((d) => own(d)!)) : null;
  // A listed group brings the row or tile it's made of, and the brand stores only the group (#6751).
  const listed = !!def && !!rtl?.some((id) => id === def.id || RTL_CHOICES_DATA.find((c) => c.id === id)?.brings.includes(def.id));
  // A part kept out of the published library (`_rtl/field-label`) is drawn, and is not one to use.
  const set = listed ? `rtl/${def!.id}` : turned && !turned.name.startsWith('_') ? turned.name : undefined;
  return { read, ...(facts.key ? { key: facts.key } : {}), status: statusOf(records, spec && (itself ? [] : compareToDefinition(spec, read, records.retained))), print: printText(fingerprintOf(read)), ours, spec: ours && spec ? { ...spec, ...(itself ? { name: `${spec.name} (right to left)` } : {}) } : null,
    ...(ours && spec && !itself ? { agents: agentFacts(def!) } : {}),
    ...(changes ? { rtl: { spec: changes, ...(set ? { set } : {}), ...(turned ? { members: turned.members } : {}) } } : {}) };
};
