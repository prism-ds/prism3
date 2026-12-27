/**
 * WHICH COMPONENT A SET COMES FROM, BY ITS NAME (#6529). `rtl/text-field` and `_rtl/field-label` are drawn from the
 * component they are named for (`rtl-plan.ts`).
 *
 * A FILE OF ITS OWN, IMPORTING NOTHING. The plugin's panel asks this and nothing else about a rename, so beside the
 * rename ledger it took the whole ledger into the panel's bundle (`lint-release-bundle.ts`, LEDGER IN THE PANEL).
 */
export const RTL_PREFIX = /^_?rtl\//;
/** The component a set comes from: `rtl/text-field` → `text-field`, `_rtl/icon` → `icon`, and any other id itself. */
export const sourceIdOf = (id: string): string => id.replace(RTL_PREFIX, '');
