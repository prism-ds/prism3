/**
 * WHETHER A COMPONENT'S USAGE SHEETS ARE AS DRAWN (#7135), now that a brand can write its own words in places on them (`brand-words.ts`).
 *
 *   `sheetsRead`   the sheets but for those places: what a draw asks, since it carries the words on
 *   `usageRead`    and the places too: what everything else asks, so sheets with a brand's words on them are somebody's
 *
 * Apart from `doc-panel.ts`, whose prints this reads with, because the component executor reaches that file and none of this.
 */
import { WORDS_PRINT, apart, isBlank, placesOn } from './brand-words';
import { DOC_PANEL_NS, panelPrint, panelRead, printMatches, type PNode } from './doc-panel';
import type { Mains, Reading } from './shown-words';

export const sheetsRead = (n: PNode, mains?: Mains): Promise<Reading> => panelRead(apart(n), mains);
/** The print `sheetsRead` holds them to. */
export const sheetsPrint = (n: PNode, mains?: Mains): Promise<string> => panelPrint(apart(n), false, mains);
/** The places on `n` that somebody wrote in. One whose words were all taken out is not: there is nothing to keep. `among`: of these. */
export const writtenPlaces = async (n: PNode, mains?: Mains, among: readonly PNode[] = placesOn(n)): Promise<PNode[]> => {
  const out: PNode[] = [];
  for (const p of among) if (!p.removed && !isBlank(p) && !(await printMatches(p, p.getSharedPluginData?.(DOC_PANEL_NS, WORDS_PRINT) ?? '', mains))) out.push(p);
  return out;
};
export const usageRead = async (n: PNode): Promise<Reading> => { const was = await sheetsRead(n); return was !== 'edited' && (await writtenPlaces(n)).length ? 'edited' : was; };
export const usageUnedited = async (_api: unknown, n: PNode): Promise<boolean> => (await usageRead(n)) === 'same';
