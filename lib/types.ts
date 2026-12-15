export type NamedSlug = {
  slug: string
  name: string
}

export type Category = {
  slug: string
  name: string
  brandMenuLabel?: string
  showInBrandMenu: boolean
  image: string
  subcategories: NamedSlug[]
  brands: NamedSlug[]
}

export type ProductOption = {
  id: string
  label: string
  available?: boolean
}

export type ProductVariant = {
  id: string
  color: string
  colorHex: string
  images: string[]
  options: ProductOption[]
  available?: boolean
}

export type Product = {
  id: string
  slug: string
  name: string
  brand: string
  brandSlug: string
  categorySlug: string
  subcategorySlug: string
  price: number
  compareAt?: number
  isNew: boolean
  addedAt: number
  description: string
  descriptions?: Record<string, string>
  variants: ProductVariant[]
}

export type BlogPost = {
  slug: string
  title: string
  excerpt: string
  date: string
  image: string
  paragraphs: string[]
}

export type CartItem = {
  lineId: string
  productSlug: string
  variantId: string
  optionId: string
  name: string
  brand: string
  image: string
  color: string
  optionLabel: string
  price: number
  qty: number
  hotSaleItemId?: string
}

export type CatalogFilters = {
  category?: string
  sub?: string
  brand?: string
  q?: string
  sale?: string
}
