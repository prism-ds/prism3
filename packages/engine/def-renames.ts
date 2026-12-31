/**
 * WHOLE-COMPONENT RENAMES (#2759): the `def` rows of the rename ledger, and how to follow them. The ledger
 * (`component-renames.ts`) holds these same rows.
 *
 * A FILE OF ITS OWN, beside `rtl-source-id.ts` and for its reason. A brand's `rtlComponents` lists component ids, so the
 * brand build, which the plugin's panel bundles, reads a saved id under its name today (#6653). The whole ledger would
 * come with it (`lint-release-bundle.ts`, LEDGER IN THE PANEL).
 */
import { RTL_PREFIX, sourceIdOf } from './rtl-source-id';

/** A whole def renamed: `def` is the OLD id, `to` the new (`ComponentRename` says what an update does with it). */
export type DefRename = { readonly def: string; readonly kind: 'def'; readonly to: string; readonly issue: number };

export const DEF_RENAMES: readonly DefRename[] = [
  // #2759 PR 3 — Tab is renamed Tab item (owner decision Q353). It is Tabs' slot item, so it stays unprefixed (Q394 A).
  { def: 'tab', kind: 'def', to: 'tab-item', issue: 2759 },
  // #3148 (owner decision Q847 A) — BrandMark is ProviderLogo: the sets are third-party providers' logos, not the
  // design system's own brand. Each mark is a single top-level component, so an update renames `brand-mark/<kind>/<name>`
  // to `provider-logo/<kind>/<name>` in place, every component keeping its id. The ledger's #2343 entries were written
  // under the old id and name the new one, as entries after a def rename do.
  { def: 'brand-mark', kind: 'def', to: 'provider-logo', issue: 3148 },
  // #4113 (owner decision OD-I1 A): Image placeholder became Image. Its #2759 part entry names the new id.
  { def: 'image-placeholder', kind: 'def', to: 'image', issue: 4113 },
  { def: 'page-nav-item', kind: 'def', to: 'nav-item', issue: 4981 },
  // #5629 (owner decision C, 2026-12-22) — Flush icon button is one component with a `tone` axis; the neutral set is
  // renamed into it (the ledger's `combine` entry says the rest).
  { def: 'flush-icon-button-neutral', kind: 'def', to: 'flush-icon-button', issue: 5629 },
];

/** The id a def has now, the `def` rows of `rows` followed (`a` → `b` → `c` resolves to `c`), a right-to-left set's
 *  prefix kept. The id itself when nothing renames it. A cycle is a ledger error, refused by throwing. */
export const followDefRenames = (id: string, rows: readonly { readonly def: string; readonly kind: string }[] = DEF_RENAMES): string => {
  let at = sourceIdOf(id);
  const seen = new Set([at]);
  for (;;) {
    const next = rows.find((r): r is DefRename => r.kind === 'def' && r.def === at);
    if (!next) return (RTL_PREFIX.exec(id)?.[0] ?? '') + at;
    if (seen.has(next.to)) throw new Error(`COMPONENT_RENAMES: the def renames from '${id}' loop back to '${next.to}'`);
    seen.add(next.to);
    at = next.to;
  }
};
