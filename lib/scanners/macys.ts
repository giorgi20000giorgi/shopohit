import { access, mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { revalidatePath } from "next/cache"
import { authorizeUpload } from "@/lib/scanners/upload-auth"
import { listedPrices } from "@/lib/products/markup"
import { readSaleEndsAt } from "@/lib/products/sale-window"
import { readStoredProducts, upsertProduct } from "@/lib/products/store"
import { keepListedPrice, markMissingStock, openIfStocked, readScanComplete, readUploadedColors } from "@/lib/scanners/guards"
import { resolveKind } from "@/lib/products/catalog"
import { internalStoreName } from "@/lib/products/stores"
import type { StoredProduct } from "@/lib/products/types"

const SOURCE_PREFIX = "macys:74:"
const PRODUCT_ID = /^p_macys74_[0-9]{5,12}$/
const IMAGE_NAME = /^\d{1,3}-\d{1,2}\.webp$/
const SOURCE_URL = /^https:\/\/www\.macys\.com\/shop\/product\/[a-z0-9.]+(?:-[a-z0-9.]+){0,48}\?ID=[0-9]{5,12}$/

const PLACES = {
  wallets: { categorySlug: "bags", categoryName: "ჩანთები და აქსესუარები", subcategorySlug: "wallets", subcategoryName: "საფულეები", weightKg: 0.3 },
  bags: { categorySlug: "bags", categoryName: "ჩანთები და აქსესუარები", subcategorySlug: "bags", subcategoryName: "ჩანთები", weightKg: 0.9 },
  classic: { categorySlug: "watches", categoryName: "საათები", subcategorySlug: "classic", subcategoryName: "კლასიკური", weightKg: 0.2 },
  smart: { categorySlug: "watches", categoryName: "საათები", subcategorySlug: "smart", subcategoryName: "სმარტ საათები", weightKg: 0.15 },
  perfume: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "perfume", subcategoryName: "სუნამოები", weightKg: 0.4 },
  skincare: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "skincare", subcategoryName: "კოსმეტიკა", weightKg: 0.4 },
  makeup: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "makeup", subcategoryName: "მაკიაჟი", weightKg: 0.3 },
  haircare: { categorySlug: "beauty", categoryName: "პარფიუმერია და თავის მოვლა", subcategorySlug: "haircare", subcategoryName: "თავის მოვლა", weightKg: 0.5 },
  shoes: { categorySlug: "shoes", categoryName: "ფეხსაცმელი", subcategorySlug: "unisex", subcategoryName: "ფეხსაცმელი", weightKg: 0.9 },
  tshirts: { categorySlug: "clothing", categoryName: "ტანსაცმელი", subcategorySlug: "tshirts", subcategoryName: "მაისურები", weightKg: 0.4 },
  pants: { categorySlug: "clothing", categoryName: "ტანსაცმელი", subcategorySlug: "pants", subcategoryName: "შარვლები", weightKg: 0.6 },
  hoodies: { categorySlug: "clothing", categoryName: "ტანსაცმელი", subcategorySlug: "hoodies", subcategoryName: "ჰუდები", weightKg: 0.6 },
  jackets: { categorySlug: "clothing", categoryName: "ტანსაცმელი", subcategorySlug: "jackets", subcategoryName: "ქურთუკები", weightKg: 0.8 },
  sale: { categorySlug: "sale", categoryName: "ფასდაკლება", subcategorySlug: "clearance", subcategoryName: "Sale / Clearance", weightKg: 0.5 },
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

