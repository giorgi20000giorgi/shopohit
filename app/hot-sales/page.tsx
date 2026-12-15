import type { Metadata } from "next"
import Link from "next/link"
import { Container } from "@/components/container"
import { HotSalesGrid } from "@/components/hot-sales/grid"
import { readPublicHotSales } from "@/lib/hot-sales/store"

export const metadata: Metadata = {
  title: "Live Hot Sales",
}

export default async function HotSalesPage() {
  const state = await readPublicHotSales()
  return (
    <Container className="py-10">
      <Link href="/" className="text-sm font-medium text-neutral-500">
        მთავარი
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-red-600">LIVE HOT SALES — დელავერის მაღაზიებიდან</h1>
      {state.items.length === 0 ? <p className="mt-6 text-sm text-neutral-500">ჯერ ნივთი არ არის.</p> : null}
      {state.items.length > 0 ? (
        <HotSalesGrid
          initialNow={Date.now()}
          items={state.items.map((item) => ({
            id: item.id,
            name: item.title,
            size: item.description,
            price: item.price,
            photo: item.image_url,
            sold: item.sold,
            expiresAt: item.expires_at,
          }))}
        />
      ) : null}
    </Container>
  )
}
