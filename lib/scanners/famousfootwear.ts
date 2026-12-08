import { timingSafeEqual } from "node:crypto"
import { revalidatePath } from "next/cache"
import { readStoredProducts, replaceProduct } from "@/lib/products/store"

const SOURCE_PREFIX = "famousfootwear:03591:"

export const FAMOUS_TEST_LIMIT = 2

export type StockSize = {
  sku: string
  qty: 0 | 1
}

export type StockUpdate = {
  source: string
  sizes: StockSize[]
}

export type ScanLine = {
  name: string
  inStock: number
  outOfStock: number
}

const SKU = /^[A-Za-z0-9-]{1,48}$/

export function authorizeUpload(header: string | null) {
  const secret = process.env.SCANNER_UPLOAD_TOKEN?.trim() ?? ""
  const provided = header?.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : ""
  if (!secret || !provided) return false
  const left = Buffer.from(provided)
  const right = Buffer.from(secret)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export function parseStockUpload(value: unknown): StockUpdate[] | null {
  if (!value || typeof value !== "object") return null
  const products = (value as { products?: unknown }).products
  if (!Array.isArray(products) || products.length === 0 || products.length > FAMOUS_TEST_LIMIT) return null

  const updates: StockUpdate[] = []
  for (const item of products) {
    if (!item || typeof item !== "object") return null
    const source = (item as { source?: unknown }).source
    const sizes = (item as { sizes?: unknown }).sizes
    if (typeof source !== "string" || !source.startsWith(SOURCE_PREFIX) || source.length > 80) return null
    if (!Array.isArray(sizes) || sizes.length === 0 || sizes.length > 400) return null
    const parsed: StockSize[] = []
    for (const size of sizes) {
      if (!size || typeof size !== "object") return null
      const sku = (size as { sku?: unknown }).sku
      const qty = (size as { qty?: unknown }).qty
      if (typeof sku !== "string" || !SKU.test(sku)) return null
      if (qty !== 0 && qty !== 1) return null
      parsed.push({ sku, qty })
    }
    updates.push({ source, sizes: parsed })
  }
  return updates
}

export async function applyUploadedStock(updates: StockUpdate[]) {
  const products = await readStoredProducts()
  const lines: ScanLine[] = []

  for (const update of updates) {
    const product = products.find((item) => item.source === update.source)
    if (!product) continue
    const qtyBySku = new Map(update.sizes.map((size) => [size.sku, size.qty]))
    let inStock = 0
    let outOfStock = 0
    const colors = product.colors.map((color) => ({
      ...color,
      sizes: color.sizes.map((size) => {
        if (!size.sku) return size
        const qty: 0 | 1 = qtyBySku.get(size.sku) === 1 ? 1 : 0
        if (qty > 0) inStock += 1
        else outOfStock += 1
        return { ...size, qty }
      }),
    }))
    await replaceProduct({ ...product, colors })
    lines.push({ name: product.name, inStock, outOfStock })
  }

  revalidatePath("/", "layout")
  revalidatePath("/admin", "layout")
  return lines
}
