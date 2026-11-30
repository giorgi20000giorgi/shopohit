import type { ReactNode } from "react"
import Link from "next/link"
import { Container } from "@/components/container"
import { ProductCard } from "@/components/product-card"
import { categories } from "@/lib/data"
import { catalogHref, catalogTitle, filterProducts, getCategory } from "@/lib/catalog"
import type { CatalogFilters } from "@/lib/types"
import { cn } from "cn"

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export async function CatalogResults({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const filters: CatalogFilters = {
    category: one(raw.category),
    sub: one(raw.sub),
    brand: one(raw.brand),
    q: one(raw.q),
    sale: one(raw.sale),
  }
  const products = filterProducts(filters)
  const category = getCategory(filters.category)
  const title = catalogTitle(filters)
  const hasFilters = Boolean(filters.category || filters.sub || filters.brand || filters.q || filters.sale)

  return (
    <Container className="py-8 lg:py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">{title}</h1>
      <p className="mt-2 text-sm text-neutral-500">{products.length} პროდუქტი</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside className="space-y-6">
          <div>
            <p className="text-sm font-semibold">კატეგორია</p>
            <ul className="mt-2 space-y-1">
              <FilterLink href="/catalog" active={!filters.category && filters.sale !== "1"}>
                ყველა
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
              <p className="text-sm font-semibold">ქვეკატეგორია</p>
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
              <p className="text-sm font-semibold">ბრენდი</p>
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
              გასუფთავება
            </Link>
          )}
        </aside>
        {products.length === 0 ? (
          <div className="rounded-2xl bg-[#f4f4f5] px-6 py-16 text-center">
            <p className="text-sm text-neutral-600">ამ ფილტრით პროდუქტი ვერ მოიძებნა.</p>
            <Link href="/catalog" className="mt-3 inline-block text-sm font-medium">
              კატალოგის ნახვა
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </Container>
  )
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
