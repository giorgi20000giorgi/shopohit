import { timingSafeEqual } from "node:crypto"
import { access, mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { revalidatePath } from "next/cache"
import { readStoredProducts, replaceProduct, upsertProduct } from "@/lib/products/store"
import { keepListedPrice, markMissingStock, openIfStocked, readScanComplete } from "@/lib/scanners/guards"
import { listedPrices } from "@/lib/products/markup"
import { readSaleEndsAt } from "@/lib/products/sale-window"
import { internalStoreName } from "@/lib/products/stores"
import type { StoredProduct } from "@/lib/products/types"

const SOURCE_PREFIX = "famousfootwear:03591:"

const STOCK_LIMIT = 80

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
  if (!Array.isArray(products) || products.length === 0 || products.length > STOCK_LIMIT) return null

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

const PRODUCT_ID = /^p_ff03591_[0-9]{4,12}$/
const IMAGE_NAME = /^[0-7]-(pair|right|left|top|back|bottom)\.(jpg|webp)$/
const PHOTO_URL = /^https:\/\/www\.famousfootwear\.com\/blob\/product-images\/[A-Za-z0-9/_.-]+$/
const SOURCE_PAGE = /^https:\/\/www\.famousfootwear\.com\/product\/[a-z0-9]+(?:-[a-z0-9]+){0,24}-[0-9]{4,12}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function parseImageUpload(value: unknown) {
  if (!isRecord(value) || value.kind !== "image") return null
  const id = value.id
  const name = value.name
  const data = value.data
  if (typeof id !== "string" || !PRODUCT_ID.test(id)) return null
  if (typeof name !== "string" || !IMAGE_NAME.test(name)) return null
  if (typeof data !== "string" || data.length < 100 || data.length > 600_000) return null
  const bytes = Buffer.from(data, "base64")
  if (bytes.length < 1000 || bytes.length > 400_000) return null
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const webp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP"
  if (name.endsWith(".webp") ? !webp : !jpeg) return null
  return { id, name, bytes }
}

export async function saveUploadedImage(id: string, name: string, bytes: Buffer) {
  const folder = path.join(process.cwd(), "public", "uploads", "products", id)
  await mkdir(folder, { recursive: true })
  await writeFile(path.join(folder, name), bytes)
}

function readUploadedProduct(value: unknown): StoredProduct | null {
  if (!isRecord(value)) return null
  const id = value.id
  const source = value.source
  if (typeof id !== "string" || !PRODUCT_ID.test(id)) return null
  const group = id.slice("p_ff03591_".length)
  if (source !== `famousfootwear:03591:${group}`) return null
  const sourceUrl =
    typeof value.sourceUrl === "string" && SOURCE_PAGE.test(value.sourceUrl) && value.sourceUrl.endsWith(`-${group}`)
      ? value.sourceUrl
      : undefined
  if (value.kind !== "shoes" || value.categorySlug !== "shoes" || value.delivery !== "7d") return null
  if (typeof value.name !== "string" || value.name.length < 2 || value.name.length > 120) return null
  if (typeof value.brand !== "string" || value.brand.length < 1 || value.brand.length > 40) return null
  const listed = listedPrices(value, 2000)
  if (!listed) return null
  const { costUsd, storePrice, sellingPrice: sell, priceUsd } = listed
  const compareAtUsd = value.compareAtUsd
  if (typeof priceUsd !== "number" || priceUsd <= 0 || priceUsd > 5000) return null
  if (compareAtUsd !== null && (typeof compareAtUsd !== "number" || compareAtUsd <= priceUsd)) return null
  if (typeof value.weightKg !== "number" || value.weightKg <= 0 || value.weightKg > 5) return null
  const subcategory = value.subcategorySlug
  if (subcategory !== "mens" && subcategory !== "womens" && subcategory !== "kids" && subcategory !== "unisex") return null
  if (!isRecord(value.descriptions)) return null
  const ka = value.descriptions.ka
  const en = value.descriptions.en
  if (typeof ka !== "string" || typeof en !== "string" || ka.length > 400 || en.length > 400) return null
  const customerText = (value: string) => (/price'?s corner|famous footwear|wilmington|ფილიალ/i.test(value) ? "" : value)
  if (!Array.isArray(value.colors) || value.colors.length === 0 || value.colors.length > 8) return null
  const colors = []
  for (const color of value.colors) {
    if (!isRecord(color)) return null
    if (typeof color.name !== "string" || color.name.length < 1 || color.name.length > 40) return null
    if (typeof color.hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color.hex)) return null
    if (typeof color.mainImage !== "number") return null
    if (!Array.isArray(color.images) || color.images.length === 0 || color.images.length > 6) return null
    if (!Array.isArray(color.sizes) || color.sizes.length === 0 || color.sizes.length > 40) return null
    const images: string[] = []
    for (const image of color.images) {
      if (typeof image !== "string") return null
      const prefix = `/uploads/products/${id}/`
      if (image.startsWith(prefix)) {
        const filename = image.slice(prefix.length)
        if (!IMAGE_NAME.test(filename)) return null
        images.push(image)
      } else if (PHOTO_URL.test(image)) {
        images.push(image)
      } else return null
    }
    if (color.mainImage < 0 || color.mainImage >= images.length) return null
    const sizes = []
    for (const size of color.sizes) {
      if (!isRecord(size)) return null
      if (typeof size.label !== "string" || size.label.length < 1 || size.label.length > 16) return null
      if (size.qty !== 0 && size.qty !== 1) return null
      if (typeof size.sku !== "string" || !/^[A-Za-z0-9-]{1,48}$/.test(size.sku)) return null
      sizes.push({ label: size.label, qty: size.qty, sku: size.sku })
    }
    colors.push({ name: color.name, hex: color.hex, images, mainImage: color.mainImage, sizes })
  }
  const names: Record<string, string> = {
    mens: "მამაკაცის",
    womens: "ქალის",
    kids: "საბავშვო",
    unisex: "უნისექსი",
  }
  return {
    id,
    createdAt: new Date().toISOString(),
    categorySlug: "shoes",
    categoryName: "ფეხსაცმელი",
    subcategorySlug: subcategory,
    subcategoryName: names[subcategory],
    name: value.name,
    brand: value.brand,
    source,
    ...(sourceUrl ? { sourceUrl } : {}),
    store: internalStoreName(source),
    costUsd,
    storePrice,
    sellingPrice: sell,
    priceUsd,
    compareAtUsd: typeof compareAtUsd === "number" ? compareAtUsd : null,
    saleEndsAt: readSaleEndsAt(value.saleEndsAt),
    weightKg: value.weightKg,
    delivery: "7d",
    descriptions: { ka: customerText(ka), en: customerText(en) },
    kind: "shoes",
    colors,
    tech: null,
    options: [],
  }
}

export function parseProductUpload(value: unknown) {
  if (!isRecord(value) || value.kind !== "product") return null
  return readUploadedProduct(value.product)
}

export function parseScanComplete(value: unknown) {
  return readScanComplete(value, SOURCE_PREFIX)
}

export async function applyScanComplete(scan: { checked: string[]; stocked: string[] }) {
  return markMissingStock(SOURCE_PREFIX, scan.checked, scan.stocked)
}

export async function saveUploadedProduct(product: StoredProduct) {
  for (const color of product.colors) {
    for (const image of color.images) {
      if (!image.startsWith("/")) continue
      await access(path.join(process.cwd(), "public", image.replace(/^\//, "")))
    }
  }
  const existing = (await readStoredProducts()).find((item) => item.id === product.id)
  await upsertProduct(openIfStocked(keepListedPrice(product, existing)))
  revalidatePath("/", "layout")
  revalidatePath("/admin", "layout")
}
