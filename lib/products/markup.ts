const STRIPE_RATE = 0.045
const STRIPE_FIXED = 0.3
const MIN_PROFIT = 10
const MIN_MARGIN = 0.15

export function sellingPrice(cost: number) {
  const profit = Math.max(MIN_PROFIT, cost * MIN_MARGIN)
  const exact = (cost + profit + STRIPE_FIXED) / (1 - STRIPE_RATE)
  return Math.ceil(exact - 1e-6)
}

export function netProfit(price: number, cost: number) {
  return Math.round((price - price * STRIPE_RATE - STRIPE_FIXED - cost) * 100) / 100
}

export function listedPrices(
  value: { storePrice?: unknown; costUsd?: unknown; priceUsd?: unknown },
  maxStore: number,
) {
  const rawStore = typeof value.storePrice === "number" ? value.storePrice : null
  const rawCost = typeof value.costUsd === "number" ? value.costUsd : null
  const store = rawStore !== null && rawStore > 0 && rawStore <= maxStore ? rawStore : null
  const cost = store ?? (rawCost !== null && rawCost > 0 && rawCost <= maxStore ? rawCost : null)
  if (cost === null) {
    return typeof value.priceUsd === "number"
      ? { costUsd: undefined, storePrice: undefined, sellingPrice: value.priceUsd, priceUsd: value.priceUsd }
      : null
  }
  const priceUsd = sellingPrice(cost)
  const rounded = Math.round(cost * 100) / 100
  return { costUsd: rounded, storePrice: rounded, sellingPrice: priceUsd, priceUsd }
}

export function applyMarkup(cost: number, compareCost: number | null) {
  const priceUsd = sellingPrice(cost)
  const compareAtUsd =
    compareCost !== null && compareCost > cost && sellingPrice(compareCost) > priceUsd
      ? sellingPrice(compareCost)
      : null
  return {
    costUsd: Math.round(cost * 100) / 100,
    priceUsd,
    compareAtUsd,
  }
}

export function formatUsd(amount: number, cents: boolean) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(amount)
}
