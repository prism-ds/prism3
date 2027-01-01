/** Where the stamp of what the last Theme left is kept (`file-moved.ts` writes it and compares it). Its own file, so the pre-flight can ask which
 *  variables it names without the rest. */
export const HELD_KEY = 'themeHeld';
export const heldPart = (i: number): string => `${HELD_KEY}.${i}`;
/** The variables and styles the last Theme left here as its own, by id, or null when it left no stamp that reads (#7105). The stamp holds a person's variables in Prism3's collections too, and
 *  lists those (`o`). None, for one from before the list: it can't say whose is whose, and the Theme that left it gave each of its own a description or a code name. */
export const heldIds = (root: { getSharedPluginData(namespace: string, key: string): string }): ReadonlySet<string> | null => {
  try {
    const ix = JSON.parse(root.getSharedPluginData('prism3', HELD_KEY) || 'null') as { v?: unknown; parts?: unknown } | null;
    if (ix?.v !== 1 || typeof ix.parts !== 'number') return null;
    let text = '';
    for (let i = 0; i < ix.parts; i++) text += root.getSharedPluginData('prism3', heldPart(i));
    const { r, o } = JSON.parse(text) as { r: object; o?: readonly string[] };
    return new Set(o ? Object.keys(r).filter((id) => !o.includes(id)) : []);
  } catch { return null; }
};
