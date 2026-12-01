"use client"

import { useMemo, type ReactNode } from "react"
import Link from "next/link"
import { Container } from "@/components/container"
import { ProductCard } from "@/components/product-card"
import { useI18n, usePageTitle } from "@/components/i18n-provider"
import { catalogHref } from "@/lib/catalog"
import type { CatalogFilters, Product } from "@/lib/types"
import { cn } from "cn"

export function CatalogResults({ filters }: { filters: CatalogFilters }) {
  const { t, categories, products } = useI18n()
  const category = categories.find((item) => item.slug === filters.category)
  const title = catalogHeading(filters, category?.name, category, t)
  usePageTitle(title)
  const list = useMemo(() => filterList(products, categories, filters), [products, categories, filters])
  const hasFilters = Boolean(filters.category || filters.sub || filters.brand || filters.q || filters.sale)

  return (
    <Container className="py-8 lg:py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">{title}</h1>
      <p className="mt-2 text-sm text-neutral-500">{t.catalog.count(list.length)}</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside className="space-y-6">
          <div>
            <p className="text-sm font-semibold">{t.catalog.category}</p>
            <ul className="mt-2 space-y-1">
              <FilterLink href="/catalog" active={!filters.category && filters.sale !== "1"}>
                {t.catalog.all}
              </FilterLink>
              {categories.map((item) => (
                <FilterLink
                  key={item.slug}
                  href={catalogHref({ category: item.slug })}
                  active={filters.category === item.slug && !filters.sub}
                >
                  {item.name}
                </FilterLink>
              ))}
            </ul>
          </div>
          {category && category.subcategories.length > 0 && (
            <div>
              <p className="text-sm font-semibold">{t.catalog.subcategory}</p>
              <ul className="mt-2 space-y-1">
                {category.subcategories.map((sub) => (
                  <FilterLink
                    key={sub.slug}
                    href={catalogHref({ category: category.slug, sub: sub.slug })}
                    active={filters.sub === sub.slug}
                  >
                    {sub.name}
                  </FilterLink>
                ))}
              </ul>
            </div>
          )}
          {category && category.brands.length > 0 && (
            <div>
              <p className="text-sm font-semibold">{t.catalog.brand}</p>
              <ul className="mt-2 space-y-1">
                {category.brands.map((brand) => (
                  <FilterLink
                    key={brand.slug}
                    href={catalogHref({ category: category.slug, brand: brand.slug })}
                    active={filters.brand === brand.slug}
                  >
                    {brand.name}
                  </FilterLink>
                ))}
              </ul>
            </div>
          )}
          {hasFilters && (
            <Link href="/catalog" className="inline-block text-sm text-neutral-500 underline-offset-4 hover:underline">
              {t.catalog.clear}
            </Link>
          )}
        </aside>
        {list.length === 0 ? (
          <div className="rounded-2xl bg-[#f4f4f5] px-6 py-16 text-center">
            <p className="text-sm text-neutral-600">{t.catalog.empty}</p>
            <Link href="/catalog" className="mt-3 inline-block text-sm font-medium">
              {t.catalog.viewCatalog}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3">
            {list.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </Container>
  )
}

function catalogHeading(
  filters: CatalogFilters,
  categoryName: string | undefined,
  category: { subcategories: { slug: string; name: string }[]; brands: { slug: string; name: string }[] } | undefined,
  t: ReturnType<typeof useI18n>["t"],
) {
  if (filters.q?.trim()) return t.catalog.searchTitle(filters.q.trim())
  const parts: string[] = []
  if (categoryName) parts.push(categoryName)
  if (category && filters.sub) {
    const sub = category.subcategories.find((item) => item.slug === filters.sub)
    if (sub) parts.push(sub.name)
  }
  if (category && filters.brand) {
    const brand = category.brands.find((item) => item.slug === filters.brand)
    if (brand) parts.push(brand.name)
  }
  if (filters.sale === "1") parts.push(t.nav.sales)
  return parts.length > 0 ? parts.join(" · ") : t.catalog.title
}

function filterList(
  source: Product[],
  categories: { slug: string; name: string }[],
  filters: CatalogFilters,
) {
  const query = filters.q?.trim().toLowerCase()
  return source.filter((product) => {
    if (filters.category && product.categorySlug !== filters.category) return false
    if (filters.sub && product.subcategorySlug !== filters.sub) return false
    if (filters.brand && product.brandSlug !== filters.brand) return false
    if (filters.sale === "1" && !product.compareAt) return false
    if (query) {
      const category = categories.find((item) => item.slug === product.categorySlug)
      const haystack = [product.name, product.brand, product.description, category?.name ?? ""]
        .join(" ")
        .toLowerCase()
      if (!haystack.includes(query)) return false
    }
    return true
  })
}

function FilterLink({
  href,
  active,
  children,
}: {
  href: string
  active: boolean
  children: ReactNode
}) {
  return (
    <li>
      <Link
        href={href}
        className={cn(
          "block rounded-lg px-2 py-1.5 text-sm text-neutral-600 hover:bg-[#f4f4f5] hover:text-neutral-950",
          active && "bg-[#f4f4f5] font-medium text-neutral-950",
        )}
      >
        {children}
      </Link>
    </li>
  )
}

export function CatalogSkeleton() {
  return (
    <Container className="py-12">
      <div className="h-8 w-48 rounded-lg bg-[#f4f4f5]" />
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="aspect-square rounded-2xl bg-[#f4f4f5]" />
        ))}
      </div>
    </Container>
  )
}
