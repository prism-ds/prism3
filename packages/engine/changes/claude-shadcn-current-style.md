---
engine: minor
---
The shadcn/ui and Tailwind themes work with shadcn's current style, nova, as well as the older `new-york-v4`. Reinstall or regenerate the theme to pick this up.

- Delete buttons in nova are solid, with the brand's own hover fill where the label stays readable on it. They were red text on a pale tint, under 4.5:1.
- The focus ring draws at full strength on destructive Buttons and Badges in both styles, and on the controls nova added.
- `text-primary` and `text-destructive` use Prism3's link and danger text colors in both themes, in light and dark. Links, form errors, Alerts and a menu's Delete item read at 4.5:1 or more. `bg-primary` and `bg-destructive` don't change.
- `--font-heading` holds the brand's title font, so nova's dialog and card titles use it, and the Tailwind theme has a `font-heading` class. A serif body or title font now falls back to `serif`.
- In the Tailwind theme, `dark:` classes follow the `.dark` class, as the theme's colors do. They followed the system setting. If your page relied on that, set the class from `prefers-color-scheme`.
