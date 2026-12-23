---
engine: minor
---
In the shadcn/ui theme, error text, links and the destructive Alert are easier to read in dark (#5876). shadcn draws that text in the solid danger and button colors, about 3.9:1 on a dark page. The theme's registry item now draws it in your brand's own danger and link text colors, about 7:1. A menu's destructive item takes the same red. Buttons, borders and focus rings keep their colors, and light doesn't change. Install the theme again to get it: `npx shadcn add` with your brand's registry item. The plain CSS file has colors only, so it doesn't carry this rule.
