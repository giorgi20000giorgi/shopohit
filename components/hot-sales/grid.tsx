"use client"

import { useEffect, useState } from "react"
import { HotSaleCard, type HotSaleCardData } from "@/components/hot-sales/sale-card"

export function HotSalesGrid({ items, initialNow }: { items: HotSaleCardData[]; initialNow: number }) {
  const [now, setNow] = useState(initialNow)
  const allExpired = items.length > 0 && items.every((item) => !item.expiresAt || Date.parse(item.expiresAt) <= now)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <>
      {allExpired ? (
        <p className="mt-4 inline-flex rounded-full bg-red-600 px-3 py-1 text-sm font-semibold text-white">
          ჰოტ სეილები დასრულებულია
        </p>
      ) : null}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((item) => (
          <HotSaleCard key={item.id} className="w-full" item={item} now={now} />
        ))}
      </div>
    </>
  )
}
