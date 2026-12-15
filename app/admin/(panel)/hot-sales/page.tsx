import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { HotSalesAdmin } from "@/components/hot-sales/admin-panel"
import { requireAdmin } from "@/lib/admin/guard"
import { readHotSales } from "@/lib/hot-sales/store"

export const metadata: Metadata = {
  title: "Hot Sales",
}

export default function HotSalesPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack />
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">Hot Sales (ლაივ აქციები)</h1>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-3xl bg-neutral-100" />}>
        <HotSalesLoader />
      </Suspense>
    </div>
  )
}

async function HotSalesLoader() {
  await requireAdmin("hot-sales")
  const state = await readHotSales()
  return (
    <div className="mt-6">
      <HotSalesAdmin items={state.items} initialNow={Date.now()} />
    </div>
  )
}
