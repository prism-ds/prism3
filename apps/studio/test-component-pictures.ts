/**
 * WHICH MODES A PICTURE CAN SHOW, AND WHEN IT IS DRAWN AGAIN (#5484 round two, PR B), over `state/component-pictures.ts`.
 *
 *   npx tsx test-component-pictures.ts
 *
 * The expected modes are typed from the owner's decision (2026-12-24): light first, only the modes the brand has, and in a
 * file with several brands the brand being worked on.
 */
import { brandTheme, type BrandInput, type Theme } from '@prism3/engine';
import { BRANDS } from './src/state/store';
import { componentPictures, pictureModes, providePictures } from './src/state/component-pictures';

let executed = 0, failed = 0;
const ok = (pass: boolean, name: string): void => { executed++; if (!pass) { failed++; console.error(`✗ ${name}`); } };
const shown = (modes: string[], custom: Theme['customModes'], at: string): string => pictureModes(modes, custom, at).map((m) => `${m.mode}:${m.label}`).join(' ');

ok(shown(['light'], undefined, 'light') === 'light:Light', 'MODES: a brand with light alone has one mode, so no switch');
ok(shown(['light', 'dark'], undefined, 'dark') === 'light:Light dark:Dark', 'MODES: light is first whichever mode another page previews');
ok(!/hc-/.test(shown(['light', 'dark'], undefined, 'light')), 'MODES: a mode the brand does not have is not offered');
const two = [{ name: 'brand-b-light', base: 'light', brand: 'brand-b' }, { name: 'brand-b-dark', base: 'dark', brand: 'brand-b' }] as unknown as Theme['customModes'];
const all = ['light', 'dark', 'brand-b-light', 'brand-b-dark'];
ok(shown(all, two, 'dark') === 'light:Light dark:Dark', 'BRAND: the file\'s own brand shows its own modes');
ok(shown(all, two, 'brand-b-dark') === 'brand-b-light:Light brand-b-dark:Dark', 'BRAND: working on an added brand shows that brand, light first');

const input = BRANDS.aurora as BrandInput, theme = brandTheme(input);
ok(componentPictures(input, theme) === null, 'HOST: a host that provides no drawer shows no picture');
let made = 0, drew = 0;
providePictures(() => { made++; return { axes: () => ({}), html: (id, c) => { drew++; return `${id} ${JSON.stringify(c)}`; } }; });
componentPictures(input, theme)!.html('tag'); componentPictures(input, theme)!.html('tag');
ok(made === 1 && drew === 1, `KEPT: a picture is drawn once for a brand (${made} drawers, ${drew} drawings)`);
componentPictures(input, theme)!.html('tag', { state: 'hover' });
ok(drew === 2, 'KEPT: another state is another picture');
componentPictures(input, brandTheme({ ...input, tagStyle: 'underline' }))!.html('tag');
ok(made === 2 && drew === 3, 'KEPT: a changed brand draws again');

console.log(`\n${executed - failed}/${executed} component-pictures assertions passed.`);
if (failed) process.exit(1);
