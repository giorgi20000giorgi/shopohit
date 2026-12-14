"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Container } from "@/components/container"
import { HotSaleCard, type HotSaleCardData } from "@/components/hot-sales/sale-card"

export function HotSalesMarquee({ endsAt, items }: { endsAt: string; items: HotSaleCardData[] }) {
  const [now, setNow] = useState(() => Date.now())
  const [paused, setPaused] = useState(false)
  const remaining = Math.max(0, Date.parse(endsAt) - now)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  if (remaining <= 0) return null
  const loop = items.length > 0 ? [...items, ...items] : []

  return (
    <section className="border-t border-neutral-200 py-14 sm:py-16">
      <Container>
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">LIVE HOT SALES — დელავერის მაღაზიებიდან</h2>
            <p className="mt-2 font-mono text-2xl tracking-tight">{clock(remaining)}</p>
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
          <div className="flex w-max gap-4 px-4" style={{ animation: "hot-marquee 40s linear infinite", animationPlayState: paused ? "paused" : "running" }}>
            {loop.map((item, index) => (
              <HotSaleCard key={`${item.id}-${index}`} item={item} className="w-56 shrink-0" />
            ))}
          </div>
        </div>
      ) : null}
      <style>{`@keyframes hot-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
    </section>
  )
}

function clock(ms: number) {
  const total = Math.floor(ms / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":")
}
