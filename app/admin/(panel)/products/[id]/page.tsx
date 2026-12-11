import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { ProductEditor } from "@/components/admin/product/editor"
import { buildAdminCatalog, collectBrands } from "@/lib/products/menu"
import { requireAdmin } from "@/lib/admin/guard"
import { readStoredProducts } from "@/lib/products/store"

export const metadata: Metadata = {
  title: "პროდუქტის რედაქტირება",
}

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("products")
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack href="/admin/products" />
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">პროდუქტის რედაქტირება</h1>
      <Suspense fallback={<div className="mt-6 h-80 animate-pulse rounded-3xl bg-neutral-100" />}>
        <EditorLoader params={params} />
      </Suspense>
    </div>
  )
}

async function EditorLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const stored = await readStoredProducts()
  const product = stored.find((item) => item.id === id)
  if (!product) return <p className="mt-6 text-sm text-neutral-500">პროდუქტი ვერ მოიძებნა.</p>
  return <ProductEditor catalog={buildAdminCatalog(stored)} brands={collectBrands(stored)} product={product} />
}
