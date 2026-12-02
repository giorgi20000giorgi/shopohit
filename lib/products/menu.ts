import { categories, products } from "@/lib/data"
import type { CatalogCategory, StoredProduct } from "@/lib/products/types"

export function buildAdminCatalog(stored: StoredProduct[]): CatalogCategory[] {
  const list: CatalogCategory[] = categories.map((category) => ({
    slug: category.slug,
    name: category.name,
    subcategories: category.subcategories.map((item) => ({ slug: item.slug, name: item.name })),
  }))

  for (const product of stored) {
    let category = list.find((item) => item.slug === product.categorySlug)
    if (!category) {
      category = {
        slug: product.categorySlug,
        name: product.categoryName,
        custom: true,
        subcategories: [],
      }
      list.push(category)
    }
    if (!category.subcategories.some((item) => item.slug === product.subcategorySlug)) {
      category.subcategories.push({ slug: product.subcategorySlug, name: product.subcategoryName })
    }
  }

  return list
}

export function collectBrands(stored: StoredProduct[]) {
  const byKey = new Map<string, string>()
  const add = (name: string) => {
    const clean = name.trim()
    const key = clean.toLowerCase()
    if (!key || byKey.has(key)) return
    byKey.set(key, clean)
  }
  for (const product of products) add(product.brand)
  for (const product of stored) add(product.brand)
  return [...byKey.values()].sort((a, b) => a.localeCompare(b))
}
