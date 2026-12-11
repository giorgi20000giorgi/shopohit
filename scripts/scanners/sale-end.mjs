const TWO_DAYS_MS = 48 * 60 * 60 * 1000

function clock(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    if (value <= 0) return null
    const ms = value < 1e12 ? value * 1000 : value
    if (ms < Date.UTC(2000, 0, 1) || ms > Date.UTC(2100, 0, 1)) return null
    return ms
  }
  if (typeof value === "string") {
    const text = value.trim()
    if (!text) return null
    if (/^\d+(\.\d+)?$/.test(text)) return clock(Number(text))
    const parsed = Date.parse(text)
    if (!Number.isFinite(parsed) || parsed < Date.UTC(2000, 0, 1) || parsed > Date.UTC(2100, 0, 1)) return null
    return parsed
  }
  return null
}

export function earliestSaleEnd(values) {
  let soonest = null
  for (const value of values) {
    const time = clock(value)
    if (time === null) continue
    if (soonest === null || time < soonest) soonest = time
  }
  return soonest
}

export function pricedSale(priceOf, sale, regular, storeEndsAt) {
  const current = Number(sale)
  const list = Number(regular)
  const shelf = Number.isFinite(current) && current > 0 ? current : list
  if (!Number.isFinite(shelf) || shelf <= 0) return null
  const onSale = Number.isFinite(list) && list > shelf + 0.009
  if (!onSale) return priceOf(shelf, null)
  const ends = clock(storeEndsAt)
  if (ends === null) return priceOf(list, null)
  return { ...priceOf(shelf, list), saleEndsAt: new Date(ends - TWO_DAYS_MS).toISOString() }
}
