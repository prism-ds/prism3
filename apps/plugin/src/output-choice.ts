/**
 * A DOCS OUTPUT DRAWN PER COMPONENT, AND WHICH COMPONENTS THE FILE KEEPS IT FOR (#5410; Model C, owner decisions 2026-12-03 and
 * 2026-12-04). One choice for the whole file: None, All components, one built later included, or Chosen components, the ones
 * picked by name. A component is its family's lead def id, as its panels are drawn (`panelFamily`). The list outlives None and
 * All, so going back to Chosen finds it. One set of rules for the panel, the main thread and an agent. Pure.
 */
export type OutputChoice = { readonly choice: 'none' | 'all' | 'chosen'; readonly list: readonly string[] };
export const NONE_KEPT: OutputChoice = { choice: 'none', list: [] };

/** A stored or sent choice, or null for anything else (a record from before the choice). */
export const outputChoiceOf = (v: unknown): OutputChoice | null => {
  const o = v as { choice?: unknown; list?: unknown } | null | undefined;
  return o && typeof o === 'object' && (o.choice === 'none' || o.choice === 'all' || o.choice === 'chosen')
    ? { choice: o.choice, list: Array.isArray(o.list) ? [...new Set(o.list.filter((x): x is string => typeof x === 'string'))] : [] } : null;
};
/** Whether the file keeps the output for component `id`. */
export const keeps = (c: OutputChoice, id: string): boolean => c.choice === 'all' || (c.choice === 'chosen' && c.list.includes(id));
/** The components an update keeps up to date (#5411, owner decision 2026-12-22, A): the kept ones, and under Chosen each one
 *  already drawn (`drawn`), so narrowing All to a list leaves no drawing behind the rest. One deleted is not drawn, so it does
 *  not come back; None keeps nothing up to date. */
export const withDrawn = (c: OutputChoice, drawn: readonly string[]): OutputChoice => (c.choice === 'chosen' ? { ...c, list: [...new Set([...c.list, ...drawn])] } : c);
/** The choice after components are picked or unpicked: Chosen. Picked from None the list starts again, so nothing unpicked comes
 *  back with it. Under All a pick changes nothing, and an unpick keeps every other of `every`. */
export const withPicked = (c: OutputChoice, ids: readonly string[], on: boolean, every: readonly string[]): OutputChoice => {
  if (c.choice === 'all' && on) return c;
  const was = c.choice === 'all' ? every : c.choice === 'chosen' ? c.list : [];
  return { choice: c.choice === 'none' && !on ? 'none' : 'chosen', list: on ? [...new Set([...was, ...ids])] : c.choice === 'none' ? c.list : was.filter((x) => !ids.includes(x)) };
};
/** Which components the file keeps a usage panel for. `panels` wins where the two disagree (an add, an older plugin's save). */
export const usageOf = (s: { readonly panels: boolean; readonly usage?: OutputChoice }): OutputChoice =>
  s.usage && (s.usage.choice !== 'none') === s.panels ? s.usage : { choice: s.panels ? 'all' : 'none', list: s.usage?.list ?? [] };
