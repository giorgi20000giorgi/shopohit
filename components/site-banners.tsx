"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useI18n } from "@/components/i18n-provider"
import { BannerCopy, type BannerCopyFields } from "@/components/banner-copy"
import { cn } from "cn"

export type SiteBanner = BannerCopyFields & {
  id: string
  file: string
  kind: "image" | "video"
  href: string
}

export function SiteBanners({ banners }: { banners: SiteBanner[] }) {
  const { t } = useI18n()
  const [index, setIndex] = useState(0)
  const count = banners.length

  useEffect(() => {
    if (count < 2) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [count])

  const slide = banners[index] ?? banners[0]
  if (!slide) return null

  return (
    <section className="relative aspect-video overflow-hidden bg-neutral-950" style={{ containerType: "inline-size" }}>
      {banners.map((banner, itemIndex) => (
        <BannerFrame key={banner.id} banner={banner} active={itemIndex === index} />
      ))}
      <BannerCopy copy={slide} button={Boolean(slide.button && slide.href)} heading />
      {count > 1 ? (
        <>
          <div className="absolute right-4 bottom-5 z-20 flex items-center gap-2 sm:right-6">
            <button
              type="button"
              aria-label={t.hero.previous}
              className="grid size-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
              onClick={() => setIndex((current) => (current - 1 + count) % count)}
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label={t.hero.next}
              className="grid size-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
              onClick={() => setIndex((current) => (current + 1) % count)}
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
          <div className="absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
            {banners.map((banner, itemIndex) => (
              <button
                key={banner.id}
                type="button"
                aria-label={t.hero.slide(itemIndex + 1)}
                onClick={() => setIndex(itemIndex)}
                className={cn("h-1.5 rounded-full transition-all", itemIndex === index ? "w-6 bg-white" : "w-1.5 bg-white/50")}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  )
}

function BannerFrame({ banner, active }: { banner: SiteBanner; active: boolean }) {
  const className = cn(
    "absolute inset-0 block transition-opacity duration-700",
    active ? "opacity-100" : "pointer-events-none opacity-0",
  )
  const media = banner.kind === "video" ? (
    <video src={banner.file} className="absolute inset-0 size-full object-cover" muted playsInline loop autoPlay preload="metadata" />
  ) : (
    <img src={banner.file} alt={banner.title} className="absolute inset-0 size-full object-cover" />
  )
  if (!banner.href) return <div className={className}>{media}</div>
  if (banner.href.startsWith("/")) return <Link href={banner.href} className={className}>{media}</Link>
  return <a href={banner.href} className={className}>{media}</a>
}
