"use client"

import { useState } from "react"
import { ImageIcon, Truck } from "lucide-react"
import { deliveryText } from "@/lib/products/copy"
import { isSized, type VariantKind } from "@/lib/products/catalog"
import { discountPercent, formatLocal, parseAmount, rateForCountry, usdToLocal } from "@/lib/products/money"
import type { Country } from "@/lib/countries/types"
import type { ColorState, SimpleState, TechState } from "@/components/admin/product/state"
import { cn } from "cn"

export function PreviewCard({
  country,
  kind,
  name,
  brand,
  price,
  compare,
  delivery,
  colors,
  tech,
  simples,
  urls,
}: {
  country: Country | null
  kind: VariantKind | null
  name: string
  brand: string
  price: string
  compare: string
  delivery: "" | "48h" | "7d"
  colors: ColorState[]
  tech: TechState
  simples: SimpleState[]
  urls: Record<string, string>
}) {
  const variants = previewVariants(kind, colors, tech, simples, urls)
  const [activeId, setActiveId] = useState<string | null>(null)
  const active = variants.find((item) => item.id === activeId) ?? variants[0]
  const usd = parseAmount(price)
  const compareUsd = parseAmount(compare)
  const rate = rateForCountry(country)
  const symbol = country?.currencySymbol ?? "$"
  const local = usd !== null && usd > 0 ? usdToLocal(usd, rate) : null
  const old = compareUsd !== null && compareUsd > 0 ? usdToLocal(compareUsd, rate) : null
  const discount = local !== null && old !== null ? discountPercent(local, old) : 0
  const shipping = deliveryText(country?.languageCode ?? "en", delivery)

  return (
    <section className="rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold">გადახედვა</h2>
      <p className="mt-0.5 text-xs text-neutral-500">{country ? country.name : "USD"}</p>
      <article className="mt-4">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-neutral-100">
          {active?.image ? (
            <img
              src={active.image}
              alt=""
              className={kind === "sunglasses" ? "size-full object-contain" : "size-full object-cover"}
            />
          ) : (
            <div className="flex size-full items-center justify-center text-neutral-300">
              <ImageIcon className="size-8" />
            </div>
          )}
          {discount > 0 ? (
            <span className="absolute top-3 left-3 rounded-md bg-red-600 px-2 py-0.5 text-xs font-medium text-white">
              −{discount}%
            </span>
          ) : null}
        </div>
        <p className="mt-3 text-xs text-neutral-500">{brand.trim() || "ბრენდი"}</p>
        <h3 className="mt-0.5 text-sm font-medium">{name.trim() || "პროდუქტის სახელი"}</h3>
        <p className="mt-1.5 flex items-baseline gap-2 text-sm">
          <span className="font-semibold">{local === null ? "—" : formatLocal(local, symbol)}</span>
          {old !== null && local !== null && old > local ? (
            <span className="text-neutral-400 line-through">{formatLocal(old, symbol)}</span>
          ) : null}
        </p>
        {variants.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {variants.map((item) => (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                aria-pressed={item.id === active?.id}
                onClick={() => setActiveId(item.id)}
                className={cn(
                  "size-5 rounded-full border",
                  item.id === active?.id ? "border-neutral-950 ring-2 ring-neutral-950 ring-offset-2" : "border-black/10",
                )}
                style={{ backgroundColor: item.hex }}
              />
            ))}
          </div>
        ) : null}
        {shipping ? (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-neutral-600">
            <Truck className="size-3.5" />
            {shipping}
          </p>
        ) : null}
      </article>
    </section>
  )
}

function previewVariants(
  kind: VariantKind | null,
  colors: ColorState[],
  tech: TechState,
  simples: SimpleState[],
  urls: Record<string, string>,
) {
  if (kind && isSized(kind)) {
    return colors.map((color) => ({
      id: color.id,
      label: color.name || "ფერი",
      hex: color.hex,
      image: urls[color.mainPhotoId] || urls[color.photoIds[0] ?? ""],
    }))
  }
  if (kind === "tech") {
    return [
      {
        id: "tech",
        label: tech.colorName || "ფერი",
        hex: tech.colorHex,
        image: urls[tech.mainPhotoId] || urls[tech.photoIds[0] ?? ""],
      },
    ]
  }
  if (kind === "simple") {
    return simples.map((item) => ({
      id: item.id,
      label: item.colorName || item.volume || "ვარიანტი",
      hex: item.colorHex,
      image: urls[item.mainPhotoId] || urls[item.photoIds[0] ?? ""],
    }))
  }
  return []
}
