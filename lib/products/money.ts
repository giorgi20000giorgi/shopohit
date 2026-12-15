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

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value)
}

export function usesLocalCurrency(country: { currencyCode?: string; usdRate?: unknown } | null | undefined) {
  const code = (country?.currencyCode ?? "USD").toUpperCase()
  const rate = typeof country?.usdRate === "number" ? country.usdRate : Number.NaN
  return code !== "USD" && Number.isFinite(rate) && rate > 0
}

export function formatPublicPrice(
  usd: number,
  country: { currencyCode?: string; currencySymbol?: string; usdRate?: number } | null | undefined,
) {
  if (!usesLocalCurrency(country)) return formatUsd(usd)
  const amount = Math.round(usd * (country?.usdRate ?? 0))
  const formatted = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(amount)
  return `${formatted} ${country?.currencySymbol ?? ""}`.trim()
}

export function formatUsdEquivalent(usd: number) {
  const whole = Math.round(usd * 100) % 100 === 0
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(usd)
  return `(${formatted} USD)`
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
