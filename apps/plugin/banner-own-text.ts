/**
 * BANNER AS IT WAS BEFORE ITS TITLE BECAME A NESTED TITLE (#2456), for the update suites: the title the banner's own text layer
 * behind a `↳ title text` property, and no icon on the neutral tone (#3038). It is today's def with those facts typed back, so everything else stays the shipped one. A
 * file built before the change holds this set.
 */
import { componentDefs, type ComponentDef } from '@prism3/engine/components';

const now = componentDefs.find((d) => d.id === 'banner')!;
const { neutralIconCell: _cell, neutralIconLine: _line, neutralGlyph: _glyph, ...parts } = now.anatomy!.parts;
const { neutralIcon: _switch, ...booleans } = now.figmaProperties!.booleans!;

export const bannerOwnText = {
  ...now,
  tokens: { ...now.tokens, 'title-type': 'type.body.md.strong' },
  typeWeight: { group: 'body', intent: 'bold', keys: ['title-type'] },
  anatomy: { ...now.anatomy!, parts: { ...parts, container: { ...parts.container!, children: ['iconCell', 'content', 'closeCell'] }, title: { kind: 'text', type: 'title-type', wrap: true, note: 'The title.' } } },
  figmaProperties: { ...now.figmaProperties!, panelFirst: ['icon'], booleans, texts: { title: { part: 'title', default: 'Title', figmaName: '↳ title text' }, ...now.figmaProperties!.texts } },
  composition: { ...now.composition!, composesWith: ['button', 'flush-icon-button', 'link'] },
} as unknown as ComponentDef;
