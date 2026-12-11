import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminBack } from "@/components/admin/admin-back"
import { LogisticsMap } from "@/components/admin/logistics-map"
import { PackingStationCard } from "@/components/admin/packing-station-card"
import { requireAdmin } from "@/lib/admin/guard"
import { fillMissingCoordinates } from "@/lib/logistics/fill-coordinates"
import { formatPostalAddress } from "@/lib/logistics/place"
import { readPackingStation } from "@/lib/logistics/packing-station"
import { toMapOrder } from "@/lib/orders/present"
import { listOrders } from "@/lib/orders/store"

export const metadata: Metadata = {
  title: "რუკა",
}

export default function AdminMapPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
      <div className="self-start">
        <AdminBack />
      </div>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">რუკა</h1>
      <Suspense fallback={<div className="mt-6 h-24 animate-pulse rounded-3xl bg-neutral-100" />}>
        <MapWorkspace />
      </Suspense>
    </div>
  )
}

async function MapWorkspace() {
  await requireAdmin("map")
  try {
    await fillMissingCoordinates()
  } catch {
    // A refused geocode must not take the map page down.
  }
  const [station, orders] = await Promise.all([readPackingStation(), listOrders()])
  const active = orders.flatMap((order) => {
    const view = toMapOrder(order)
    return view ? [view] : []
  })
  if (station.latitude === null || station.longitude === null) {
    return <p className="mt-6 text-sm text-neutral-500">Packing Station-ის კოორდინატი არ არის.</p>
  }
  return (
    <>
      <div className="mt-6">
        <PackingStationCard station={station} />
      </div>
      <LogisticsMap
        station={{
          name: station.name,
          address: formatPostalAddress(station.address),
          latitude: station.latitude,
          longitude: station.longitude,
        }}
        orders={active}
      />
    </>
  )
}
