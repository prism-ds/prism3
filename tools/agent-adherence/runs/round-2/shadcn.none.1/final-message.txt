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

type PlanCardProps = {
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
    <Card className={cn("h-full", popular && "border-primary shadow-md")}>
      <CardHeader>
        {popular && <Badge className="mb-2 w-fit">Most popular</Badge>}
        <CardTitle className="text-lg">{name}</CardTitle>
        <p className="text-3xl font-bold tracking-tight">{price}</p>
        <p className="text-sm font-medium text-green-700 dark:text-green-400">
          Save 20% with yearly billing
        </p>
      </CardHeader>

      <CardContent className="flex-1">
        <ul className="space-y-2 text-sm">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter>
        <Button type="button" className="w-full" onClick={onSelect}>
          Choose {name}
        </Button>
      </CardFooter>
    </Card>
  )
}
=== END FILE ===
=== FILE: REPORT.md ===
I built `PlanCard` with the plan name, price, yearly-billing line, feature list and a full-width "Choose {name}" button. A popular plan also gets a "Most popular" badge and a highlighted border. `price` is a string, shown as you pass it, and `popular` is optional. I haven't run or rendered it.

**The green is not from Prism3's theme.** The theme has no green or "success" color, so I used Tailwind's built-in `green-700`, with `green-400` for dark mode. The chart colors are for charts only, so I didn't use them.

Please check these in the app:
- **The line shows green.** If the theme removes Tailwind's default palette, these classes will do nothing.
- **It changes with your dark mode switch.** The other colors come from the theme, but this line relies on `dark:`. If the theme doesn't tie `dark:` to your switch, it follows the operating system setting and could be hard to read.

For a lasting fix, ask for a `success` color in Prism3 with light and dark values. You could then replace both green classes with `text-success`.
=== END FILE ===