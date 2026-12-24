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
  /** Already formatted, such as "$12/month". */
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
    <Card className="h-full gap-6">
      <CardHeader className="justify-items-start gap-2">
        {popular && (
          <Badge
            variant="secondary"
            className="rounded-sm border-border px-3 py-1 text-xs font-medium whitespace-normal"
          >
            Most popular
          </Badge>
        )}
        <CardTitle className="text-xl leading-tight font-bold">
          <h3>{name}</h3>
        </CardTitle>
        <p className="text-3xl leading-tight font-bold text-foreground">
          {price}
        </p>
        <p className="text-sm font-medium text-foreground">
          Save 20% with yearly billing
        </p>
      </CardHeader>

      <CardContent className="flex-1">
        <ul role="list" className="flex flex-col gap-3">
          {features.map((feature, index) => (
            <li
              key={`${index}-${feature}`}
              className="flex items-start text-sm leading-normal text-foreground"
            >
              <span className="flex h-[1.5em] w-8 shrink-0 items-center">
                <Check aria-hidden="true" className="size-4" />
              </span>
              <span className="min-w-0 flex-1 wrap-break-word">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter>
        <Button
          type="button"
          onClick={onSelect}
          className="h-auto min-h-11 w-full rounded-md px-4 py-2 text-sm font-medium whitespace-normal focus-visible:ring-ring"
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

A pricing card with the plan name, price, yearly-billing line, feature list and a full-width "Choose {name}" button. Popular plans show a "Most popular" badge. It uses only your theme's color names, so dark mode needs no `dark:` classes.

## Not built as asked: the green line

**"Save 20% with yearly billing" is in the normal text color, not green.** Your theme has no green or success color, and `chart-*` is for charts only. A Tailwind class such as `text-green-600` would bypass the theme and its dark-mode and contrast handling.

Prism3 does have a green text role, `color.text.success` (`#39763d` light, `#6cbb6f` dark), but your installed theme doesn't expose it. To get the green:

1. Add Prism3's token CSS for your brand (the `--css` export) to the app.
2. On that line, replace `text-foreground` with `text-(--pds3-color-text-success)`.
3. Check that its dark mode follows the same switch as your theme. The token CSS uses `data-theme` or the system setting.

Those values assume the default Prism3 brand (`pds3`). Prism3 treats this green as a success status, so using it for a promotion stretches its meaning. That is your call.

## Checks

- **Token check:** the Prism3 roles I took to be behind your theme's colors passed all 28 contrast checks across light, dark and both high-contrast modes, with no invented names. This doesn't test your installed theme file, which I couldn't see.
- **Not rendered:** I had only this message and the Prism3 tools. Light and dark, 320, 390 and 1280px widths, 200% text, text spacing, keyboard, hover and reduced motion are all unchecked. The code wasn't type-checked either.

## Ledger

**Used**
- `button` (filled, medium), as your shadcn `Button` with a 44px minimum height.
- `badge` (status, neutral, subtle), as your shadcn `Badge`.
- `list` and `list-item` (icon, small), as a native list with lucide `Check`.
- Theme colors: `foreground`, `border`, `ring`, plus the defaults inside `Card`, `Button` and `Badge`.

**Composed**
- The layout of name, price, billing line, features and button.

**Invented**
- **The card:** Prism3 has no card component yet. I used your installed shadcn `Card`, since the card is the thing you asked for.

**Unsure**
- **Type:** name and price use Tailwind size and weight classes, not Prism3 type styles. Prism3's default headings use DM Sans, and the name and price only get it if you add your theme's heading font class, if it has one.
- **Badge edge:** Prism3 specifies a stronger border than your theme names offer, so I used `border`.
- **Hover:** the button keeps shadcn's stock hover, which may differ from Prism3's.
- **Heading level:** the plan name is an `h3`. Change it if your page outline needs another level.
- **`price`:** I typed it as a formatted string.
=== END FILE ===