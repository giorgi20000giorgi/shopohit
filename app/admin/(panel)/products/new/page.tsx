import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { ProductEditor } from "@/components/admin/product/editor"
import { buildAdminCatalog, collectBrands } from "@/lib/products/menu"
import { requireAdmin } from "@/lib/admin/guard"
import { readStoredProducts } from "@/lib/products/store"

export const metadata: Metadata = {
  title: "პროდუქტის დამატება",
}

export default async function NewProductPage() {
  await requireAdmin("product-new")
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack />
      </div>
      <div className="mt-6">
        <h1 className="text-2xl font-semibold tracking-tight">პროდუქტის დამატება</h1>
        <p className="mt-1 max-w-2xl text-sm text-neutral-500">
          კატეგორია, ფასი დოლარში და მარაგი. ფასი ზედა პანელში არჩეული ქვეყნის კურსით ითვლება.
        </p>
      </div>
      <Suspense fallback={<div className="mt-6 h-80 animate-pulse rounded-3xl bg-neutral-100" />}>
        <ProductForm />
      </Suspense>
    </div>
  )
}

async function ProductForm() {
  const stored = await readStoredProducts()
  return <ProductEditor catalog={buildAdminCatalog(stored)} brands={collectBrands(stored)} />
}
