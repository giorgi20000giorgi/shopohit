import { customerUnitPrice } from "@/lib/products/price-adjust"
import { activeShelf } from "@/lib/products/sale-window"
import { readPriceRules } from "@/lib/products/price-rules-store"
import { readStoredProducts } from "@/lib/products/store"
import type { StoredProduct } from "@/lib/products/types"
import type { Product, ProductOption, ProductVariant } from "@/lib/types"

function brandSlug(brand: string) {
  const slug = brand
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return slug || "brand"
}

function optionId(label: string, index: number) {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return slug || `opt-${index}`
}

function storedImage(src: string) {
  return src.startsWith("/") || src.startsWith("https://www.famousfootwear.com/blob/product-images/")
}

function orderedImages(images: string[], mainImage: number) {
  const files = images.filter(storedImage)
  if (files.length === 0) return []
  const main = files[mainImage] ?? files[0]
  return [main, ...files.filter((src) => src !== main)]
}

function sizeOptions(sizes: { label: string; qty: number }[], unavailable = false): ProductOption[] {
  if (sizes.length === 0) return [{ id: "one", label: "1", available: false }]
  return sizes.map((size, index) => ({
    id: optionId(size.label, index),
    label: size.label,
    available: !unavailable && size.qty > 0,
  }))
}

function variant(
  id: string,
  color: string,
  colorHex: string,
  images: string[],
  mainImage: number,
  options: ProductOption[],
): ProductVariant | null {
  const photos = orderedImages(images, mainImage)
  if (photos.length === 0 && !color.trim()) return null
  return {
    id,
    color: color.trim() || "ფერი",
    colorHex: colorHex || "#e5e5e5",
    images: photos,
    options,
    available: options.some((option) => option.available !== false),
  }
}

export function toPublicProduct(product: StoredProduct): Product | null {
  const variants = variantsOf(product).filter((item): item is ProductVariant => item !== null)
  if (variants.length === 0) return null
  const description =
    product.descriptions.ka || product.descriptions.en || Object.values(product.descriptions)[0] || ""
  return {
    id: product.id,
    slug: product.id,
    name: product.name,
    brand: product.brand,
    brandSlug: brandSlug(product.brand),
    categorySlug: product.categorySlug,
    subcategorySlug: product.subcategorySlug,
    price: product.priceUsd,
    compareAt: product.compareAtUsd ?? undefined,
    isNew: true,
    addedAt: Date.parse(product.createdAt) || 0,
    description,
    descriptions: product.descriptions,
    variants,
  }
}

function variantsOf(product: StoredProduct): Array<ProductVariant | null> {
  const unavailable = product.inStock === false
  if (product.colors.length > 0) {
    return product.colors.map((color, index) =>
      variant(
        `${product.id}-c${index}`,
        color.name,
        color.hex,
        color.images,
        color.mainImage,
        sizeOptions(color.sizes, unavailable),
      ),
    )
  }
  if (product.tech) {
    const tech = product.tech
    return [
      variant(`${product.id}-tech`, tech.colorName, tech.colorHex, tech.images, tech.mainImage, [
        { id: "one", label: "1", available: !unavailable && tech.qty > 0 },
      ]),
    ]
  }
  return product.options.map((item, index) =>
    variant(
      `${product.id}-s${index}`,
      item.colorName || item.volume,
      item.colorHex,
      item.images,
      item.mainImage,
      item.volume.trim()
        ? [{ id: "volume", label: item.volume.trim(), available: !unavailable && item.qty > 0 }]
        : [{ id: "one", label: "1", available: !unavailable && item.qty > 0 }],
    ),
  )
}

export async function readAddedProducts() {
  const { ensureFreshRatesFromDisk } = await import("@/lib/countries/rates")
  await ensureFreshRatesFromDisk()
  const [stored, rules] = await Promise.all([readStoredProducts(), readPriceRules()])
  return stored
    .slice()
    .reverse()
    .flatMap((item) => {
      const shelf = activeShelf(item)
      const shown = customerUnitPrice(shelf, rules)
      const priced =
        shown.price === shelf.priceUsd && shown.compareAt === shelf.compareAtUsd
          ? shelf
          : { ...shelf, priceUsd: shown.price, compareAtUsd: shown.compareAt }
      const product = toPublicProduct(priced)
      return product ? [product] : []
    })
}
