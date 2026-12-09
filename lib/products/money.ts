export function parseAmount(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value !== "string") return null
  const normalized = value.trim().replace(",", ".")
  if (!normalized) return null
  const amount = Number(normalized)
  return Number.isFinite(amount) ? amount : null
}

const FALLBACK_RATES: Record<string, number> = {
  GEL: 2.75,
  UAH: 41.5,
  USD: 1,
  UZS: 12800,
  AMD: 385,
  AZN: 1.7,
}

export function rateForCountry(country: { currencyCode?: string; usdRate?: unknown } | null) {
  const raw = country?.usdRate
  const saved = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw.trim().replace(",", ".")) : NaN
  if (Number.isFinite(saved) && saved > 0) return saved
  return FALLBACK_RATES[country?.currencyCode?.toUpperCase() ?? ""] ?? 1
}

export function usdToLocal(usd: number, rate: number) {
  if (!Number.isFinite(usd) || !Number.isFinite(rate) || rate <= 0) return null
  return Math.round(usd * rate * 100) / 100
}

export function formatLocal(amount: number, symbol: string) {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
  return symbol === "$" ? `$${formatted}` : `${formatted} ${symbol}`
}

export function discountPercent(price: number, compareAt: number | null) {
  if (!compareAt || compareAt <= price) return 0
  return Math.round((1 - price / compareAt) * 100)
}
