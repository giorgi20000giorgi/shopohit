"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Container } from "@/components/container"
import { HotSaleCard, type HotSaleCardData } from "@/components/hot-sales/sale-card"

export function HotSalesMarquee({ items, initialNow }: { items: HotSaleCardData[]; initialNow: number }) {
  const [now, setNow] = useState(initialNow)
  const [paused, setPaused] = useState(false)
  const allExpired = items.length > 0 && items.every((item) => !item.expiresAt || Date.parse(item.expiresAt) <= now)
  const loop = items.length > 0 ? [...items, ...items] : []

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  if (items.length === 0) return null

  return (
    <section className="border-t border-neutral-200 py-14 sm:py-16">
      <Container>
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-red-600">LIVE HOT SALES — დელავერის მაღაზიებიდან</h2>
            {allExpired ? (
              <p className="mt-2 inline-flex rounded-full bg-red-600 px-3 py-1 text-sm font-semibold text-white">
                ჰოტ სეილები დასრულებულია
              </p>
            ) : null}
          </div>
          <Link href="/hot-sales" className="shrink-0 text-sm font-medium text-neutral-700 hover:text-neutral-950">
            ყველას ნახვა
          </Link>
        </div>
      </Container>
      {loop.length > 0 ? (
        <div
          className="overflow-hidden"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          <div
            className="flex w-max gap-4 px-4"
            style={{ animation: "hot-marquee 40s linear infinite", animationPlayState: paused ? "paused" : "running" }}
          >
            {loop.map((item, index) => (
              <HotSaleCard key={`${item.id}-${index}`} item={item} now={now} className="w-56 shrink-0" />
            ))}
          </div>
        </div>
      ) : null}
      <style>{`@keyframes hot-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
    </section>
  )
}
