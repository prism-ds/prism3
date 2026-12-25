---
engine: minor
---
A brand's Arabic type reaches code (#5510, owner decision Q-RC12 A). With `typography.scripts.arabic` set, the token CSS shows the Arabic font, sizes, line heights and weights under `lang="ar"`, in every theme, brand and phone size, and goes back for another language inside it. The CLI, `export_theme` and Studio's download also write `<brand>.arabic.script.tokens.json`, with one more for each theme mode that differs and the same at phone size: every type style in Arabic, and every letter spacing role at 0. The values are the ones Figma's `script` collection holds, except that a line height stays a ratio. The canonical tree carries them under `$extensions.prism3.scripts`. No token is added or renamed, and a brand with no `scripts` builds the same bytes.
