/**
 * A text variable exports as an easing curve only when its name says easing and its value is a curve (prism3 #5938).
 *
 * "ease" was matched anywhere in the name, before the font scopes, so `font/family/release` and `copy/increase`
 * exported as `cubicBezier` `[0, 0, 1, 1]` and lost their text. Driven through the real exporter, with every
 * expected type and value typed here.
 */

import { describe, test, expect } from '../../test-harness';
import { TokenExporter } from '../../src/plugin/exporter';

const LINEAR = [0, 0, 1, 1];
const collection: any = {
  id: 'c1',
  name: 'core',
  defaultModeId: 'm1',
  modes: [{ modeId: 'm1', name: 'Default' }],
};

/** Exports one text variable per row, and returns `[type, value]` for each name. */
function exported(rows: [name: string, value: unknown, scopes?: string[]][]) {
  const vars = rows.map(([name, value, scopes], i) => ({
    id: `v${i}`,
    name,
    resolvedType: 'STRING',
    valuesByMode: { m1: value },
    scopes: scopes || [],
    description: '',
    variableCollectionId: 'c1',
  }));
  const exporter = new TokenExporter({ tokenNameCase: 'preserve' } as never);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const file = (exporter as any).buildDTCGFile(collection, collection.modes[0], vars, vars) as any;
  return rows.map(([name]) => {
    const token = name.split('/').reduce((at, key) => at[key], file);
    return [token.$type, token.$value];
  });
}

describe('a text variable is an easing curve by a whole word of its name, and by its value', () => {
  test('a font family keeps its name when "ease" sits inside a word', () => {
    expect(exported([['font/family/release', 'Inter', ['FONT_FAMILY']]])).toEqual([['fontFamily', 'Inter']]);
  });

  test('copy keeps its text when "ease" sits inside a word', () => {
    expect(exported([['copy/increase', 'Add one'], ['copy/pleased', 'Thank you']])).toEqual([
      ['string', 'Add one'],
      ['string', 'Thank you'],
    ]);
  });

  test('a name with "ease" inside a word is text even when the text is a curve\'s name', () => {
    expect(exported([['copy/release', 'Linear']])).toEqual([['string', 'Linear']]);
  });

  test('a font scope comes before an easing word', () => {
    expect(exported([['type/curve/family', 'Linear', ['FONT_FAMILY']], ['type/ease/cut', 'Bold', ['FONT_STYLE']]])).toEqual([
      ['fontFamily', 'Linear'],
      ['fontWeight', 700],
    ]);
  });

  test('an easing word with a value that is not a curve keeps the text', () => {
    expect(exported([['copy/timing/opening', 'Open 9 to 5'], ['motion/easing/bounce', 'spring(1, 80, 10)']])).toEqual([
      ['string', 'Open 9 to 5'],
      ['string', 'spring(1, 80, 10)'],
    ]);
  });

  test('an easing named by any of its words is still a curve', () => {
    const names = ['motion/ease', 'motion/ease-in', 'motion/easeOut', 'motion/easeinout', 'motion/easing/standard', 'motion/timingFunction', 'motion/timing-fn', 'motion/curves/a', 'motion/cubic-bezier/a', 'motion/easeInOutQuad', 'motion/standardEasing', 'EASE/A'];
    const curve = 'cubic-bezier(0.2, 0, 0, 1)';
    expect(exported(names.map(n => [n, curve]))).toEqual(names.map(() => ['cubicBezier', [0.2, 0, 0, 1]]));
    // `linear` could be copy, so here the words alone decide, humps included.
    expect(exported([['motion/standardEasing', 'linear'], ['motion/myEaseCurve', 'ease']])).toEqual([['cubicBezier', LINEAR], ['cubicBezier', [0.25, 0.1, 0.25, 1]]]);
    expect(exported([['motion/easing/linear', 'linear']])).toEqual([['cubicBezier', LINEAR]]);
  });

  test('an easing word run into another word is a curve when the value can only be one', () => {
    const names = ['motion/easeincubic', 'motion/easeoutback', 'motion/standardeasing', 'motion/easingdefault', 'motion/motioncurve', 'motion/transitiontiming'];
    expect(exported(names.map(n => [n, 'cubic-bezier(0.2, 0, 0, 1)']))).toEqual(names.map(() => ['cubicBezier', [0.2, 0, 0, 1]]));
    expect(exported([['motion/easeoutsoft', 'ease-out']])).toEqual([['cubicBezier', [0, 0, 0.58, 1]]]);
  });

  test('a run-together easing name is a curve when it holds linear or ease (#6137)', () => {
    const ease = [0.25, 0.1, 0.25, 1];
    expect(exported([
      ['motion/easelinear', 'linear'], ['motion/easeinquad', 'linear'], ['motion/standardeasing', 'linear'], ['motion/easeinback', 'ease'],
      ['brand/easeoutquint', 'linear'], ['brand/easingdefault', 'ease'], ['brand/mybezier', 'linear'],
    ])).toEqual([
      ['cubicBezier', LINEAR], ['cubicBezier', LINEAR], ['cubicBezier', LINEAR], ['cubicBezier', ease],
      ['cubicBezier', LINEAR], ['cubicBezier', ease], ['cubicBezier', LINEAR],
    ]);
    // The same words in copy stay text.
    const copy = ['copy/release', 'copy/increasing', 'copy/diseases', 'copy/easement', 'copy/pleasing', 'copy/emotion/release'];
    expect(exported(copy.map(n => [n, 'Linear']))).toEqual(copy.map(() => ['string', 'Linear']));
  });

  test('copy that quotes a curve keeps its text (#6137)', () => {
    const notes = 'Uses cubic-bezier(0.2, 0, 0, 1) now';
    const names = ['copy/release/notes', 'copy/timing/notes', 'motion/easing/notes'];
    expect(exported(names.map(n => [n, notes]))).toEqual(names.map(() => ['string', notes]));
    // Alone, whatever the spaces, the case or a closing semicolon, it is the curve.
    const alone = ['cubic-bezier(0.2, 0, 0, 1)', '  Cubic-Bezier( .2,0,0,1 ) ', 'cubic-bezier(0.2, 0, 0, 1);'];
    expect(exported(alone.map((v, i) => [`motion/easing/e${i}`, v]))).toEqual(alone.map(() => ['cubicBezier', [0.2, 0, 0, 1]]));
  });

  test('an alias to a variable the export does not hold goes by its name', () => {
    const gone = { type: 'VARIABLE_ALIAS', id: 'gone' };
    expect(exported([['motion/easing/away', gone], ['copy/release', gone]]).map(([type]) => type)).toEqual(['cubicBezier', 'string']);
  });

  test('an easing alias is a curve alias, and one to text is a text alias', () => {
    expect(exported([
      ['motion/easing/standard', 'ease-out'],
      ['motion/easing-role/default', { type: 'VARIABLE_ALIAS', id: 'v0' }],
      ['copy/easing', 'Easing'],
      ['copy/easing-label', { type: 'VARIABLE_ALIAS', id: 'v2' }],
    ])).toEqual([
      ['cubicBezier', [0, 0, 0.58, 1]],
      ['cubicBezier', '{motion.easing.standard}'],
      ['string', 'Easing'],
      ['string', '{copy.easing}'],
    ]);
  });
});
