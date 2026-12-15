import type { StoredProduct } from "@/lib/products/types"

function firstPhoto(images: string[] | undefined, mainImage: number) {
  if (!images || images.length === 0) return ""
  return images[mainImage] ?? images[0] ?? ""
}

export function productPhoto(product: StoredProduct, color: string) {
  const named = product.colors.find((item) => item.name === color)
  const fromColor =
    firstPhoto(named?.images, named?.mainImage ?? 0) ||
    firstPhoto(product.colors[0]?.images, product.colors[0]?.mainImage ?? 0)
  if (fromColor) return fromColor
  if (product.tech) {
    const photo = firstPhoto(product.tech.images, product.tech.mainImage)
    if (photo) return photo
  }
  const option = product.options.find((item) => item.colorName === color) ?? product.options[0]
  return option ? firstPhoto(option.images, option.mainImage) : ""
}
