/**
 * WHAT ONE DRAW ASKS THE HOST FOR AGAIN AND AGAIN (#6122): a variable by the end of its name, and a font. Each read of a
 * variable's name crosses into Figma, and a panel looks variables up hundreds of times in a list of hundreds.
 *
 * Both last for ONE draw, made beside the list the draw reads, so nothing here outlives the file it was read from.
 */

/** Finds the first of `all` named `tail`, or whose path ends in it, reading each name off the host at most once. */
export const tailFinder = <T extends { name: string }>(all: readonly T[]): ((tail: string) => T | undefined) => {
  const names: string[] = [];
  const at = new Map<string, number>();
  return (tail) => {
    let i = at.get(tail);
    if (i === undefined) at.set(tail, (i = all.findIndex((v, k) => { const n = (names[k] ??= v.name); return n === tail || n.endsWith(`/${tail}`); })));
    return all[i];
  };
};

/** The variables a layer is bound to: every one but a brand's own (`pds3/brand/light/color/…`, hidden from publishing). In a file
 *  with an added brand each role has one for each mode, whose path ends as the role's does, and none of them follows the mode. */
export const boundable = <T extends { name: string; hiddenFromPublishing?: boolean }>(all: readonly T[]): T[] =>
  all.filter((v) => !(v.name.split('/')[1] === 'brand' && v.hiddenFromPublishing === true));

/** Loads a font, once per face. A face the host refuses is asked for again, so each text that needs it still says so. */
export const fontLoader = (api: { loadFontAsync(font: { family: string; style: string }): Promise<void> }): ((font: { family: string; style: string }) => Promise<void>) => {
  const loaded = new Set<string>();
  return async ({ family, style }) => {
    const key = JSON.stringify([family, style]);
    if (loaded.has(key)) return;
    await api.loadFontAsync({ family, style });
    loaded.add(key);
  };
};
