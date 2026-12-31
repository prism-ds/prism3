/**
 * A WRITE THAT MOVES TEXT TO ANOTHER FONT, WITH THE FACES FIGMA STANDS IN FOR IT (#6873). A font that lacks a character is
 * drawn in another one Figma picks, and Figma refuses the write until that one is loaded too: with an Arabic font, a label's
 * Latin letters came from "Noto Sans SemiBold" and its symbol from "Noto Sans Symbols2 Regular". Nothing says which before
 * the write, so the refusal is read: each face it names is loaded, and the write is made again while it names new ones.
 */
type Face = { family: string; style: string };

/** The faces a refusal names. Figma's advice gives the family and style apart. A quoted name alone doesn't say where the
 *  family ends, so every split of it is tried, and only a real one loads. Lockstep with the paste executor (`__faced`). */
const facesIn = (why: string): Face[] => {
  if (!/unloaded font/i.test(why)) return [];
  const out: Face[] = [];
  why.replace(/family: "([^"]+)", style: "([^"]+)"/g, (m, family: string, style: string) => { out.push({ family, style }); return m; });
  const told = out.map((f) => `${f.family} ${f.style}`);
  why.replace(/\{[^}]*\}/g, '').replace(/"([^"]+)"/g, (m, name: string) => {
    const w = told.includes(name) ? [] : name.split(' ');
    for (let i = w.length - 1; i > 0; i--) out.push({ family: w.slice(0, i).join(' '), style: w.slice(i).join(' ') });
    return m;
  });
  return out;
};

/** Make `write`, which must be safe to make twice. A refusal that names no new face is the caller's, as Figma threw it. */
export const withFaces = async <T>(load: (f: Face) => Promise<unknown>, write: () => T): Promise<T> => {
  const tried = new Set<string>();
  for (;;) {
    try { return write(); }
    catch (err) {
      const named = facesIn(String((err as { message?: unknown } | null)?.message ?? err)).filter((f) => !tried.has(`${f.family}|${f.style}`));
      if (!named.length) throw err;
      for (const f of named) {
        tried.add(`${f.family}|${f.style}`);
        try { await load(f); } catch { /* not a real split, or not installed: Figma names it again, and that is thrown */ }
      }
    }
  }
};