export function macysPlace(name: string): PlaceKey | null {
  const text = name.toLowerCase()
  if (phrase(text, ["card case", "wristlet", "wallet", "wallets"])) return "wallets"
  if (phrase(text, ["handbag", "handbags", "tote", "totes", "crossbody", "shoulder bag", "backpack", "backpacks", "satchel", "satchels"])) return "bags"
  if (phrase(text, ["smart watch", "smartwatch", "smart-watch"])) return "smart"
  if (/\bwatch\s+(band|strap|box|winder)\b/i.test(text)) return null
  if (phrase(text, ["watch", "watches"])) return "classic"
  if (phrase(text, ["eau de parfum", "eau de toilette", "perfume", "perfumes", "parfum", "cologne", "colognes"])) return "perfume"
  if (phrase(text, ["sneaker", "sneakers", "shoe", "shoes", "boot", "boots", "bootie", "booties", "sandal", "sandals", "heel", "heels", "loafer", "loafers", "slipper", "slippers", "pump", "pumps"])) return "shoes"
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
  const webId = id.slice("p_macys74_".length)
  if (source !== `${SOURCE_PREFIX}${webId}`) return null
  if (typeof value.name !== "string" || value.name.length < 2 || value.name.length > 120) return null
  if (typeof value.brand !== "string" || value.brand.length < 1 || value.brand.length > 40) return null
  const placeKey = (Object.keys(PLACES) as PlaceKey[]).find(
    (key) => PLACES[key].categorySlug === value.categorySlug && PLACES[key].subcategorySlug === value.subcategorySlug,
  )
  const place = placeKey ? PLACES[placeKey] : null
  if (!place || value.categorySlug !== place.categorySlug || value.subcategorySlug !== place.subcategorySlug) return null
  if (value.delivery !== "7d") return null
  const sourceUrl = value.sourceUrl
  if (typeof sourceUrl !== "string" || !SOURCE_URL.test(sourceUrl) || !sourceUrl.endsWith(`?ID=${webId}`)) return null
  const listed = listedPrices(value, 8000)
  if (!listed) return null
  const { costUsd, storePrice, sellingPrice: sell, priceUsd } = listed
  const compareAtUsd = value.compareAtUsd
  if (typeof priceUsd !== "number" || priceUsd <= 0 || priceUsd > 8000) return null
  if (compareAtUsd !== null && (typeof compareAtUsd !== "number" || compareAtUsd <= priceUsd)) return null
  if (typeof value.weightKg !== "number" || Math.abs(value.weightKg - place.weightKg) > 0.001) return null
  if (!isRecord(value.descriptions)) return null
  const customerText = (text: string) =>
    text
      .replace(/\b(?:macy'?s|sephora|bj'?s|costco|christiana(?:\s+mall)?|newark|finish\s*line)\b/gi, "")
      .replace(/\b(?:19702|19720|19805)\b/g, "")
      .replace(/ფილიალ\S*/g, "")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, 4000)
  const ka = value.descriptions.ka
  const en = value.descriptions.en
  if (typeof ka !== "string" || typeof en !== "string" || ka.length > 4000 || en.length > 4000) return null
  const submittedColors = Array.isArray(value.colors) ? value.colors : []
  const colors = submittedColors.length ? readUploadedColors(submittedColors, id) : null
  if (submittedColors.length > 0 && !colors) return null
  if (!colors && (!Array.isArray(value.options) || value.options.length === 0 || value.options.length > 500)) return null
  const options = []
  if (!colors && Array.isArray(value.options)) {
    for (const option of value.options) {
      if (!isRecord(option)) return null
      if (typeof option.colorName !== "string" || option.colorName.length < 1 || option.colorName.length > 80) return null
      if (typeof option.colorHex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(option.colorHex)) return null
      if (typeof option.volume !== "string" || option.volume.length > 40) return null
      if (typeof option.mainImage !== "number") return null
      if (option.qty !== 0 && option.qty !== 1) return null
      if (!Array.isArray(option.images) || option.images.length === 0 || option.images.length > 8) return null
      const images: string[] = []
      for (const image of option.images) {
        if (typeof image !== "string") return null
        const prefix = `/uploads/products/${id}/`
        if (!image.startsWith(prefix)) return null
        const filename = image.slice(prefix.length)
        if (!IMAGE_NAME.test(filename)) return null
        images.push(image)
      }
      if (option.mainImage < 0 || option.mainImage >= images.length) return null
      options.push({
        colorName: option.colorName,
        colorHex: option.colorHex,
        volume: option.volume,
        images,
        mainImage: option.mainImage,
        qty: option.qty,
      })
    }
  }
  const stocked = colors
    ? colors.some((color) => color.sizes.some((size) => size.qty > 0))
    : options.some((option) => option.qty > 0)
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
    inStock: stocked,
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
    kind: resolveKind(place.categorySlug, place.subcategorySlug),
    colors: colors || [],
    tech: null,
    options: colors ? [] : options,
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
  const files = [
    ...product.options.flatMap((option) => option.images),
    ...product.colors.flatMap((color) => color.images),
  ]
  for (const image of files) {
    await access(path.join(process.cwd(), "public", image.replace(/^\//, "")))
  }
  const existing = (await readStoredProducts()).find((item) => item.id === product.id)
  await upsertProduct(openIfStocked(keepListedPrice(product, existing)))
  revalidatePath("/", "layout")
  revalidatePath("/admin", "layout")
}
