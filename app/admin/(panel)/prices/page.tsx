import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { PriceRulesManager } from "@/components/admin/price-rules-manager"
import { requireAdmin } from "@/lib/admin/guard"
import { categories } from "@/lib/data"
import { readPriceRules } from "@/lib/products/price-rules-store"

export const metadata: Metadata = {
  title: "ფასების მართვა",
}

export default function PricesPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack />
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">ფასების მართვა</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">
        ჩაწერილი რიცხვი არის მოგება. ქვეკატეგორია ცვლის კატეგორიის მოგებას. საიტის ფასი არის მაღაზიის ფასი + ეს
        მოგება + Stripe-ის 4.5% და $0.30, მთელ დოლარამდე ზემოთ.
      </p>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-3xl bg-neutral-100" />}>
        <PricesLoader />
      </Suspense>
    </div>
  )
}

async function PricesLoader() {
  await requireAdmin("prices")
  const rules = await readPriceRules()
  const catalog = categories.map((category) => ({
    slug: category.slug,
    name: category.name,
    subcategories: category.subcategories.map((sub) => ({ slug: sub.slug, name: sub.name })),
  }))
  return (
    <div className="mt-6">
      <PriceRulesManager categories={catalog} rules={rules} />
    </div>
  )
}
