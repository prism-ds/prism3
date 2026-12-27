---
engine: minor
---
In the shadcn/ui theme, a solid button hovers in the brand's own hover color, and a field with an error shows when you are in it. Reinstall the registry item to pick this up.

- The default Button, in nova and `new-york-v4`, and the `new-york-v4` destructive Button hover in the brand's hover fill. shadcn/ui fades the fill, which took the label as low as 3.3:1. It now holds 5.5:1 or more in every example brand, in light and dark.
- A field with an error draws its red ring at full strength when it has focus. In nova the ring was the same faint red with or without focus. In dark it is the lighter red that error text uses, so it stands 3:1 or more from the resting ring.
- The plain `<brand>.css` and the Tailwind theme don't change: they carry no component rules.
