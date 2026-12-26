/**
 * The plugin's component pictures (#5484 round two, PR B): drawn here, in the iframe, from the definitions this bundle
 * already carries, and provided to the shared studio UI before it boots (`entry.ts` imports this module first), the same
 * way `component-catalog.ts` provides the catalog. Figma's thread is never asked, so a picture waits on nothing.
 */
import { drawPicture } from '@prism3/engine';
import { brandMaterializer, pictureSource } from '@prism3/engine/components';
import { providePictures } from '../../../studio/src/state/component-pictures';

providePictures((input, theme) => {
  const source = pictureSource(brandMaterializer(input, theme));
  return { axes: source.axes, html: (id, coord) => { const n = source.member(id, coord); return n && drawPicture(n); } };
});
