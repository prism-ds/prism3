/** TESTS ONLY: Banner as built before its glyph and close button sat in cells (#5047, one-line centering). The root is
 *  top-aligned over the bare glyph, the content and the bare close button, and `icon` and `close` switch those two
 *  directly. Typed here, never read off the live def, so the old-Banner fixtures in `test.ts` and the plugin's tests keep
 *  the shape a file already holds whatever the def does next. */
import type { ComponentDef } from '../component-schema';

export const uncelled = (def: ComponentDef): ComponentDef => {
  const { iconCell: _i, iconLine: _il, closeCell: _c, closeLine: _cl, ...parts } = def.anatomy!.parts as Record<string, any>;
  const { stackCentered: _g, ...toneGlyph } = parts.toneGlyph, { stackCentered: _x, ...close } = parts.close;
  const { 'close-size': _s, ...tokens } = def.tokens;
  const booleans = def.figmaProperties!.booleans as Record<string, any>;
  return {
    ...def, tokens,
    anatomy: { ...def.anatomy!, parts: { ...parts,
      container: { ...parts.container, layout: { ...parts.container.layout, align: 'start' }, children: ['toneGlyph', 'content', 'close'] },
      toneGlyph: { ...toneGlyph, optional: true }, close: { ...close, optional: true } } },
    figmaProperties: { ...def.figmaProperties!, booleans: { ...booleans, icon: { part: 'toneGlyph', default: true }, dismissible: { part: 'close', default: false, figmaName: 'close' } } },
  } as ComponentDef;
};
