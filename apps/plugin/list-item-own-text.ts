/**
 * LIST ITEM AS IT WAS BEFORE ITS TEXT BECAME A NESTED TITLE (#2456), for the update suites: the text the item's own layer
 * behind a `label` property, in the same cell. It is today's def with those facts typed back, so everything else stays the
 * shipped one. A file built before the change holds this set.
 */
import { componentDefs, type ComponentDef } from '@prism3/engine/components';

const now = componentDefs.find((d) => d.id === 'list-item')!;
const { title: _title, row, textCell, ...parts } = now.anatomy!.parts as Record<string, Record<string, unknown>>;

export const listItemOwnText = {
  ...now,
  anatomy: { ...now.anatomy!, parts: {
    row: { ...row, firstLine: { ...(row.firstLine as object), text: 'label' } },
    ...parts,
    textCell: { ...textCell, children: ['label'] },
    label: { kind: 'text', type: 'size.{size}.text', wrap: true, note: 'The item text.' },
  } },
  figmaProperties: { ...now.figmaProperties!, texts: { children: { part: 'label', default: 'List item', figmaName: 'label' }, ...now.figmaProperties!.texts } },
  composition: { ...now.composition!, composesWith: [] },
} as unknown as ComponentDef;
