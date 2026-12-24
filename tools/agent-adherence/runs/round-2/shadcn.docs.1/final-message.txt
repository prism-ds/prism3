=== FILE: PlanCard.tsx ===
import { Check } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

type PlanCardProps = {
  name: string
  /** Already formatted, e.g. "$12/month" */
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
    <Card className={cn("h-full", popular && "border-primary")}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold wrap-anywhere">{name}</h3>
          {popular && <Badge>Most popular</Badge>}
        </div>
        <p className="text-3xl font-bold wrap-anywhere">{price}</p>
        {/* Tailwind's green: the theme's color list has no success/green color. */}
        <p className="text-sm font-medium text-green-700 dark:text-green-400">
          Save 20% with yearly billing
        </p>
      </CardHeader>

      <CardContent className="flex-1">
        <ul role="list" className="space-y-2 text-sm">
          {features.map((feature, index) => (
            <li key={`${index}-${feature}`} className="flex items-start gap-2">
              <Check
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <span className="min-w-0 wrap-anywhere">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter>
        <Button
          type="button"
          variant={popular ? "default" : "outline"}
          className="h-auto min-h-11 w-full whitespace-normal"
          onClick={onSelect}
        >
          Choose {name}
        </Button>
      </CardFooter>
    </Card>
  )
}
=== END FILE ===
=== FILE: REPORT.md ===
I wrote `PlanCard.tsx` with the name, price, yearly-billing line, feature list, a "Most popular" badge and a full-width "Choose {name}" button. I haven't run, type-checked or viewed it, since I had no files or tools.

**The green line is not from your theme.** The theme's color list has no green or success color, and the chart colors are for charts only. I used Tailwind's own `green-700`, with `green-400` for dark mode. This means it won't change if the Prism3 brand changes.

Please check these in the app:
- **Green shows up:** if the theme removes Tailwind's default palette, the line will appear in the normal text color.
- **Dark mode:** `dark:text-green-400` follows the system setting unless the theme defines its own `dark` variant. If your app switches with a `.dark` class or an attribute, check that the green switches with it.
- **Contrast:** check the green against your card color in both modes.

Prism3 does have a `color.text.success` token. If your theme can expose it as a Tailwind color, replace both green classes with that one.

Choices I made that you might change:
- **Buttons:** the popular plan's button is filled and the others are outlined, so one plan stands out.
- **Price:** `price` is a string you format yourself, including the currency and period.
- **Heading:** the plan name is an `h3`; change the level if your page needs another.
=== END FILE ===