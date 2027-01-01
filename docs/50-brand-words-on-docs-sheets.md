# A brand's own words on the docs sheets

**Status:** built (#7135 step 5, decision Q7135.5 A). The skill that uses it is #7132.

## Decided (2027-01-01, #7135): what changes with the component is drawn, and what changes with the client is written by a person or an agent

The plugin draws what changes when the component changes. A person or an agent writes what changes when the client changes (Q7135.1 A).
A brand's words stand in for the definition's, one place at a time (Q7135.5 A). This page says where those words go on a component's usage sheets, how an agent finds and fills each place, and what the next update
does with them.

## The four places

| Place | `brandWords` | Sheet | Before anybody writes in it |
|---|---|---|---|
| About | `about` | Overview, narrow column | The definition's words |
| When to use | `use` | Overview, narrow column | The definition's words |
| When not to use | `avoid` | Overview, narrow column | The definition's words, as a list |
| Examples | `examples` | Guidance, first section | Nothing. The layer is hidden and empty |

Words in a place stand in for the definition's, one place at a time. A place nobody wrote in keeps the definition's words and goes on
changing with them.

Each place is a frame named "Brand words: …". Go by its mark and never by its name, which may be reworded.

## Find a place

Every place carries shared plugin data in the namespace `prism3`:

| Key | What it holds |
|---|---|
| `brandWords` | Which place it is: `about`, `use`, `avoid` or `examples` |
| `brandWordsOurs` | The definition's words for it, as plain text. Empty for `examples` |
| `brandWordsPrint` | How it was drawn. Prism3's own: don't write it |

```js
const sheets = page.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: 'prism3', keys: ['docPanel'] } })
  .find((f) => { const t = JSON.parse(f.getSharedPluginData('prism3', 'docPanel')); return t.state === 'live' && t.def === 'button' && t.id === f.id; });
const place = (id) => sheets.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: 'prism3', keys: ['brandWords'] } })
  .find((f) => f.getSharedPluginData('prism3', 'brandWords') === id);
```

- **`def` is the family's lead.** Button's sheets cover Button.Destructive, Button.Neutral and Button.Group too.
- **`t.id === f.id`** leaves out a copy somebody made of the sheets, which is theirs. In a docs file, where every sheet is a copy, leave that
  test out and go by the page.
- **Don't write in Earlier docs.** What is there was set aside, and its tag says `kept`.

## Fill About, When to use and When not to use

The place holds one copy of the `_Docs-text` part. Load the fonts its texts use, then set its words:

```js
const at = place('about'), note = at.children[0];
for (const t of note.findAllWithCriteria({ types: ['TEXT'] })) {
  const fonts = t.fontName === figma.mixed ? t.getStyledTextSegments(['fontName']).map((s) => s.fontName) : [t.fontName];
  for (const f of fonts) await figma.loadFontAsync(f);
}
const key = Object.keys(note.componentProperties).find((k) => k.startsWith('Description'));
note.setProperties({ [key]: 'Buttons start an action, like booking a berth. To take someone to another page, use a link.' });
```

- **A text can be in two fonts,** because code in the definition's words is drawn in a code font. `fontName` is then `figma.mixed`.
- **A list:** put each point on its own line, then call `setRangeListOptions(0, length, { type: 'UNORDERED' })` on the text named `Description`.
- **Leave the heading,** so every component's sheet reads the same.
- **Where a font couldn't be loaded** when the sheet was drawn, the place holds plain texts named `Title` and `Description`. Set the
  characters of `Description`.
- **Arabic, or any other language,** goes in the same way. For Arabic, set the `Description` text's `textAlignHorizontal` to `RIGHT`.

## Fill Examples

Add layers to the place, then set `visible = true`. It's an auto layout column, 1640 wide. Build it from the parts on File Components, so a
theme repaints it like the rest: `_Docs-section` for a heading and a line, `_Docs-stage` for a ground, `_Docs-badge` for Do and Don't, and
`_Docs-row` for a name and a value. Detach the copy of the stage before you put anything on it, because a layer can't go in a copy of a
component. For an example, put in a copy of the component's own variant and set its label through its
properties. Bind every color and text style to the brand's. Nothing else on the sheet has a typed color either.

## What an update does

| What happened | What the update does |
|---|---|
| Words in one or more places | Moves each place to the new sheet, the very same layers, and draws the rest again |
| The definition's words for that place changed | Keeps the brand's words, puts the new ones in `brandWordsOurs`, and says so once |
| The words under a heading were cleared, or everything in a place was deleted | Draws the definition's words again, and says so. This is how to take a brand's words back |
| A heading was retyped, something else was put in a place, like a picture, or a place has a note, a ready-for-dev mark or an export setting on it | Keeps it, as the brand's. Only a place with nothing of anybody's in it is drawn again |
| The sheet was moved, or its component was | The words go with it |
| Something else on the sheet was edited | The whole sheet goes to Earlier docs, as any edited sheet does, with its words. The new sheet has a copy of them |
| A place was deleted or copied | That is an edit of the sheet, so the row above |

Clean up doesn't offer a sheet with a brand's words on it. Docs lists it as written in. A component's copies in Examples count as
in use, like any copy a designer placed, when a size is turned off.

## Not covered

A file has one set of words for each component. If the file holds two brands, or its brand is changed, the same words show for both.

A sheet copied to another file isn't reached by an update, and a second copy doesn't know about words written on the first. The marks go
with the copy, so an agent can read each place's words from the old copy and write them on the new one. #7135 tracks it.

`apps/plugin/test-brand-words.ts` holds all of this. The code is `brand-words.ts`, `usage-read.ts`, `usage-sheet.ts` and `usage-draw.ts` in
`apps/plugin/src/`.
