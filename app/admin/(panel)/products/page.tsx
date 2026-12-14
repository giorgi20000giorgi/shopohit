import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { AdminBack } from "@/components/admin/admin-back"
import { CategoryGrid } from "@/components/admin/product/category-grid"
import { ProductList } from "@/components/admin/product/product-list"
import { buttonVariants } from "@/components/ui/button"
import { hasAdminCard, requireAdmin } from "@/lib/admin/guard"
import { buildAdminCatalog } from "@/lib/products/menu"
import { readStoredProducts } from "@/lib/products/store"

export const metadata: Metadata = {
  title: "პროდუქტები",
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>
}) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-3xl bg-neutral-100" />}>
        <ProductsLoader searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function ProductsLoader({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>
}) {
  const actor = await requireAdmin("products")
  const canAdd = hasAdminCard(actor, "product-new")
  const params = await searchParams
  const categorySlug = typeof params.category === "string" ? params.category : ""
  const products = await readStoredProducts()
  const catalog = buildAdminCatalog(products)
  const selected = categorySlug ? catalog.find((category) => category.slug === categorySlug) : undefined
  const visible = selected
    ? products.filter((product) => product.categorySlug === selected.slug).reverse()
    : []

  return (
    <>
      <div className="self-start">
        <AdminBack href={selected || categorySlug ? "/admin/products" : "/admin"} />
      </div>
      <div className="mt-6 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{selected ? selected.name : "პროდუქტები"}</h1>
          {selected ? <p className="mt-1 text-sm text-neutral-500">{visible.length} პროდუქტი</p> : null}
        </div>
        {canAdd ? (
          <Link href="/admin/products/new" className={buttonVariants({ className: "h-10 px-3" })}>
            დამატება
          </Link>
        ) : null}
      </div>
      {categorySlug && !selected ? (
        <p className="mt-8 text-sm text-neutral-500">ასეთი კატეგორია ვერ მოიძებნა.</p>
      ) : selected ? (
        <ProductList products={visible} />
      ) : (
        <CategoryGrid catalog={catalog} products={products} />
      )}
    </>
  )
}
