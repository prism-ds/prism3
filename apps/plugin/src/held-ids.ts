/** Where the stamp of what the last Theme left is kept (`file-moved.ts` writes it and compares it). Its own file, so the pre-flight can ask which
 *  variables it names without the rest. */
export const HELD_KEY = 'themeHeld';
export const heldPart = (i: number): string => `${HELD_KEY}.${i}`;
/** The variables and styles the last Theme left here as its own, by id, or null when it left no stamp that reads (#7105). None, for a stamp from before `own`: that one holds
 *  every variable in Prism3's collections, a person's too, and the Theme that left it gave each of its own a description or a code name. */
export const heldIds = (root: { getSharedPluginData(namespace: string, key: string): string }): ReadonlySet<string> | null => {
  try {
    const ix = JSON.parse(root.getSharedPluginData('prism3', HELD_KEY) || 'null') as { v?: unknown; parts?: unknown; own?: unknown } | null;
    if (ix?.v !== 1 || typeof ix.parts !== 'number') return null;
    if (!ix.own) return new Set();
    let text = '';
    for (let i = 0; i < ix.parts; i++) text += root.getSharedPluginData('prism3', heldPart(i));
    return new Set(Object.keys((JSON.parse(text) as { r: object }).r));
  } catch { return null; }
};
