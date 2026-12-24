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
import { cn } from "@/lib/utils"

export interface PlanCardProps {
  name: string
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
    <Card className={cn("h-full", popular && "border-primary ring-1 ring-primary")}>
      <CardHeader>
        {popular && <Badge className="mb-2">Most popular</Badge>}
        <CardTitle className="text-xl">{name}</CardTitle>
        <p className="text-3xl font-bold tracking-tight">{price}</p>
        {/* The theme has no green or success color, so these two values are fixed here. */}
        <p className="text-sm font-medium text-[#15803d] dark:text-[#4ade80]">
          Save 20% with yearly billing
        </p>
      </CardHeader>

      <CardContent>
        <ul className="space-y-2 text-sm">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="mt-auto">
        <Button type="button" className="w-full" onClick={onSelect}>
          Choose {name}
        </Button>
      </CardFooter>
    </Card>
  )
}
=== END FILE ===
=== FILE: REPORT.md ===
I wrote `PlanCard` with your shadcn components. A popular plan gets the "Most popular" badge and a primary-colored outline. I haven't run or rendered it.

**The green is not from the theme.** The installed theme has no green or success color, and the `chart-*` colors are only for charts. To keep the line green, I fixed two values in the component: `#15803d` for light mode and `#4ade80` for dark.

- These won't change if the theme changes, including for a second brand.
- I don't know your old site's exact green. If you have its value, swap it in and check that it is still readable in both modes.
- The design.md mentions success colors, but none is among the installed color names. If Prism3 can export one, use it in place of these two values.

**Check dark mode once in the app.** The green switches with Tailwind's `dark:` variant. If your app toggles a `.dark` class, the theme needs a matching `@custom-variant dark`. Without it, `dark:` follows the operating system's setting, and the green could be out of step with the rest of the card.

**Other choices**
- `price` is a string, such as `"$12/month"`, so you control currency and billing period.
- The savings line appears on every card, as described. If you have a free plan, you'll probably want to hide it there.
=== END FILE ===