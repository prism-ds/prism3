import { Check } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type PlanCardProps = { name: string; price: string; features: string[]; popular?: boolean; onSelect: () => void }

export function PlanCard({ name, price, features, popular = false, onSelect }: PlanCardProps) {
  return (
    <Card className={cn("w-full max-w-sm", popular && "border-primary")}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-xl">
          {name}
          {popular && <Badge>Most popular</Badge>}
        </CardTitle>
        <p className="text-3xl font-bold text-foreground">{price}</p>
        <p className="text-sm text-muted-foreground">Save 20% with yearly billing</p>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-2">
          {features.map((feature) => (
            <li key={feature} className="flex gap-2 text-sm">
              <Check aria-hidden="true" className="size-4 text-primary" />
              {feature}
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button className="w-full" onClick={onSelect}>Choose {name}</Button>
      </CardFooter>
    </Card>
  )
}
