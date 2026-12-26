/**
 * The plugin's component pictures (#5484 round two, PR B): drawn here, in the iframe, from the definitions this bundle
 * already carries, and provided to the shared studio UI before it boots (`entry.ts` imports this module first), the same
 * way `component-catalog.ts` provides the catalog. Figma's thread is never asked, so a picture waits on nothing.
 *
 * A right-to-left set has no picture and no states here (#5510): `pictureSource` reads the component registry, which holds
 * none of them, and the panel draws no Arabic type yet. The panel says so in words, as for any set with no picture.
 */
import { drawPicture } from '@prism3/engine';
import { brandMaterializer, pictureSource } from '@prism3/engine/components';
import { rtlEntry } from '../../../studio/src/state/component-catalog';
import { providePictures } from '../../../studio/src/state/component-pictures';

providePictures((input, theme) => {
  const source = pictureSource(brandMaterializer(input, theme));
  return { axes: (id) => (rtlEntry(id) ? {} : source.axes(id)), html: (id, coord) => { const n = rtlEntry(id) ? null : source.member(id, coord); return n && drawPicture(n); } };
});
