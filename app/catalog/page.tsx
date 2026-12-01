import type { Metadata } from "next"
import { Suspense } from "react"
import { CatalogResults, CatalogSkeleton } from "@/components/catalog-results"
import type { CatalogFilters } from "@/lib/types"

export const metadata: Metadata = {
  title: "კატალოგი",
}

export default function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogLoader searchParams={searchParams} />
    </Suspense>
  )
}

async function CatalogLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)
  const filters: CatalogFilters = {
    category: one(raw.category),
    sub: one(raw.sub),
    brand: one(raw.brand),
    q: one(raw.q),
    sale: one(raw.sale),
  }
  return <CatalogResults filters={filters} />
}
