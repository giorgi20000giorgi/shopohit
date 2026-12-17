import { isSized, resolveKind } from "@/lib/products/catalog"
import { parseAmount } from "@/lib/products/money"
import type { ColorPayload, ProductPayload, SimplePayload, SizePayload, TechPayload } from "@/lib/products/types"

export type ParseResult = { ok: true; payload: ProductPayload } | { ok: false; error: string }

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const HEX = /^#[0-9a-fA-F]{6}$/
const PHOTO = /^p-\d+$/
const COLOR_ID = /^c-\d+$/
const SIMPLE_ID = /^s-\d+$/
const LANG = /^[a-z]{2,8}$/

function text(value: unknown, max: number) {
  if (typeof value !== "string") return null
  const clean = value.trim()
  if (!clean || clean.length > max) return null
  return clean
}

function slug(value: unknown) {
  const clean = text(value, 48)
  if (!clean || !SLUG.test(clean)) return null
  return clean
}

function photos(value: unknown) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 6) return null
  const ids: string[] = []
  for (const item of value) {
    if (typeof item !== "string" || !PHOTO.test(item) || ids.includes(item)) return null
    ids.push(item)
  }
  return ids
}

function mainPhoto(value: unknown, ids: string[]) {
  if (typeof value === "string" && ids.includes(value)) return value
  return ids[0]
}

function qty(value: unknown) {
  const amount = parseAmount(value)
  if (amount === null || !Number.isInteger(amount) || amount < 0 || amount > 999) return null
  return amount
}

function readSizes(value: unknown) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 40) return null
  const sizes: SizePayload[] = []
  for (const item of value) {
    if (!item || typeof item !== "object") return null
    const row = item as { label?: unknown; qty?: unknown; sku?: unknown }
    const label = text(row.label, 32)
    const count = qty(row.qty)
    const skuRaw = typeof row.sku === "string" ? row.sku.trim() : ""
    const sku = /^[A-Za-z0-9-]{1,48}$/.test(skuRaw) ? skuRaw : undefined
    if (!label || count === null) return null
    if (sizes.some((size) => size.label.toLowerCase() === label.toLowerCase())) return null
    sizes.push(sku ? { label, qty: count, sku } : { label, qty: count })
  }
  return sizes
}

function readColors(value: unknown): ColorPayload[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 8) return null
  const colors: ColorPayload[] = []
  for (const item of value) {
    if (!item || typeof item !== "object") return null
    const row = item as Partial<ColorPayload>
    const id = typeof row.id === "string" && COLOR_ID.test(row.id) ? row.id : null
    const name = text(row.name, 40)
    const hex = typeof row.hex === "string" && HEX.test(row.hex) ? row.hex : null
    const photoIds = photos(row.photoIds)
    const sizes = readSizes(row.sizes)
    if (!id || !name || !hex || !photoIds || !sizes || colors.some((color) => color.id === id)) return null
    colors.push({ id, name, hex, photoIds, mainPhotoId: mainPhoto(row.mainPhotoId, photoIds), sizes })
  }
  return colors
}

function readTech(value: unknown): TechPayload | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<TechPayload>
  const model = text(row.model, 80)
  const ram = typeof row.ram === "string" ? row.ram.trim().slice(0, 40) : null
  const storage = typeof row.storage === "string" ? row.storage.trim().slice(0, 40) : null
  const condition = row.condition === "new" || row.condition === "open-box" ? row.condition : null
  const colorName = text(row.colorName, 40)
  const colorHex = typeof row.colorHex === "string" && HEX.test(row.colorHex) ? row.colorHex : null
  const photoIds = photos(row.photoIds)
  const count = qty(row.qty)
  if (!model || ram === null || storage === null || !condition || !colorName || !colorHex || !photoIds || count === null) {
    return null
  }
  return {
    model,
    ram,
    storage,
    condition,
    colorName,
    colorHex,
    photoIds,
    mainPhotoId: mainPhoto(row.mainPhotoId, photoIds),
    qty: count,
  }
}

function readSimples(value: unknown): SimplePayload[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 8) return null
  const rows: SimplePayload[] = []
  for (const item of value) {
    if (!item || typeof item !== "object") return null
    const row = item as Partial<SimplePayload>
    const id = typeof row.id === "string" && SIMPLE_ID.test(row.id) ? row.id : null
    const colorName = typeof row.colorName === "string" ? row.colorName.trim().slice(0, 40) : null
    const volume = typeof row.volume === "string" ? row.volume.trim().slice(0, 40) : null
    const colorHex = typeof row.colorHex === "string" && HEX.test(row.colorHex) ? row.colorHex : null
    const photoIds = photos(row.photoIds)
    const count = qty(row.qty)
    if (!id || colorName === null || volume === null || !colorHex || !photoIds || count === null) return null
    if (!colorName && !volume) return null
    if (rows.some((entry) => entry.id === id)) return null
    rows.push({
      id,
      colorName,
      colorHex,
      volume,
      photoIds,
      mainPhotoId: mainPhoto(row.mainPhotoId, photoIds),
      qty: count,
    })
  }
  return rows
}

