---
engine: minor
---
**Breaking: `icon.size.xs` is now 18px, and the 16px step is `icon.size.2xs`** (#4017). To keep a 16px icon, replace `icon.size.xs` with `icon.size.2xs` everywhere you use it, including the CSS variable. A reference you leave as it is still resolves and draws 2px larger. `sm`, `md`, `lg`, `xl` and `2xl` don't change. Icon's and Spinner's `size` prop follows: `x-small` becomes `2x-small` at 16px, and `x-small` is 18px. Other components keep their own size names. The token contract is 19.0.0 and the component contract is 8.0.0.

In Figma nothing changes size. Apply Theme renames the file's `icon/size/xs` variable to `icon/size/2xs` and keeps its links, so every layer and published library that uses it stays at 16px, then adds `xs` at 18px. Update renames the `spinner/x-small` component to `spinner/2x-small` in place and adds `spinner/x-small` at 18px. Components that use the 16px icon size show as due, because the variable they name was renamed, and look the same after the update.
