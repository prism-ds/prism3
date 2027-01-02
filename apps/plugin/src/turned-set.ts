/**
 * THE SAME COMPONENT IN THE OTHER DIRECTION, in this file (#5510): `rtl/text-field` for `text-field`, and back. Only one Prism3 built
 * counts. Its own page first, where Prism3 puts it. For a component's specs (`main.ts`) and its Variants sheet (`usage-draw.ts`).
 */
import { currentDefId } from '@prism3/engine';
import { RTL_CHOICES } from '@prism3/engine/components';
import { setNameOf, sourceIdOf } from './build-deps';
import { isRtlName, prism3Built } from './canvas-furniture';

export type Turning = { type: string; name: string; id?: string; parent?: unknown };
export const turns = (t: Turning): ((n: Turning) => boolean) => {
  const id = (n: Turning): string => { const at = setNameOf(n.name); return currentDefId(sourceIdOf(at)) + n.name.slice(at.length); }, want = id(t), turned = isRtlName(t.name);
  return (n) => n.type === t.type && isRtlName(n.name) !== turned && id(n) === want && prism3Built(n as never);
};
export const pageHolding = (n: Turning): Turning | undefined => { let page: Turning | undefined = n; while (page && page.type !== 'PAGE') page = page.parent as Turning | undefined; return page; };
/** The same, among the sets a read found. */
export const turnedIn = (all: readonly unknown[], set: unknown): unknown => { const hits = (all as readonly Turning[]).filter(turns(set as Turning)); return hits.find((n) => pageHolding(n) === pageHolding(set as Turning)) ?? (String((set as Turning).name) in RTL_CHOICES ? hits[0] : null) ?? null; };
