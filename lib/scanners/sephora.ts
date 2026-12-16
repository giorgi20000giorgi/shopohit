import { access, mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { revalidatePath } from "next/cache"
import { authorizeUpload } from "@/lib/scanners/upload-auth"
import { listedPrices } from "@/lib/products/markup"
import { readSaleEndsAt } from "@/lib/products/sale-window"
import { readStoredProducts, upsertProduct } from "@/lib/products/store"
import { keepListedPrice, markMissingStock, openIfStocked, readScanComplete } from "@/lib/scanners/guards"
import { internalStoreName } from "@/lib/products/stores"
import type { StoredProduct } from "@/lib/products/types"

const SOURCE_PREFIX = "sephora:0644:"
const PRODUCT_ID = /^p_sephora0644_[0-9]{5,12}$/
const IMAGE_NAME = /^0-[0-3]\.webp$/
const SOURCE_URL = /^https:\/\/www\.sephora\.com\/product\/[a-z0-9]+(?:-[a-z0-9]+)*-P[0-9]{4,12}\?skuId=[0-9]{5,12}$/i

const PLACES = {
  perfume: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "perfume", subcategoryName: "სუნამოები", weightKg: 0.4 },
  haircare: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "haircare", subcategoryName: "თავის მოვლა", weightKg: 0.5 },
  skincare: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "skincare", subcategoryName: "თავის მოვლა", weightKg: 0.5 },
  makeup: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "makeup", subcategoryName: "მაკიაჟი", weightKg: 0.3 },
  sets: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "sets", subcategoryName: "სასაჩუქრე ნაკრებები", weightKg: 0.6 },
  bestsellers: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "bestsellers", subcategoryName: "Best Sellers", weightKg: 0.4 },
} as const

type PlaceKey = keyof typeof PLACES

export { authorizeUpload }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function phrase(text: string, words: string[]) {
  return words.some((word) => {
    const body = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[\\s-]+")
    return new RegExp(`(?:^|[^a-z0-9])${body}(?=$|[^a-z0-9])`, "i").test(text)
  })
}

export function sephoraPlace(name: string): PlaceKey | null {
  const text = name.toLowerCase()
  const perfume = phrase(text, ["eau de parfum", "eau de toilette", "perfume", "perfumes", "parfum", "cologne", "colognes", "fragrance", "fragrances"])
  const hair = phrase(text, ["haircare", "hair care", "skincare", "skin care"])
  if (hair) return "haircare"
  if (perfume) return "perfume"
  return null
}

export function parseImageUpload(value: unknown) {
  if (!isRecord(value) || value.kind !== "image") return null
  const id = value.id
  const name = value.name
  const data = value.data
  if (typeof id !== "string" || !PRODUCT_ID.test(id)) return null
  if (typeof name !== "string" || !IMAGE_NAME.test(name)) return null
  if (typeof data !== "string" || data.length < 100 || data.length > 4_200_000) return null
  const bytes = Buffer.from(data, "base64")
  if (bytes.length < 1000 || bytes.length > 3_000_000) return null
  const webp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP"
  if (!webp) return null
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
  const skuId = id.slice("p_sephora0644_".length)
  if (source !== `${SOURCE_PREFIX}${skuId}`) return null
  if (typeof value.name !== "string" || value.name.length < 2 || value.name.length > 120) return null
  if (typeof value.brand !== "string" || value.brand.length < 1 || value.brand.length > 40) return null
  const submittedPlace = typeof value.subcategorySlug === "string" && value.subcategorySlug in PLACES ? value.subcategorySlug as PlaceKey : null
  const placeKey = submittedPlace || sephoraPlace(`${value.brand} ${value.name}`)
  const place = placeKey ? PLACES[placeKey] : null
  if (!place || value.categorySlug !== place.categorySlug || value.subcategorySlug !== place.subcategorySlug) return null
  if (value.delivery !== "7d") return null
  const sourceUrl = value.sourceUrl
  if (typeof sourceUrl !== "string" || !SOURCE_URL.test(sourceUrl) || !sourceUrl.endsWith(`skuId=${skuId}`)) return null
  const listed = listedPrices(value, 2000)
  if (!listed) return null
  const { costUsd, storePrice, sellingPrice: sell, priceUsd } = listed
  const compareAtUsd = value.compareAtUsd
  if (typeof priceUsd !== "number" || priceUsd <= 0 || priceUsd > 2000) return null
  if (compareAtUsd !== null && (typeof compareAtUsd !== "number" || compareAtUsd <= priceUsd)) return null
  if (typeof value.weightKg !== "number" || Math.abs(value.weightKg - place.weightKg) > 0.001) return null
  if (!isRecord(value.descriptions)) return null
  const customerText = (text: string) => (/sephora|christiana|newark|19702|ფილიალ/i.test(text) ? "" : text)
  const ka = value.descriptions.ka
  const en = value.descriptions.en
  if (typeof ka !== "string" || typeof en !== "string" || ka.length > 400 || en.length > 400) return null
  if (!Array.isArray(value.options) || value.options.length !== 1) return null
  const option = value.options[0]
  if (!isRecord(option)) return null
  if (typeof option.colorName !== "string" || option.colorName.length < 1 || option.colorName.length > 40) return null
  if (typeof option.colorHex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(option.colorHex)) return null
  if (typeof option.volume !== "string" || option.volume.length > 24) return null
  if (option.mainImage !== 0) return null
  if (option.qty !== 0 && option.qty !== 1) return null
  if (!Array.isArray(option.images) || option.images.length === 0 || option.images.length > 4) return null
  const images: string[] = []
  for (const image of option.images) {
    if (typeof image !== "string") return null
    const prefix = `/uploads/products/${id}/`
    if (!image.startsWith(prefix)) return null
    const filename = image.slice(prefix.length)
    if (!IMAGE_NAME.test(filename)) return null
    images.push(image)
  }
  return {
    id,
    createdAt: new Date().toISOString(),
    categorySlug: place.categorySlug,
    categoryName: place.categoryName,
    subcategorySlug: place.subcategorySlug,
    subcategoryName: place.subcategoryName,
    name: value.name,
    brand: value.brand,
    source,
    sourceUrl,
    inStock: option.qty > 0,
    store: internalStoreName(source),
    costUsd,
    storePrice,
    sellingPrice: sell,
    priceUsd,
    compareAtUsd: typeof compareAtUsd === "number" ? compareAtUsd : null,
    saleEndsAt: readSaleEndsAt(value.saleEndsAt),
    weightKg: place.weightKg,
    delivery: "7d",
    descriptions: { ka: customerText(ka), en: customerText(en) },
    kind: "simple",
    colors: [],
    tech: null,
    options: [
      {
        colorName: option.colorName,
        colorHex: option.colorHex,
        volume: option.volume,
        images,
        mainImage: 0,
        qty: option.qty,
      },
    ],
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
  for (const option of product.options) {
    for (const image of option.images) {
      await access(path.join(process.cwd(), "public", image.replace(/^\//, "")))
    }
  }
  const existing = (await readStoredProducts()).find((item) => item.id === product.id)
  await upsertProduct(openIfStocked(keepListedPrice(product, existing)))
  revalidatePath("/", "layout")
  revalidatePath("/admin", "layout")
}
