import type { VariantKind } from "@/lib/products/catalog"

export type CatalogCategory = {
  slug: string
  name: string
  custom?: boolean
  subcategories: { slug: string; name: string }[]
}

export type SizePayload = {
  label: string
  qty: number
  sku?: string
}

export type ColorPayload = {
  id: string
  name: string
  hex: string
  photoIds: string[]
  mainPhotoId: string
  sizes: SizePayload[]
}

export type TechPayload = {
  model: string
  ram: string
  storage: string
  condition: "new" | "open-box"
  colorName: string
  colorHex: string
  photoIds: string[]
  mainPhotoId: string
  qty: number
}

export type SimplePayload = {
  id: string
  colorName: string
  colorHex: string
  volume: string
  photoIds: string[]
  mainPhotoId: string
  qty: number
}

export type ProductPayload = {
  categorySlug: string
  categoryName: string
  subcategorySlug: string
  subcategoryName: string
  name: string
  brand: string
  source: string
  priceUsd: number
  compareAtUsd: number | null
  weightKg: number
  delivery: "48h" | "7d"
  descriptions: Record<string, string>
  colors: ColorPayload[]
  tech: TechPayload | null
  simples: SimplePayload[]
}

export type StoredColor = {
  name: string
  hex: string
  images: string[]
  mainImage: number
  sizes: SizePayload[]
}

export type StoredTech = {
  model: string
  ram: string
  storage: string
  condition: "new" | "open-box"
  colorName: string
  colorHex: string
  images: string[]
  mainImage: number
  qty: number
}

export type StoredOption = {
  colorName: string
  colorHex: string
  volume: string
  images: string[]
  mainImage: number
  qty: number
}

export type StoredProduct = {
  id: string
  createdAt: string
  categorySlug: string
  categoryName: string
  subcategorySlug: string
  subcategoryName: string
  name: string
  brand: string
  source: string
  store?: string
  /** False after a finished store scan found no branch stock. Absent means the last scan did not mark it. */
  inStock?: boolean
  /** Priority models refresh every 24 hours. The rest refresh every 48 hours. */
  isPriority?: boolean
  /** Last time a scanner confirmed price and pickup stock. */
  checkedAt?: string
  /** Same confirmation time. Refresh reads this first. */
  lastCheckedAt?: string
  /** Admin-only link to the original product page. Never sent to the storefront. */
  sourceUrl?: string
  costUsd?: number
  /** Store shelf price. The storefront does not read this. */
  storePrice?: number
  /** Marked-up price. Matches priceUsd until an admin markup tool replaces it. */
  sellingPrice?: number
  priceUsd: number
  compareAtUsd: number | null
  /** Store sale end minus 48 hours. Absent when the store gave no exact end date. */
  saleEndsAt?: string
  weightKg: number
  delivery: "48h" | "7d"
  descriptions: Record<string, string>
  kind: VariantKind
  colors: StoredColor[]
  tech: StoredTech | null
  options: StoredOption[]
}

export type SaveResult = { ok: true } | { ok: false; error: string }