function readDescriptions(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const descriptions: Record<string, string> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (!LANG.test(key) || typeof entry !== "string") return null
    const clean = entry.trim()
    if (!clean) continue
    if (clean.length > 4000) return null
    descriptions[key] = clean
  }
  return descriptions
}

export function photoIdsOf(payload: ProductPayload) {
  const ids = [
    ...payload.colors.flatMap((color) => color.photoIds),
    ...(payload.tech?.photoIds ?? []),
    ...payload.simples.flatMap((item) => item.photoIds),
  ]
  return ids
}

export function parsePayload(value: unknown): ParseResult {
  if (!value || typeof value !== "object") return { ok: false, error: "მონაცემები არასწორია" }
  const row = value as Record<string, unknown>
  const categorySlug = slug(row.categorySlug)
  const categoryName = text(row.categoryName, 80)
  const subcategorySlug = slug(row.subcategorySlug)
  const subcategoryName = text(row.subcategoryName, 80)
  if (!categorySlug || !categoryName) return { ok: false, error: "აირჩიე კატეგორია" }
  if (!subcategorySlug || !subcategoryName) return { ok: false, error: "აირჩიე ქვეკატეგორია" }

  const name = text(row.name, 120)
  if (!name) return { ok: false, error: "შეიყვანე პროდუქტის დასახელება" }
  const brand = text(row.brand, 60)
  if (!brand) return { ok: false, error: "შეიყვანე ბრენდი" }
  if (typeof row.source !== "string") return { ok: false, error: "მონაცემები არასწორია" }
  const source = row.source.trim()
  if (source.length > 400) return { ok: false, error: "კომენტარი ძალიან გრძელია" }

  const priceUsd = parseAmount(row.priceUsd)
  if (priceUsd === null || priceUsd <= 0 || priceUsd > 1_000_000) return { ok: false, error: "შეიყვანე ფასი აშშ დოლარში" }
  const compareEmpty = row.compareAtUsd === "" || row.compareAtUsd === null || row.compareAtUsd === undefined
  const compareAtUsd = compareEmpty ? null : parseAmount(row.compareAtUsd)
  if (!compareEmpty && compareAtUsd === null) return { ok: false, error: "ძველი ფასი არასწორია" }
  if (compareAtUsd !== null && (compareAtUsd <= priceUsd || compareAtUsd > 1_000_000)) {
    return { ok: false, error: "ძველი ფასი უნდა იყოს ახალ ფასზე მეტი" }
  }

  const weightKg = parseAmount(row.weightKg)
  if (weightKg === null || weightKg <= 0 || weightKg > 200) return { ok: false, error: "შეიყვანე სავარაუდო წონა (კგ)" }
  if (row.delivery !== "48h" && row.delivery !== "7d") return { ok: false, error: "აირჩიე მიწოდების ვადა" }

  const descriptions = readDescriptions(row.descriptions)
  if (!descriptions) return { ok: false, error: "აღწერა ძალიან გრძელია" }

  const kind = resolveKind(categorySlug, subcategorySlug)
  let colors: ColorPayload[] = []
  let tech: TechPayload | null = null
  let simples: SimplePayload[] = []

  if (isSized(kind)) {
    const parsed = readColors(row.colors)
    if (!parsed) return { ok: false, error: "დაამატე ფერი, ამ ფერის ფოტო და მინიმუმ ერთი ზომა" }
    colors = parsed
  } else if (kind === "tech") {
    tech = readTech(row.tech)
    if (!tech) return { ok: false, error: "შეავსე მოდელი, მდგომარეობა, ფერი, ფოტო და რაოდენობა" }
  } else {
    const parsed = readSimples(row.simples)
    if (!parsed) return { ok: false, error: "მიუთითე ფერი ან მოცულობა, ფოტო და რაოდენობა" }
    simples = parsed
  }

  return {
    ok: true,
    payload: {
      categorySlug,
      categoryName,
      subcategorySlug,
      subcategoryName,
      name,
      brand,
      source,
      priceUsd,
      compareAtUsd,
      weightKg,
      delivery: row.delivery,
      descriptions,
      colors,
      tech,
      simples,
    },
  }
}
