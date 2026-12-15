"use client"

import { cn } from "cn"
import { useI18n } from "@/components/i18n-provider"
import { formatPublicPrice, usesLocalCurrency } from "@/lib/products/money"

export function usePublicPrice() {
  const { countries, countryCode } = useI18n()
  const country = countries.find((item) => item.code === countryCode) ?? null
  return {
    country,
    local: usesLocalCurrency(country),
    format: (usd: number) => formatPublicPrice(usd, country),
  }
}

export function Price({
  price,
  compareAt,
  className,
}: {
  price: number
  compareAt?: number
  className?: string
}) {
  const { format } = usePublicPrice()
  const onSale = Boolean(compareAt && compareAt > price)
  return (
    <p className={cn("flex items-baseline gap-2", className)}>
      <span className="font-semibold">{format(price)}</span>
      {onSale && (
        <span className="text-sm text-muted-foreground line-through">{format(compareAt!)}</span>
      )}
    </p>
  )
}
