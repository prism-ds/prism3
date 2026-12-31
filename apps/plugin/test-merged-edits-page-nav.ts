/**
 * #6977 — PAGE NAV'S NAV ITEMS FOLLOW ITS SIZE, THROUGH THE REAL `main.ts`. An older Page nav has a small and a medium size, each
 * nesting nav items of its own size. An update merges the two, so what differs between them only in that size is not an edit of its own.
 *
 *   npx tsx apps/plugin/test-merged-edits-page-nav.ts
 *
 * THE WORLD: icon, focus ring, Link, nav item and Page nav as an earlier Prism3 built them (`merged-edits-world.ts`). Page nav is
 * updated on its own, so the nav items it nests still have their sizes. A person switches the same nav item to selected in one size or both.
 *
 * INDEPENDENCE (docs/34): names are typed here; what is read is the document and what `main.ts` posted.
 *
 * Mutations this fails by name:
 *   · Page nav left out of the sets whose parts follow their size (`NESTS_OWN_SIZE`) → `both/named`, `both/merges`;
 *   · a nested part read the same whatever it holds (`sameNested` always true) → `small/waits`.
 */
import { ok, below, page, chain, runOf, done } from './merged-edits-world';

const pageNav = (): any => page.children.find((n: any) => n.name === 'page-nav');
const variant = (size: string): any => pageNav().children.find((m: any) => m.name === `size=${size}`);
const items = (m: any): any[] => below(m).filter((n) => n.type === 'INSTANCE' && /^item/.test(String(n.name)));
/** The second nav item of a size, switched to the selected nav item of that same size. */
const select = (size: string): void => {
  const item = items(variant(size))[1];
  const set = page.children.find((n) => n.name === 'nav-item') as any;
  item.swapComponent(set.children.find((c: any) => c.name === `selection=selected, size=${size}`));
};
const shown = (m: any): string => items(m).map((i) => /selection=(\w+)/.exec(String(i.mainComponent.name))![1]).join();
const rowOf = (check: any): any => check?.sets?.find((s: any) => s.def === 'page-nav');

console.log('Page nav, whose nav items follow its size (#6977)');
{
  await chain(true);
  ok(shown(variant('small')) === 'selected,unselected,unselected' && shown(variant('medium')) === 'selected,unselected,unselected', `premise: both sizes are built with the first nav item selected (${shown(variant('small'))}; ${shown(variant('medium'))})`);
  select('small'); select('medium');
  const r = await runOf(['page-nav']), row = rowOf(r.check);
  ok(row.handEdited === 1 && row.rebuilds === undefined, `both/named: the same change in both sizes is one edit, on the size that stays, and nothing waits (${row.handEdited}; ${String(row.rebuilds ?? '').slice(0, 140)})`);
  const left = pageNav().children;
  ok(left.length === 1 && shown(left[0]) === 'selected,selected,unselected', `both/merges: the sizes are merged and the change is still there (${left.map((m: any) => `${m.name}: ${shown(m)}`).join('; ')})`);
}
{
  await chain(true);
  select('small');
  const r = await runOf(['page-nav']), row = rowOf(r.check);
  ok(String(row.rebuilds ?? '').includes('size=small') && pageNav().children.length === 2 && shown(variant('small')) === 'selected,selected,unselected',
    `small/waits: a change in the small size alone, which merges away, holds the set, and it is still there (${String(row.rebuilds ?? '').slice(0, 140)})`);
}
done();
