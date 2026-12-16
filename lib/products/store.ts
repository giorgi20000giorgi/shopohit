import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import type { ProductPayload, StoredProduct } from "@/lib/products/types"
import { resolveKind } from "@/lib/products/catalog"
import { readSaleEndsAt } from "@/lib/products/sale-window"
import { internalStoreName } from "@/lib/products/stores"

const directory = path.join(process.cwd(), "data")
const file = path.join(directory, "products.json")

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function readSourceUrl(value: unknown) {
  if (typeof value !== "string") return undefined
  if (/^https:\/\/www\.macys\.com\/shop\/product\/[a-z0-9]+(?:-[a-z0-9]+){0,48}\?ID=[0-9]{5,12}$/.test(value)) return value
  if (/^https:\/\/www\.sephora\.com\/product\/[a-z0-9]+(?:-[a-z0-9]+)*-P[0-9]{4,12}\?skuId=[0-9]{5,12}$/i.test(value)) return value
  if (/^https:\/\/www\.bjs\.com\/product\/[a-z0-9][a-z0-9/_.-]{0,180}$/i.test(value)) return value
  if (/^https:\/\/www\.costco\.com\/[a-z0-9][a-z0-9/_.-]{0,180}$/i.test(value)) return value
  return undefined
}

function parseStored(value: unknown): StoredProduct | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== "string" || typeof value.name !== "string" || typeof value.brand !== "string") return null
  if (typeof value.categorySlug !== "string" || typeof value.subcategorySlug !== "string") return null
  if (typeof value.priceUsd !== "number" || typeof value.weightKg !== "number") return null
  if (value.delivery !== "48h" && value.delivery !== "7d") return null
  const kind = resolveKind(value.categorySlug, value.subcategorySlug)
  return {
    id: value.id,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : new Date(0).toISOString(),
    categorySlug: value.categorySlug,
    categoryName: typeof value.categoryName === "string" ? value.categoryName : value.categorySlug,
    subcategorySlug: value.subcategorySlug,
    subcategoryName: typeof value.subcategoryName === "string" ? value.subcategoryName : value.subcategorySlug,
    name: value.name,
    brand: value.brand,
    source: typeof value.source === "string" ? value.source : "",
    sourceUrl: readSourceUrl(value.sourceUrl),
    inStock: value.inStock === true ? true : value.inStock === false ? false : undefined,
    isPriority: value.isPriority === true ? true : undefined,
    checkedAt: typeof value.checkedAt === "string" && Number.isFinite(Date.parse(value.checkedAt)) ? value.checkedAt : undefined,
    lastCheckedAt:
      typeof value.lastCheckedAt === "string" && Number.isFinite(Date.parse(value.lastCheckedAt)) ? value.lastCheckedAt : undefined,
    store:
      internalStoreName(typeof value.source === "string" ? value.source : "") ||
      (typeof value.store === "string" ? value.store : ""),
    costUsd: typeof value.costUsd === "number" && value.costUsd > 0 ? value.costUsd : undefined,
    storePrice: typeof value.storePrice === "number" && value.storePrice > 0 ? value.storePrice : undefined,
    sellingPrice: typeof value.sellingPrice === "number" && value.sellingPrice > 0 ? value.sellingPrice : undefined,
    priceUsd: value.priceUsd,
    compareAtUsd: typeof value.compareAtUsd === "number" ? value.compareAtUsd : null,
    saleEndsAt: readSaleEndsAt(value.saleEndsAt),
    weightKg: value.weightKg,
    delivery: value.delivery,
    descriptions: isRecord(value.descriptions)
      ? Object.fromEntries(
          Object.entries(value.descriptions).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
        )
      : {},
    kind,
    colors: Array.isArray(value.colors) ? (value.colors as StoredProduct["colors"]) : [],
    tech: isRecord(value.tech) ? (value.tech as StoredProduct["tech"]) : null,
    options: Array.isArray(value.options) ? (value.options as StoredProduct["options"]) : [],
  }
}

async function writeProducts(products: StoredProduct[]) {
  await mkdir(directory, { recursive: true })
  const temp = path.join(directory, `.products-${process.pid}.tmp`)
  await writeFile(temp, `${JSON.stringify(products, null, 2)}\n`, "utf8")
  await copyFile(temp, file)
  await rm(temp, { force: true })
}

