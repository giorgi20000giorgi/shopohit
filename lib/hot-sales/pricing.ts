const STRIPE_RATE = 0.054
const STRIPE_FIXED = 0.3

export function hotSaleQuote(storeCost: number, profit: number, roundUp: boolean) {
  const raw = (storeCost + profit + STRIPE_FIXED) / (1 - STRIPE_RATE)
  const finalPrice = roundUp ? Math.ceil(raw - 1e-9) : Math.round(raw * 100) / 100
  const stripeFee = Math.round((finalPrice * STRIPE_RATE + STRIPE_FIXED) * 100) / 100
  const netProfit = Math.round((finalPrice - storeCost - stripeFee) * 100) / 100
  return { storeCost, stripeFee, netProfit, finalPrice }
}

export function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value)
}
