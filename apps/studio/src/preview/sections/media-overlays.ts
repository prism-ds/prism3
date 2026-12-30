/** Color › Surfaces & fills' Media overlays section (#1151, owner decision A, 2026-12-27): the six media veils,
 *  `veil.{light,dark}.{subtle,medium,strong}`, right after Scrim. Each is its wash over a sample picture, with text
 *  on it. Read-only: the engine derives these, the same in every mode, so there is no control for them.
 *
 *  THE TEXT is white over a dark veil and black over a light one, the two inks the engine derives each polarity
 *  against (`modes.ts`, MEDIA VEIL), not a role of the brand's. No ratio badge: the ground is a picture.
 *
 *  THE PICTURE is drawn here, not a photograph: the studio ships no image files. A bright sky and sun over dark hills,
 *  so each wash is read against light and dark at once. It is not brand color: it stays the same for every brand. */
import { el, hook, palSection, specimen, subHead, type SgCtx } from './kit';

const PICTURE = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">'
  + '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d7fc4"/><stop offset="1" stop-color="#f6e7c8"/></linearGradient></defs>'
  + '<rect width="320" height="180" fill="url(#s)"/><circle cx="232" cy="62" r="26" fill="#fffdf2"/>'
  + '<ellipse cx="78" cy="48" rx="46" ry="11" fill="#fff" opacity=".85"/><ellipse cx="112" cy="40" rx="28" ry="10" fill="#fff" opacity=".85"/>'
  + '<path d="M0 118 60 82l52 30 56-42 74 52 40-24 38 20v62H0z" fill="#56708a"/>'
  + '<path d="M0 138 70 112l74 34 66-30 110 34v30H0z" fill="#2f4a3a"/>'
  + '<path d="M0 162c60-22 120 6 190-6s96-4 130 6v18H0z" fill="#16241b"/></svg>')}")`;

/** The inks the engine derives each polarity against. */
const INK = { light: '#000', dark: '#fff' } as const;

const RUNGS = ['subtle', 'medium', 'strong'] as const;

const card = (c: SgCtx, polarity: 'light' | 'dark', rung: string): HTMLElement => {
  const k = `veil.${polarity}.${rung}`;
  const cw = el('div', 'sg-cw');
  const pic = hook(el('div', 'sg-card sg-mediacard'), 'media-picture');
  Object.assign(pic.style, { padding: '0', overflow: 'hidden', background: `${PICTURE} center / cover` });
  const wash = c.painted(hook(el('div'), 'media-wash'), k, 'background');
  Object.assign(wash.style, { background: c.paint(c.cur, k), width: '100%', flex: '1', display: 'flex', alignItems: 'flex-end', padding: '14px', fontWeight: '600', color: INK[polarity] });
  wash.append(specimen(el('div', 'sg-lab', 'Sample text')));
  pic.append(wash);
  cw.append(pic, c.pills(...c.chip(k)));
  return cw;
};

export const mediaOverlaysSection = (c: SgCtx, desc: string): HTMLElement => {
  const sec = palSection('Media overlays', desc);
  sec.dataset.sgSection = 'media-overlays';   // the shared-section marker (`kit.ts`'s header)
  for (const [head, polarity] of [['Light', 'light'], ['Dark', 'dark']] as const) {
    sec.append(subHead(head), c.grid(3, RUNGS.map((rung) => card(c, polarity, rung))));
  }
  return sec;
};