export async function readStoredProducts(): Promise<StoredProduct[]> {
  try {
    const raw = await readFile(file, "utf8")
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) throw new Error("data/products.json must contain an array")
    return parsed.map((item, index) => {
      const product = parseStored(item)
      if (!product) throw new Error(`data/products.json item ${index + 1} is invalid`)
      return product
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
}

let writeQueue: Promise<void> = Promise.resolve()

export function appendProduct(product: StoredProduct) {
  const run = writeQueue.then(async () => {
    const current = await readStoredProducts()
    await writeProducts([...current, product])
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export function upsertProduct(product: StoredProduct) {
  const run = writeQueue.then(async () => {
    const current = await readStoredProducts()
    const index = current.findIndex((item) => item.id === product.id)
    const next = current.slice()
    if (index < 0) next.push(product)
    else {
      next[index] = {
        ...product,
        createdAt: current[index].createdAt,
        store: product.store || current[index].store,
        sourceUrl: product.sourceUrl || current[index].sourceUrl,
        costUsd: product.costUsd ?? current[index].costUsd,
        storePrice: product.storePrice ?? current[index].storePrice,
        sellingPrice: product.sellingPrice ?? current[index].sellingPrice,
        saleEndsAt: product.saleEndsAt ?? current[index].saleEndsAt,
        inStock: product.inStock !== undefined ? product.inStock : current[index].inStock,
        isPriority: product.isPriority !== undefined ? product.isPriority : current[index].isPriority,
        checkedAt: product.checkedAt || current[index].checkedAt,
        lastCheckedAt: product.lastCheckedAt || current[index].lastCheckedAt,
      }
    }
    await writeProducts(next)
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export function replaceProduct(product: StoredProduct) {
  const run = writeQueue.then(async () => {
    const current = await readStoredProducts()
    const index = current.findIndex((item) => item.id === product.id)
    if (index < 0) throw new Error("missing product")
    const next = current.slice()
    next[index] = {
      ...product,
      createdAt: current[index].createdAt,
      store: product.store || current[index].store,
      sourceUrl: product.sourceUrl || current[index].sourceUrl,
      costUsd: product.costUsd ?? current[index].costUsd,
      storePrice: product.storePrice ?? current[index].storePrice,
      sellingPrice: product.sellingPrice ?? current[index].sellingPrice,
      saleEndsAt: product.saleEndsAt ?? current[index].saleEndsAt,
      inStock: product.inStock !== undefined ? product.inStock : current[index].inStock,
      isPriority: product.isPriority !== undefined ? product.isPriority : current[index].isPriority,
      checkedAt: product.checkedAt || current[index].checkedAt,
      lastCheckedAt: product.lastCheckedAt || current[index].lastCheckedAt,
    }
    await writeProducts(next)
  })
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

function imageIndex(ids: string[], mainId: string) {
  const index = ids.indexOf(mainId)
  return index >= 0 ? index : 0
}

export function toStoredProduct(id: string, payload: ProductPayload, images: Map<string, string>): StoredProduct {
  const paths = (ids: string[], mainId: string) => ({
    images: ids.map((photoId) => images.get(photoId) ?? ""),
    mainImage: imageIndex(ids, mainId),
  })

  return {
    id,
    createdAt: new Date().toISOString(),
    categorySlug: payload.categorySlug,
    categoryName: payload.categoryName,
    subcategorySlug: payload.subcategorySlug,
    subcategoryName: payload.subcategoryName,
    name: payload.name,
    brand: payload.brand,
    source: payload.source,
    priceUsd: payload.priceUsd,
    compareAtUsd: payload.compareAtUsd,
    weightKg: payload.weightKg,
    delivery: payload.delivery,
    descriptions: payload.descriptions,
    kind: resolveKind(payload.categorySlug, payload.subcategorySlug),
    colors: payload.colors.map((color) => ({
      name: color.name,
      hex: color.hex,
      ...paths(color.photoIds, color.mainPhotoId),
      sizes: color.sizes,
    })),
    tech: payload.tech
      ? {
          model: payload.tech.model,
          ram: payload.tech.ram,
          storage: payload.tech.storage,
          condition: payload.tech.condition,
          colorName: payload.tech.colorName,
          colorHex: payload.tech.colorHex,
          ...paths(payload.tech.photoIds, payload.tech.mainPhotoId),
          qty: payload.tech.qty,
        }
      : null,
    options: payload.simples.map((item) => ({
      colorName: item.colorName,
      colorHex: item.colorHex,
      volume: item.volume,
      ...paths(item.photoIds, item.mainPhotoId),
      qty: item.qty,
    })),
  }
}
