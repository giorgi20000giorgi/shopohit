import type { Metadata } from "next"
import { Suspense } from "react"
import { CatalogResults, CatalogSkeleton } from "@/components/catalog-results"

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
      <CatalogResults searchParams={searchParams} />
    </Suspense>
  )
}
