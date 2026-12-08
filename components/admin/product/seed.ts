import { BLANK_SIMPLE, BLANK_TECH, type ColorState, type SimpleState, type SizeState, type TechState } from "@/components/admin/product/state"
import { isSized, resolveKind, sizePreset, type VariantKind } from "@/lib/products/catalog"
import type { StoredProduct } from "@/lib/products/types"

export type EditorSeed = {
  categorySlug: string
  subcategorySlug: string
  name: string
  brand: string
  source: string
  cost: number | null
  price: string
  compare: string
  weight: string
  delivery: "48h" | "7d"
  descriptions: Record<string, string>
  colors: ColorState[]
  tech: TechState
  simples: SimpleState[]
  photos: Record<string, string>
  kept: Record<string, string>
  seq: number
}

function sizeRows(kind: VariantKind, stored: { label: string; qty: number; sku?: string }[]): SizeState[] {
  const rows = sizePreset(kind).map((label) => {
    const found = stored.find((size) => size.label.toLowerCase() === label.toLowerCase())
    return { label, qty: found?.qty ?? 1, selected: Boolean(found), sku: found?.sku }
  })
  for (const size of stored) {
    if (rows.some((row) => row.label.toLowerCase() === size.label.toLowerCase())) continue
    rows.push({ label: size.label, qty: size.qty, selected: true, sku: size.sku })
  }
  return rows
}

export function seedEditor(product: StoredProduct): EditorSeed {
  let seq = 0
  const next = (prefix: "p" | "c" | "s") => {
    seq += 1
    return `${prefix}-${seq}`
  }
  const photos: Record<string, string> = {}
  const kept: Record<string, string> = {}

  function takeImages(images: string[], mainIndex: number) {
    const ids: string[] = []
    let mainPhotoId = ""
    images.forEach((src, index) => {
      if (!src.startsWith("/uploads/products/")) return
      const id = next("p")
      photos[id] = src
      kept[id] = src
      ids.push(id)
      if (index === mainIndex) mainPhotoId = id
    })
    return { photoIds: ids, mainPhotoId: mainPhotoId || ids[0] || "" }
  }

  const kind = resolveKind(product.categorySlug, product.subcategorySlug)
  const colors: ColorState[] = isSized(kind)
    ? product.colors.map((color) => ({
        id: next("c"),
        name: color.name,
        hex: color.hex,
        ...takeImages(color.images, color.mainImage),
        sizes: sizeRows(kind, color.sizes),
        customSize: "",
      }))
    : []
  const tech: TechState = product.tech
    ? {
        model: product.tech.model,
        ram: product.tech.ram,
        storage: product.tech.storage,
        condition: product.tech.condition,
        colorName: product.tech.colorName,
        colorHex: product.tech.colorHex,
        ...takeImages(product.tech.images, product.tech.mainImage),
        qty: product.tech.qty,
      }
    : { ...BLANK_TECH, photoIds: [] }
  const simples: SimpleState[] =
    kind === "simple" && product.options.length > 0
      ? product.options.map((item) => ({
          id: next("s"),
          colorName: item.colorName,
          colorHex: item.colorHex,
          volume: item.volume,
          ...takeImages(item.images, item.mainImage),
          qty: item.qty,
        }))
      : [{ ...BLANK_SIMPLE, photoIds: [] }]

  return {
    categorySlug: product.categorySlug,
    subcategorySlug: product.subcategorySlug,
    name: product.name,
    brand: product.brand,
    source: product.source,
    cost: product.costUsd ?? null,
    price: String(product.priceUsd),
    compare: product.compareAtUsd === null ? "" : String(product.compareAtUsd),
    weight: String(product.weightKg),
    delivery: product.delivery,
    descriptions: product.descriptions,
    colors,
    tech,
    simples,
    photos,
    kept,
    seq,
  }
}
