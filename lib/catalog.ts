import { categories, products } from "@/lib/data"
import type { CatalogFilters, Product } from "@/lib/types"

export function formatPrice(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value)
}

export function discountPercent(price: number, compareAt?: number) {
  if (!compareAt || compareAt <= price) return 0
  return Math.round((1 - price / compareAt) * 100)
}

export function getCategory(slug?: string) {
  if (!slug) return undefined
  return categories.find((category) => category.slug === slug)
}

export function getProduct(slug: string) {
  return products.find((product) => product.slug === slug)
}

export function brandCategories() {
  return categories.filter((category) => category.showInBrandMenu)
}

export function categoryBrandName(categorySlug: string, brandSlug: string) {
  const category = getCategory(categorySlug)
  return category?.brands.find((brand) => brand.slug === brandSlug)?.name
}

export function catalogHref(filters: CatalogFilters = {}) {
  const params = new URLSearchParams()
  if (filters.category) params.set("category", filters.category)
  if (filters.sub) params.set("sub", filters.sub)
  if (filters.brand) params.set("brand", filters.brand)
  if (filters.q) params.set("q", filters.q)
  if (filters.sale) params.set("sale", filters.sale)
  const query = params.toString()
  return query ? `/catalog?${query}` : "/catalog"
}

export function filterProducts(filters: CatalogFilters) {
  const query = filters.q?.trim().toLowerCase()
  return products.filter((product) => {
    if (filters.category && product.categorySlug !== filters.category) return false
    if (filters.sub && product.subcategorySlug !== filters.sub) return false
    if (filters.brand && product.brandSlug !== filters.brand) return false
    if (filters.sale === "1" && !product.compareAt) return false
    if (query) {
      const category = getCategory(product.categorySlug)
      const haystack = [
        product.name,
        product.brand,
        product.description,
        category?.name,
      ]
        .join(" ")
        .toLowerCase()
      if (!haystack.includes(query)) return false
    }
    return true
  })
}

export function newestProducts(limit = 8) {
  return products
    .filter((product) => product.isNew)
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, limit)
}

export function saleProducts() {
  return products
    .filter((product) => product.compareAt && product.compareAt > product.price)
    .sort((a, b) => b.addedAt - a.addedAt)
}

export function relatedProducts(product: Product, limit = 4) {
  const sameCategory = products.filter(
    (item) => item.categorySlug === product.categorySlug && item.id !== product.id,
  )
  if (sameCategory.length >= limit) return sameCategory.slice(0, limit)
  const rest = products.filter(
    (item) => item.id !== product.id && item.categorySlug !== product.categorySlug,
  )
  return [...sameCategory, ...rest].slice(0, limit)
}

export function optionGroupLabel(product: Product) {
  if (
    product.categorySlug === "tech" &&
    (product.subcategorySlug === "phones" || product.subcategorySlug === "laptops")
  ) {
    return "მეხსიერება"
  }
  if (product.categorySlug === "beauty") return "მოცულობა"
  if (product.subcategorySlug === "consoles") return "ვერსია"
  return "ზომა"
}

export function catalogTitle(filters: CatalogFilters) {
  if (filters.q?.trim()) return `ძიება: „${filters.q.trim()}“`
  const category = getCategory(filters.category)
  const parts: string[] = []
  if (category) parts.push(category.name)
  if (category && filters.sub) {
    const sub = category.subcategories.find((item) => item.slug === filters.sub)
    if (sub) parts.push(sub.name)
  }
  if (filters.category && filters.brand) {
    const brand = categoryBrandName(filters.category, filters.brand)
    if (brand) parts.push(brand)
  }
  if (filters.sale === "1") parts.push("აქციები")
  return parts.length > 0 ? parts.join(" · ") : "კატალოგი"
}
