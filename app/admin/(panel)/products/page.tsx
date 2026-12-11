import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { AdminBack } from "@/components/admin/admin-back"
import { ProductList } from "@/components/admin/product/product-list"
import { buttonVariants } from "@/components/ui/button"
import { hasAdminCard, requireAdmin } from "@/lib/admin/guard"
import { readStoredProducts } from "@/lib/products/store"

export const metadata: Metadata = {
  title: "პროდუქტები",
}

export default async function ProductsPage() {
  const actor = await requireAdmin("products")
  const canAdd = hasAdminCard(actor, "product-new")
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack />
      </div>
      <div className="mt-6 flex items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">პროდუქტები</h1>
        {canAdd ? (
          <Link href="/admin/products/new" className={buttonVariants({ className: "h-10 px-3" })}>
            დამატება
          </Link>
        ) : null}
      </div>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-3xl bg-neutral-100" />}>
        <ProductListLoader />
      </Suspense>
    </div>
  )
}

async function ProductListLoader() {
  const products = await readStoredProducts()
  return <ProductList products={[...products].reverse()} />
}
