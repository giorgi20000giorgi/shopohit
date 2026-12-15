import { HotSalesMarquee } from "@/components/hot-sales/marquee"
import { readPublicHotSales } from "@/lib/hot-sales/store"

export async function HomeHotSales() {
  const state = await readPublicHotSales()
  if (state.items.length === 0) return null
  return (
    <HotSalesMarquee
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
  )
}
