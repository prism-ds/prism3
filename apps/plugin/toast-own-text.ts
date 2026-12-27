/**
 * TOAST AS IT WAS BEFORE ITS MESSAGE BECAME A NESTED TITLE (#2456), for the update suites: the message the toast's own text
 * behind a `message` property, and the glyph centered in a cell one line tall. It is today's def with those facts typed back,
 * so everything else stays the shipped one. A file built before the change holds this set.
 */
import { componentDefs, type ComponentDef } from '@prism3/engine/components';

const now = componentDefs.find((d) => d.id === 'toast')!;
const { titleCell: _cell, title: _title, content, ...parts } = now.anatomy!.parts as Record<string, Record<string, unknown>>;
const { firstLine: _line, ...row } = content;

export const toastOwnText = {
  ...now,
  tokens: { ...now.tokens, label: 'color.inverse.text.primary', type: 'type.body.sm.default', 'glyph-cell': 'type.body.sm.line-box' },
  anatomy: { ...now.anatomy!, parts: {
    ...parts,
    content: { ...row, children: ['glyphCell', 'message'] },
    glyphCell: { ...parts.glyphCell, minHeight: 'glyph-cell', layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'hug', y: 'hug' } } },
    message: { kind: 'text', type: 'type', wrap: true, note: 'The message.' },
  } },
  figmaProperties: { ...now.figmaProperties!, texts: { message: { part: 'message', default: 'Status message' } } },
  composition: { ...now.composition!, composesWith: ['button', 'flush-icon-button'] },
} as unknown as ComponentDef;
