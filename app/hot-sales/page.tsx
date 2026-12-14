import type { Metadata } from "next"
import Link from "next/link"
import { Container } from "@/components/container"
import { HotSaleCard } from "@/components/hot-sales/sale-card"
import { hotSaleActive, readHotSales } from "@/lib/hot-sales/store"

export const metadata: Metadata = {
  title: "Live Hot Sales",
}

export default async function HotSalesPage() {
  const state = await readHotSales()
  const active = hotSaleActive(state.endsAt)
  return (
    <Container className="py-10">
      <Link href="/" className="text-sm font-medium text-neutral-500">
        მთავარი
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">LIVE HOT SALES — დელავერის მაღაზიებიდან</h1>
      {!active ? <p className="mt-6 text-sm text-neutral-500">ლაივ აქცია ამ წუთში არ მიდის.</p> : null}
      {active ? (
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {state.items.map((item) => (
            <HotSaleCard
              key={item.id}
              className="w-full"
              item={{ id: item.id, name: item.name, size: item.size, price: item.finalPrice, photo: item.photo, sold: item.sold }}
            />
          ))}
        </div>
      ) : null}
    </Container>
  )
}
