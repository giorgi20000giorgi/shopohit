import { cn } from "cn"
import { formatPrice } from "@/lib/catalog"

export function Price({
  price,
  compareAt,
  className,
}: {
  price: number
  compareAt?: number
  className?: string
}) {
  const onSale = Boolean(compareAt && compareAt > price)
  return (
    <p className={cn("flex items-baseline gap-2", className)}>
      <span className="font-semibold">{formatPrice(price)}</span>
      {onSale && (
        <span className="text-sm text-muted-foreground line-through">{formatPrice(compareAt!)}</span>
      )}
    </p>
  )
}
