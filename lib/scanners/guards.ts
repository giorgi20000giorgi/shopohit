import { revalidatePath } from "next/cache"
import { readStoredProducts, replaceProduct } from "@/lib/products/store"
import type { StoredColor, StoredProduct } from "@/lib/products/types"

const COLOR_IMAGE = /^\d{1,3}-\d{1,2}\.webp$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function readUploadedColors(value: unknown, id: string): StoredColor[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const colors: StoredColor[] = []
  for (const color of value) {
    if (!isRecord(color)) return null
    if (typeof color.name !== "string" || color.name.length < 1 || color.name.length > 80) return null
    if (typeof color.hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color.hex)) return null
    if (typeof color.mainImage !== "number") return null
    if (!Array.isArray(color.images) || color.images.length === 0 || color.images.length > 8) return null
    if (!Array.isArray(color.sizes) || color.sizes.length === 0) return null
    const images: string[] = []
    for (const image of color.images) {
      if (typeof image !== "string") return null
      const prefix = `/uploads/products/${id}/`
      if (!image.startsWith(prefix)) return null
      const filename = image.slice(prefix.length)
      if (!COLOR_IMAGE.test(filename)) return null
      images.push(image)
    }
    if (color.mainImage < 0 || color.mainImage >= images.length) return null
    const sizes: StoredColor["sizes"] = []
    for (const size of color.sizes) {
      if (!isRecord(size)) return null
      if (typeof size.label !== "string" || size.label.length < 1 || size.label.length > 40) return null
      if (size.qty !== 0 && size.qty !== 1) return null
      sizes.push({ label: size.label, qty: size.qty })
    }
    colors.push({ name: color.name, hex: color.hex, images, mainImage: color.mainImage, sizes })
  }
  if (!colors.some((color) => color.sizes.some((size) => size.qty > 0))) return null
  return colors
}

export function priceDroppedTooFar(previous: number, next: number) {
  const oldCents = Math.round(previous * 100)
  const newCents = Math.round(next * 100)
  if (!(oldCents > 0) || !(newCents > 0)) return false
  return (oldCents - newCents) * 5 > oldCents * 3
}

export function openIfStocked<T extends StoredProduct>(product: T): T {
  const stocked =
    product.colors.some((color) => color.sizes.some((size) => size.qty > 0)) ||
    product.options.some((option) => option.qty > 0)
  if (!stocked || product.inStock === true) return product
  return { ...product, inStock: true }
}

export function keepListedPrice<T extends StoredProduct>(incoming: T, existing: StoredProduct | undefined): T {
  const previous = existing?.storePrice
  const next = incoming.storePrice
  if (!existing || typeof previous !== "number" || typeof next !== "number") return incoming
  if (!priceDroppedTooFar(previous, next)) return incoming
  console.warn(
    `ფასის მკვეთრი ვარდნა (${existing.id}): მაღაზიამ აჩვენა $${next}, საიტზე დარჩა $${previous}. შეამოწმე.`,
  )
  return {
    ...incoming,
    costUsd: existing.costUsd,
    storePrice: existing.storePrice,
    sellingPrice: existing.sellingPrice,
    priceUsd: existing.priceUsd,
    compareAtUsd: existing.compareAtUsd,
    saleEndsAt: existing.saleEndsAt,
  }
}

export function readScanComplete(value: unknown, sourcePrefix: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const body = value as { kind?: unknown; checked?: unknown; stocked?: unknown }
  if (body.kind !== "scan-complete") return null
  const checked = readSources(body.checked, sourcePrefix)
  const stocked = readSources(body.stocked, sourcePrefix)
  if (!checked || !stocked) return null
  return { checked, stocked }
}

function readSources(value: unknown, sourcePrefix: string) {
  if (!Array.isArray(value) || value.length > 5000) return null
  const sources: string[] = []
  for (const item of value) {
    if (typeof item !== "string" || !item.startsWith(sourcePrefix) || item.length > 80) return null
    if (!sources.includes(item)) sources.push(item)
  }
  return sources
}

function hasQty(product: StoredProduct) {
  return (
    product.colors.some((color) => color.sizes.some((size) => size.qty > 0)) ||
    product.options.some((option) => option.qty > 0)
  )
}

export async function markMissingStock(sourcePrefix: string, checked: string[], stocked: string[]) {
  const checkedSet = new Set(checked.filter((source) => source.startsWith(sourcePrefix)))
  const stockedSet = new Set(stocked.filter((source) => checkedSet.has(source)))
  const products = await readStoredProducts()
  let marked = 0
  for (const product of products) {
    if (!checkedSet.has(product.source)) continue
    if (stockedSet.has(product.source)) {
      if (product.inStock === false) await replaceProduct({ ...product, inStock: true })
      continue
    }
    if (product.inStock === false && !hasQty(product)) continue
    await replaceProduct({
      ...product,
      inStock: false,
      colors: product.colors.map((color) => ({
        ...color,
        sizes: color.sizes.map((size) => ({ ...size, qty: 0 })),
      })),
      options: product.options.map((option) => ({ ...option, qty: 0 })),
    })
    marked += 1
    console.warn(`მარაგი ამოიწურა, პროდუქტი დარჩა ბაზაში: ${product.id} (${product.source})`)
  }
  if (marked > 0) {
    revalidatePath("/", "layout")
    revalidatePath("/admin", "layout")
  }
  return marked
}
