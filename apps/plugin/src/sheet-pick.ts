/**
 * WHAT DOCS' STRIP SAYS OF THE SELECTION (#4882, build brief PR 11): the component a sheet would be drawn for, and the sheets on
 * this page. Read as the selection moves, so it stays small: the component is found as the draw finds it (`targetOf`), and only
 * its name and its stamps are read, never its layers. It loads no page, imports nothing and writes nothing.
 */
import { sourceIdOf } from '@prism3/engine';
import { targetOf } from './component-facts';
import { definitionOf } from './component-records';
import { sameComponent, sheetsHere } from './component-sheet';
import type { SheetPick } from './component-sheet-model';
import { STAMP_SHAPE } from './member-baseline';
import { NS } from './persist-figma';
import { specLead } from './spec-panel';
import { STAMP_KEY } from './write-components';

type Live = { type: string; id: string; name: string; key?: string; remote?: boolean; children?: readonly Live[]; getSharedPluginData?(ns: string, key: string): string };

export const readPick = async (page: { readonly selection: readonly unknown[]; readonly children: readonly unknown[] }): Promise<SheetPick> => {
  const sheets = sheetsHere(page), found = page.selection.length === 1 ? await targetOf(page.selection[0]) : '';
  if (typeof found === 'string') return { picked: null, sheets: sheets.length };
  const t = found.target as Live, tag = { id: t.id, name: t.name, ...(t.key ? { key: t.key } : {}) };
  const ours = (t.type === 'COMPONENT_SET' ? t.children ?? [] : [t]).some((m) => STAMP_SHAPE.test(m.getSharedPluginData?.(NS, STAMP_KEY) ?? ''));
  const def = ours && !t.remote && t.type === 'COMPONENT_SET' ? definitionOf(t) : null;
  return { picked: { name: t.name, ours, library: t.remote === true, drawn: sheets.some((s) => sameComponent(s, tag)), ...(def ? { lead: specLead(sourceIdOf(def)) } : {}) }, sheets: sheets.length };
};
