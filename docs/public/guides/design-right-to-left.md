# Design right-to-left pages

<!-- DRAFT for owner review (#5510, PR 9). -->

Prism3 can add two things to a brand for pages in Arabic: Arabic type, and right-to-left versions of its form components in Figma. This page turns them on, uses them in a design, and says what code does by itself.
A brand that turns on neither gets nothing extra in its Figma file or its exports. <!-- src: packages/engine/rtl-components.ts@"/**\n * Prism3 engine — THE RIGHT-TO-LEFT COMPONENTS SETTING".." * may ask for and refuses the rest by name."#5fc990e7 -->

## What a brand gets

| | In Figma | In code |
|---|---|---|
| **Arabic** type | A `script` mode that changes the font, size and line height of every text style except code | The same values in the token files, and in the CSS under `lang="ar"` |
| Right-to-left components | A second component set for each one you list, such as `rtl/text-field` | Nothing to add. One component does both directions |

<!-- src: packages/engine/emit-figma-script.ts@"export const SCRIPT_COLLECTION = 'script';" --> <!-- src: packages/engine/emit-dtcg-overlay.ts@"const SCRIPT_LANG: Readonly" -->
Arabic type works by itself. The components need it turned on first. <!-- src: packages/engine/rtl-components.ts@"needs a right-to-left script; set typography.scripts.arabic first"#cb01e95a -->

## Turn it on

1. In **Theme** › **Brand** › **Languages**, turn on **Arabic**. [Add Arabic type](theme-a-brand.md#add-arabic-type) covers the font and the sizes. <!-- src: apps/studio/src/domains/languages.ts@"arabic: 'Arabic'," -->
2. Below the Arabic font, tick the components you need in the list of right-to-left components. In the plugin, each one you tick is added to Updates. <!-- src: apps/studio/src/domains/languages.ts@"export const LANGUAGES_COPY".."} as const;"#80d34985 -->
3. Choose **Updates**, keep **Theme** checked, and choose **Update file**. <!-- src: apps/studio/src/state/update-file.ts@"theme: 'Theme'," --> <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," -->

On the web, Studio saves your choices in the brand and builds nothing. Bring the brand into the plugin, then tick each new set on **Components**. Its name ends in "(right to left)". <!-- src: apps/plugin/src/catalog.ts@"const listed = (codeName: string): string =>" -->

In the brand's `design.md`, the same list is one line between the two `---` lines, if you would rather write it there. Once the file is in the plugin, tick each new set on **Components** here too.

```yaml
rtlComponents: [text-field, checkbox-group]
```

There are thirteen to choose from. A group brings the row or tile it's made of, which stays ticked while the group is. <!-- src: packages/engine/rtl-plan.ts@"  /** The name to use for a nested component".."  const nameOf = "#a372a2eb -->

| Component | In `design.md` |
|---|---|
| Text field | `text-field` |
| Textarea | `textarea` |
| Select | `select` |
| Password field | `password-field` |
| Card number field | `card-number-field` |
| Number input | `number-input` |
| Checkbox row, and its group | `checkbox-row`, `checkbox-group` |
| Radio row, and its group | `radio-row`, `radio-group` |
| Choice tile, and its group | `choice-tile`, `choice-tile-group` |
| Switch row | `switch-row` |

<!-- src: packages/engine/rtl-components.ts@"export const RTL_CHOICES".."'switch-row': {},\n};" -->
Prism3 refuses any other name, and says which ones it takes. <!-- src: packages/engine/rtl-components.ts@"has no right-to-left version; choose from"#29607f8d -->

If a set isn't added, its row in Updates says why: "Waits for Theme: this file has no Arabic type yet." Check **Theme** and run the update again. <!-- src: apps/studio/src/state/update-file.ts@"waitsForTheme: 'Waits for Theme: this file has no Arabic type yet.'" -->

## What is drawn, and what isn't

Each set is on its component's page, in a row of its own under "Right to left". <!-- src: apps/plugin/src/rtl-block.ts@"export const RTL_HEADER_COPY = " -->

- **States.** A set comes at rest, filled and disabled, where its component has those states. The others, such as hover and focus, aren't drawn. <!-- src: packages/engine/rtl-plan.ts@"export const RTL_STATES: readonly string[] = ['rest', 'filled', 'disabled'];"#31d97ea0 -->
- **Sizes and statuses.** All of them are there, such as error and success on a field.
- **Textarea's footer.** It's either empty, or the message and the counter together. To show one, hide the other. <!-- src: packages/engine/rtl-components.ts@"textarea: { cut: { footer: ['none', 'both'] } }"#741a6e4b -->
- **Words.** Placeholder text stays in English until you type over it.
- **Icons.** An icon you swap in stays as you picked it. Figma doesn't turn it around. <!-- src: packages/engine/rtl-plan.ts@"      if (glyph !== undefined) { if (flips(parts[n.name], glyph)) out.nestTarget = icon(glyph); }"#08d45439 -->

No other component has a right-to-left set. For a Button with an icon, turn off `leading icon` and turn on `trailing icon`, which puts the icon on the right. <!-- src: packages/engine/components/button.ts@"{ name: 'leading', part: 'leadingVisual', figmaName: 'leading icon' },".."{ name: 'trailing', part: 'trailingVisual', figmaName: 'trailing icon' }," -->
The panel has no picture of a right-to-left set, and the brand preview shows no Arabic text.

## Use the sets in a design

1. Select the page's frame and set its `script` mode to `arabic`. Everything inside takes the Arabic type. A set you place takes its type from the frame around it, so without this step it shows the brand's Latin type. <!-- src: packages/engine/emit-figma-script.ts@"export const SCRIPT_COLLECTION = 'script';" -->
2. Place `rtl/text-field` where you would place `text-field`, and so on. Its properties have the same names, in the same order.
   The leading icon is now at the right. <!-- src: packages/engine/rtl-plan.ts@"// The panel lists the properties as".."const propertyOrder = "#6f525d84 -->
3. When you swap in an arrow or a chevron, pick the one that points the way you need.
4. If an Arabic line starts with a Latin word, such as a product name, type a right-to-left mark before it. The mark is the invisible character U+200F, and your computer's character viewer has it. Without it, Figma lays the line out from the left and its words land in the wrong order.

Card numbers and typed passwords sit at the right, under their label. The digits keep their usual order, and the card tile moves to the left. <!-- src: packages/engine/components/card-number-field.ts@"}), { control: 'reverses', content: 'reverses', leadingVisual: 'per-glyph', value: 'never', cardMark: 'never' });"#2d3a874d -->

Parts whose names start with an underscore belong to the sets. Figma leaves them out of a published library, and you don't place them yourself. <!-- src: packages/engine/rtl-plan.ts@" *    - `rtl/<component>`".." *                          Switch control, and an icon that has to be drawn mirrored"#ef64b79e -->

## Change or remove them later

- **To take a component off the list.** Untick it under Languages.
  Its set stays in the file and is no longer updated. <!-- src: apps/studio/src/state/update-file.ts@"export const offRowsOf = "#163ea810 -->
- **To turn Arabic off.** Clear its check under Languages, and `rtlComponents` goes with it. <!-- src: apps/studio/src/state/languages-input.ts@"export const setArabicOff = ".."setPath(b, 'rtlComponents', undefined);\n});" --> Studio lists what goes, and **Turn off Arabic** confirms it. Sets already in the file stay there. <!-- src: apps/studio/src/domains/languages.ts@"off: 'Turn off Arabic'," -->

## What code does by itself

There is no right-to-left component to look for in code. Set the page's direction and language:

```html
<html lang="ar" dir="rtl">
```

| Attribute | What it does |
|---|---|
| `dir="rtl"` | Mirrors the layout of a component built with CSS logical properties, such as `padding-inline`. Prism3's definitions ask for them. |
| `lang="ar"` | Turns on the brand's Arabic type, regional forms such as `ar-EG` included. |

Each needs the other: direction alone keeps the Latin font, and the language alone keeps the layout.
For a passage in English, set both on it: `<p lang="en" dir="ltr">`.
It goes back to the brand's Latin type. <!-- src: packages/tokens/sd.ship.mjs@"const is = `:lang(${lang})`;".."back = `:lang(${lang}) [lang]:not(:lang(${lang}))`"#6c329254 -->

**Where the Arabic type is.** The plain CSS switches by itself. The token files hold it in a file of its own, for your build to use. The shadcn/ui and Tailwind themes don't include it. See [Use the tokens in an app](use-tokens-in-an-app.md).

A component still has to do these itself. Its page under Components in these docs has the details:

- **Flip an arrow or a chevron that points left or right, and the external link icon.** Other icons stay as drawn. <!-- src: packages/engine/icon-set.ts@"export const RTL_MIRRORED_GLYPHS".."]);"#80f77aa2 -->
- **Keep numbers in order.** Card number fields, number inputs and Textarea's counter each need `dir="ltr"`. <!-- src: packages/engine/components/card-number-field.ts@"Set dir=\"ltr\" on the input, or a right-to-left page shows the groups in reverse" -->
- **Let typed text choose its own direction, and keep it at the right.** Text fields, Textarea, Search fields and password fields need `dir="auto"`. They also need `text-align: match-parent` with `-webkit-match-parent` before it, or English text and digits sit at the left. A line that starts with a Latin word reads from the left there too, unless it starts with the right-to-left mark. <!-- src: packages/engine/components/password-field.ts@"reads by its own content with `dir=\"auto\"`" -->
