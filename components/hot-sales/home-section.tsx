import { HotSalesMarquee } from "@/components/hot-sales/marquee"
import { hotSaleActive, readHotSales } from "@/lib/hot-sales/store"

export async function HomeHotSales() {
  const state = await readHotSales()
  if (!hotSaleActive(state.endsAt) || !state.endsAt) return null
  return (
    <HotSalesMarquee
      endsAt={state.endsAt}
      items={state.items.map((item) => ({
        id: item.id,
        name: item.name,
        size: item.size,
        price: item.finalPrice,
        photo: item.photo,
        sold: item.sold,
      }))}
    />
  )
}
