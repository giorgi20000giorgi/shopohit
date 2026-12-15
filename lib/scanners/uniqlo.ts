import { access, mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { revalidatePath } from "next/cache"
import { authorizeUpload } from "@/lib/scanners/famousfootwear"
import { listedPrices } from "@/lib/products/markup"
import { readSaleEndsAt } from "@/lib/products/sale-window"
import { readStoredProducts, upsertProduct } from "@/lib/products/store"
import { keepListedPrice, markMissingStock, openIfStocked, readScanComplete } from "@/lib/scanners/guards"
import { internalStoreName } from "@/lib/products/stores"
import type { StoredProduct } from "@/lib/products/types"

const SOURCE_PREFIX = "uniqlo:129991:"
const PRODUCT_ID = /^p_uq129991_[0-9]{8,12}$/
const PRODUCT_CODE = /^E[0-9]{5,9}-[0-9]{3}$/
const IMAGE_NAME = /^[0-9]{1,2}-(main|s1|s2|s3)\.(jpg|webp)$/
const SOURCE_URL = /^https:\/\/www\.uniqlo\.com\/us\/en\/products\/E[0-9]{5,9}-[0-9]{3}\/[0-9]{2}$/
const CLOTHING = {
  tshirts: "მაისურები",
  pants: "შარვლები",
  hoodies: "ჰუდები",
  jackets: "ქურთუკები",
} as const

export { authorizeUpload }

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
  if (typeof data !== "string" || data.length < 100 || data.length > 2_200_000) return null
  const bytes = Buffer.from(data, "base64")
  if (bytes.length < 1000 || bytes.length > 1_500_000) return null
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
  if (typeof source !== "string" || !source.startsWith(SOURCE_PREFIX)) return null
  const code = source.slice(SOURCE_PREFIX.length)
  if (!PRODUCT_CODE.test(code) || code.slice(1).replace("-", "") !== id.slice("p_uq129991_".length)) return null
  const sourceUrl = value.sourceUrl
  const group = code.split("-")[1]?.slice(-2)
  if (typeof sourceUrl !== "string" || sourceUrl !== `https://www.uniqlo.com/us/en/products/${code}/${group}`) return null
  if (!SOURCE_URL.test(sourceUrl)) return null
  if (value.delivery !== "7d" || value.brand !== "UNIQLO") return null
  const kids = value.categorySlug === "kids" && value.subcategorySlug === "clothing"
  const clothing =
    value.categorySlug === "clothing" &&
    (value.subcategorySlug === "tshirts" ||
      value.subcategorySlug === "pants" ||
      value.subcategorySlug === "hoodies" ||
      value.subcategorySlug === "jackets")
  if (!kids && !clothing) return null
  if (kids && value.kind !== "kids-apparel") return null
  if (clothing && value.kind !== "apparel") return null
  const subcategorySlug: "clothing" | keyof typeof CLOTHING = kids
    ? "clothing"
    : value.subcategorySlug === "pants" || value.subcategorySlug === "hoodies" || value.subcategorySlug === "jackets"
      ? value.subcategorySlug
      : "tshirts"
  const subcategoryName = subcategorySlug === "clothing" ? "ტანსაცმელი" : CLOTHING[subcategorySlug]
  if (typeof value.name !== "string" || value.name.length < 2 || value.name.length > 120) return null
  const listed = listedPrices(value, 2000)
  if (!listed) return null
  const { costUsd, storePrice, sellingPrice: sell, priceUsd } = listed
  const compareAtUsd = value.compareAtUsd
  if (typeof priceUsd !== "number" || priceUsd <= 0 || priceUsd > 5000) return null
  if (compareAtUsd !== null && (typeof compareAtUsd !== "number" || compareAtUsd <= priceUsd)) return null
  if (typeof value.weightKg !== "number" || value.weightKg <= 0 || value.weightKg > 5) return null
  if (!isRecord(value.descriptions)) return null
  const customerText = (text: string) => (/uniqlo|christiana|newark|19702|ფილიალ/i.test(text) ? "" : text)
  const ka = value.descriptions.ka
  const en = value.descriptions.en
  if (typeof ka !== "string" || typeof en !== "string" || ka.length > 400 || en.length > 400) return null
  if (!Array.isArray(value.colors) || value.colors.length === 0 || value.colors.length > 30) return null
  const colors = []
  for (const color of value.colors) {
    if (!isRecord(color)) return null
    if (typeof color.name !== "string" || color.name.length < 1 || color.name.length > 40) return null
    if (typeof color.hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color.hex)) return null
    if (typeof color.mainImage !== "number") return null
    if (!Array.isArray(color.images) || color.images.length === 0 || color.images.length > 4) return null
    if (!Array.isArray(color.sizes) || color.sizes.length === 0 || color.sizes.length > 48) return null
    const images: string[] = []
    for (const image of color.images) {
      if (typeof image !== "string") return null
      const prefix = `/uploads/products/${id}/`
      if (!image.startsWith(prefix)) return null
      const filename = image.slice(prefix.length)
      if (!IMAGE_NAME.test(filename)) return null
      images.push(image)
    }
    if (color.mainImage < 0 || color.mainImage >= images.length) return null
    const sizes = []
    for (const size of color.sizes) {
      if (!isRecord(size)) return null
      if (typeof size.label !== "string" || size.label.length < 1 || size.label.length > 24) return null
      if (size.qty !== 0 && size.qty !== 1) return null
      if (typeof size.sku !== "string" || !/^[0-9]{6,14}$/.test(size.sku)) return null
      sizes.push({ label: size.label, qty: size.qty, sku: size.sku })
    }
    colors.push({ name: color.name, hex: color.hex, images, mainImage: color.mainImage, sizes })
  }
  if (!colors.some((color) => color.sizes.some((size) => size.qty === 1))) return null
  return {
    id,
    createdAt: new Date().toISOString(),
    categorySlug: kids ? "kids" : "clothing",
    categoryName: kids ? "საბავშვო" : "ტანსაცმელი",
    subcategorySlug,
    subcategoryName,
    name: value.name,
    brand: "UNIQLO",
    source,
    sourceUrl,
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
    kind: kids ? "kids-apparel" : "apparel",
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
      await access(path.join(process.cwd(), "public", image.replace(/^\//, "")))
    }
  }
  const existing = (await readStoredProducts()).find((item) => item.id === product.id)
  await upsertProduct(openIfStocked(keepListedPrice(product, existing)))
  revalidatePath("/", "layout")
  revalidatePath("/admin", "layout")
}
