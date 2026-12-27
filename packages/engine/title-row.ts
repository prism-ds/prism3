/**
 * Prism3 engine — THE TITLE ROW (#2456, owner decision Q-TR1): the parts that set a glyph beside a nested `Title`, centered on
 * the title's first line. Toast is built with it. Two hosts nest Title in cells of their own instead: List.Item, whose bullet and
 * number sit in a marker column one line tall, bound to the line's own variable; and Banner, whose glyph, text and close button
 * line up on the text's first baseline (#5047), which holds with the title off, where this row has nothing to center on.
 *
 *   row (top-aligned, `firstLine`)
 *     glyphCell — the HOST's glyph parts, named explicitly so the brand icon map and the host's ink reach them
 *     titleCell — one nested Title
 *
 * It returns parts, not a component: spread them into `anatomy.parts` beside the host's own. The host writes the glyph
 * parts, binds the glyph's size key, lists `title` in `composesWith`, and keeps its padding off both cells, which `firstLine`
 * pads itself. The validator holds all of that by name (`firstLine`'s rules), and `test.ts` holds Toast's row (`#2456 title/row`).
 */
import type { BoxPart, NestPart, PartDef } from './component-schema';

/** Title's coordinate on a host: every axis stated, so none falls to Figma's first member by accident. */
export type TitleCoordinate = { ramp: 'label' | 'body'; size: 'x-small' | 'small' | 'medium' | 'large'; weight: 'regular' | 'bold'; surface: 'default' | 'inverse' };

export interface TitleRow {
  /** The row's part name, and the host's own fields on it: the gap, its width and fill, padding, paint, note. */
  row: { name: string } & Omit<BoxPart, 'kind' | 'layout' | 'children' | 'firstLine'> & { sizing?: NonNullable<BoxPart['layout']>['sizing'] };
  /** The binding key of the glyph's size, and the host's parts in the cell. Every child has to bind that key as its `size`: the
   *  validator checks each one, so a text child, which has no size, is refused. */
  glyph: { size: string; children: string[] } & Pick<BoxPart, 'presentWhen' | 'note'>;
  title: { variant: TitleCoordinate; text?: string; note?: string };
}

export const titleRow = ({ row, glyph, title }: TitleRow): Record<string, PartDef> => {
  const { name, sizing = { x: 'fill', y: 'hug' }, ...host } = row;
  const { size, children, note: glyphNote, ...gate } = glyph;
  const { variant, text, note } = title;
  const nest: NestPart = { kind: 'nest', nests: 'title', crossAxisFill: true, nesting: { kind: 'nest-fixed', variant: { ...variant } }, ...(text === undefined ? {} : { overrides: { texts: { title: text } } }), note: note ?? 'The title. It wraps under itself, never under the glyph.' };
  return {
    [name]: {
      kind: 'box',
      ...host,
      layout: { direction: 'row', align: 'start', justify: 'start', sizing },
      firstLine: { glyph: size, text: 'title', glyphCell: 'glyphCell', textCell: 'titleCell' },
      children: ['glyphCell', 'titleCell'],
    },
    glyphCell: {
      kind: 'box',
      role: 'presentation',
      ...gate,
      layout: { direction: 'row', align: 'start', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
      children,
      note: glyphNote ?? 'Holds the glyph, centered on the first line of the title.',
    },
    titleCell: {
      kind: 'box',
      role: 'presentation',
      grow: true,
      layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
      children: ['title'],
      note: 'Holds the title, so the space that centers its first line hides with it.',
    },
    title: nest,
  };
};
