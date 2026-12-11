export function readSaleEndsAt(value: unknown) {
  if (typeof value !== "string" || value.length > 40) return undefined
  const time = Date.parse(value)
  if (!Number.isFinite(time) || time < Date.UTC(2000, 0, 1) || time > Date.UTC(2100, 0, 1)) return undefined
  return new Date(time).toISOString()
}

export function activeShelf<T extends { priceUsd: number; compareAtUsd: number | null; saleEndsAt?: string }>(
  product: T,
  now = Date.now(),
): T {
  const regular = product.compareAtUsd
  const end = product.saleEndsAt ? Date.parse(product.saleEndsAt) : Number.NaN
  if (typeof regular !== "number" || !(regular > product.priceUsd) || !Number.isFinite(end) || now < end) return product
  return { ...product, priceUsd: regular, compareAtUsd: null }
}
