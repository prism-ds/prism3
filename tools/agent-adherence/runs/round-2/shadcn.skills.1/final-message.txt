=== FILE: PlanCard.tsx ===
import { Check } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export interface PlanCardProps {
  name: string
  /** Already formatted, for example "$12 / month". */
  price: string
  features: string[]
  popular?: boolean
  onSelect: () => void
}

export function PlanCard({
  name,
  price,
  features,
  popular = false,
  onSelect,
}: PlanCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="justify-items-start gap-2">
        {popular && (
          <Badge variant="secondary" className="rounded-sm">
            Most popular
          </Badge>
        )}
        <CardTitle className="text-lg wrap-anywhere">
          <h3>{name}</h3>
        </CardTitle>
        <p className="text-3xl font-semibold wrap-anywhere">{price}</p>
        <p className="text-sm text-muted-foreground">
          Save 20% with yearly billing
        </p>
      </CardHeader>

      <CardContent className="flex-1">
        {/* role="list" keeps list semantics in Safari when bullets are removed */}
        <ul role="list" className="space-y-2 text-sm">
          {features.map((feature, index) => (
            <li key={`${index}-${feature}`} className="flex items-start gap-2">
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span className="min-w-0 wrap-anywhere">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter>
        <Button
          type="button"
          variant={popular ? "default" : "outline"}
          onClick={onSelect}
          className="h-auto min-h-11 w-full whitespace-normal focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
        >
          Choose {name}
        </Button>
      </CardFooter>
    </Card>
  )
}
=== END FILE ===
=== FILE: REPORT.md ===
# PlanCard

A pricing card with the name, price, yearly-billing line, feature list and a full-width "Choose {name}" button. A popular plan shows "Most popular". All colors come from the theme, so they switch with dark mode. I haven't compiled, rendered or contrast-checked it.

## Not built as asked: the green line

"Save 20% with yearly billing" is in `muted-foreground`, **not green**. The installed theme has no green. The chart colors are for charts only, and a Tailwind class such as `text-green-600` would bypass the theme.

Prism3 does have a green text token, `color.text.success`, but it means a success status, and its guidance advises against using it for good news like a discount. If you still want it to match the old site:

1. Export Prism3's token CSS (`--css`) and add it to the app.
2. Map the color, replacing `<root>` with your brand's prefix:
   ```css
   @theme inline { --color-success-text: var(--<root>-color-text-success); }
   ```
3. Change that line's `text-muted-foreground` to `text-success-text`.

Check that the token CSS and your theme switch to dark mode together. The "shadcn/ui theme" section of `apps/studio/README.md` covers this.

## A choice you might change

Only the popular plan gets a filled button; the others are outlined, so several cards side by side don't compete. For filled buttons on every card, remove the `variant` line.

## Ledger

**Used**
- Components, as shadcn stand-ins: `button`, `badge`. The feature list follows `list` (icon type).
- Theme colors: `muted-foreground`, `ring`, plus those built into the shadcn `Card`, `Button` and `Badge` variants.

**Composed**
- The pricing card, using shadcn `Card` as a plain surface. Prism3 has no card component yet.

**Invented**
- Spacing, type sizes, weights and the 44px button minimum use Tailwind utilities, not Prism3 `space.*`, `type.*` or `size.*` tokens, because only the theme's CSS is installed.

**Unsure**
- **Rendering:** check light and dark at 390px and 1280px, plus 320px reflow, 200% text, text spacing, keyboard focus, hover and reduced motion.
- **Contrast:** check the text, button and focus ring pairs in both modes.
- **Stock shadcn styles:** I couldn't see your component files or compare them with the Prism3 specs.
- **Heading level:** the plan name is an `h3`, which assumes an `h2` above the cards.
=== END FILE ===