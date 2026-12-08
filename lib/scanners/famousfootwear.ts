import { revalidatePath } from "next/cache"
import { readStoredProducts, replaceProduct } from "@/lib/products/store"
import type { StoredProduct } from "@/lib/products/types"

const SOURCE_PREFIX = "famousfootwear:03591:"
const ORGANIZATION = "caleresproduction4uzryqju"
const CATALOG_SOURCE = "20000_FamousFootwear_Catalog"
const SEARCH_HUB = "FamousStoreLocator"
const STORE_NUMBER = "03591"

export const FAMOUS_TEST_LIMIT = 2

type ScanLine = {
  name: string
  inStock: number
  outOfStock: number
}

export type ScanState = { ok: true; lines: ScanLine[] } | { ok: false; error: string } | null

export async function loadStoreSkus(token: string) {
  const response = await fetch("https://platform.cloud.coveo.com/rest/search/v3", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      organizationId: ORGANIZATION,
      aq: `@storeid==${STORE_NUMBER}`,
      cq: `@source==${CATALOG_SOURCE}`,
      searchHub: SEARCH_HUB,
      numberOfResults: 1,
    }),
    cache: "no-store",
  })
  if (!response.ok) throw new Error("coveo")
  const json = (await response.json()) as { results?: { raw?: { storeid?: string; sku?: unknown } }[] }
  const raw = json.results?.[0]?.raw
  if (!raw || raw.storeid !== STORE_NUMBER || !Array.isArray(raw.sku)) throw new Error("coveo")
  return new Set(raw.sku.map(String))
}

function withStoreStock(product: StoredProduct, skus: Set<string>) {
  let inStock = 0
  let outOfStock = 0
  const colors = product.colors.map((color) => ({
    ...color,
    sizes: color.sizes.map((size) => {
      if (!size.sku) return size
      const qty = skus.has(size.sku) ? 1 : 0
      if (qty > 0) inStock += 1
      else outOfStock += 1
      return { ...size, qty }
    }),
  }))
  return { product: { ...product, colors }, inStock, outOfStock }
}

export async function syncFamousFootwearStock(): Promise<ScanState> {
  const token = process.env.FAMOUS_COVEO_TOKEN?.trim()
  if (!token) return { ok: false, error: "სკანერის გასაღები სერვერზე არ დგას" }

  let skus: Set<string>
  try {
    skus = await loadStoreSkus(token)
  } catch {
    return { ok: false, error: "Price's Corner-ის მარაგი ვერ წამოვიდა" }
  }

  const products = await readStoredProducts()
  const targets = products.filter((product) => product.source.startsWith(SOURCE_PREFIX)).slice(0, FAMOUS_TEST_LIMIT)
  if (targets.length === 0) return { ok: false, error: "სატესტო პროდუქტები ჯერ არ არის ჩაწერილი" }

  const lines: ScanLine[] = []
  for (const product of targets) {
    const next = withStoreStock(product, skus)
    await replaceProduct(next.product)
    lines.push({ name: product.name, inStock: next.inStock, outOfStock: next.outOfStock })
  }

  revalidatePath("/", "layout")
  revalidatePath("/admin", "layout")
  return { ok: true, lines }
}
