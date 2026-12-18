"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronDown, Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/container"
import { Price } from "@/components/price"
import { useI18n, usePageTitle } from "@/components/i18n-provider"
import { localizeProduct, optionGroupName } from "@/lib/i18n"
import { catalogHref } from "@/lib/catalog"
import { useCart } from "@/lib/cart"
import type { Product, ProductVariant } from "@/lib/types"
import { cn } from "cn"

function firstOption(variant: ProductVariant) {
  return variant.options.find((item) => item.available !== false) ?? variant.options[0]
}

export function ProductDetail({ product }: { product: Product }) {
  const { addItem } = useCart()
  const { t, locale, categories } = useI18n()
  const initialColor = product.variants.find((item) => item.available !== false) ?? product.variants[0]
  const [colorId, setColorId] = useState(initialColor.id)
  const [optionId, setOptionId] = useState(firstOption(initialColor).id)
  const [imageIndex, setImageIndex] = useState(0)
  const [qty, setQty] = useState(1)
  const localized = useMemo(() => localizeProduct(product, locale), [product, locale])
  const category = categories.find((item) => item.slug === product.categorySlug)
  usePageTitle(`${localized.brand} ${localized.name}`)

  const variant = localized.variants.find((item) => item.id === colorId) ?? localized.variants[0]
  const option = variant.options.find((item) => item.id === optionId) ?? variant.options[0]
  const image = variant.images[imageIndex] ?? variant.images[0]
  const widePhoto = product.subcategorySlug === "sunglasses"
  const showColors = localized.variants.length > 1
  const optionSignatures = new Set(
    localized.variants.map((item) => item.options.map((option) => option.id).join("|")),
  )
  const showOptions =
    optionSignatures.size > 1 || localized.variants.some((item) => item.options.length > 1)
  const optionLabel = optionGroupName(product, t)

  function selectColor(nextId: string) {
    const next = localized.variants.find((item) => item.id === nextId) ?? localized.variants[0]
    setColorId(next.id)
    setOptionId(firstOption(next).id)
    setImageIndex(0)
  }

  const unavailable = variant.available === false || option.available === false

  function addToCart() {
    if (unavailable) return
    addItem(
      {
        lineId: `${product.id}:${variant.id}:${option.id}`,
        productSlug: product.slug,
        variantId: variant.id,
        optionId: option.id,
        name: localized.name,
        brand: product.brand,
        image: variant.images[0],
        color: showColors ? variant.color : "",
        optionLabel: showOptions ? option.label : "",
        price: localized.price,
      },
      qty,
    )
  }

  return (
    <Container className="py-8 lg:py-12">
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-neutral-500">
        <Link href="/" className="hover:text-neutral-950">
          {t.nav.home}
        </Link>
        <span>/</span>
        {category && (
          <>
            <Link href={catalogHref({ category: category.slug })} className="hover:text-neutral-950">
              {category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-neutral-900">{localized.name}</span>
      </nav>
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="max-lg:min-w-0">
          <div
            className={cn(
              "relative overflow-hidden rounded-3xl bg-[#f3f4f6]",
              widePhoto ? "aspect-[2/1]" : "aspect-square",
            )}
          >
            {image && (
              <Image
                src={image}
                alt={`${localized.brand} ${localized.name}${showColors ? ` — ${variant.color}` : ""}`}
                fill
                priority
                unoptimized={image.startsWith("https://")}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className={widePhoto ? "object-contain" : "object-cover"}
              />
            )}
          </div>
          {variant.images.length > 1 && (
            <div className="mt-3 flex gap-2 max-lg:min-w-0 max-lg:overflow-x-auto">
              {variant.images.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setImageIndex(index)}
                  className={cn(
                    "relative size-16 max-lg:shrink-0 overflow-hidden rounded-xl bg-[#f3f4f6] ring-offset-2",
                    index === imageIndex && "ring-2 ring-neutral-950",
                  )}
                  aria-label={t.product.image(index + 1)}
                >
                  <Image src={src} alt="" fill unoptimized={src.startsWith("https://")} sizes="64px" className={widePhoto ? "object-contain" : "object-cover"} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <Link
            href={catalogHref({ category: product.categorySlug, brand: product.brandSlug })}
            className="text-sm text-neutral-500 hover:text-neutral-950"
          >
            {localized.brand}
          </Link>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-neutral-950">{localized.name}</h1>
          <Price price={localized.price} compareAt={localized.compareAt} className="mt-4 text-xl" />
          {localized.description.trim() ? (
            <details className="group mt-6 max-w-lg border-t border-neutral-200">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-sm font-medium text-neutral-950 [&::-webkit-details-marker]:hidden">
                {t.product.details}
                <ChevronDown className="size-4 shrink-0 text-neutral-500 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="whitespace-pre-line pb-4 text-sm leading-6 text-neutral-600">{localized.description}</p>
            </details>
          ) : null}

          {showColors && (
            <div className="mt-7">
              <p className="text-sm font-medium">
                {t.product.color}{" "}
                <span className={cn("font-normal text-neutral-500", variant.available === false && "line-through")}>
                  {variant.color}
                </span>
              </p>
              <div className="mt-3 flex gap-2">
                {localized.variants.map((item) => {
                  const soldOut = item.available === false
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={soldOut ? `${item.color}, out of stock` : item.color}
                      aria-pressed={item.id === variant.id}
                      aria-disabled={soldOut}
                      onClick={() => selectColor(item.id)}
                      className={cn(
                        "relative size-8 rounded-full border border-black/10 ring-offset-2",
                        item.id === variant.id && "ring-2 ring-neutral-950",
                        soldOut && "cursor-not-allowed opacity-60",
                      )}
                      style={{ backgroundColor: item.colorHex }}
                    >
                      {soldOut && (
                        <span className="pointer-events-none absolute left-1/2 top-1/2 h-px w-[140%] -translate-x-1/2 -translate-y-1/2 rotate-45 bg-neutral-950" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {showOptions && (
            <div className="mt-7">
              <p className="text-sm font-medium">{optionLabel}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {variant.options.map((item) => {
                  const soldOut = item.available === false
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={soldOut}
                      onClick={() => setOptionId(item.id)}
                      aria-pressed={item.id === option.id}
                      aria-disabled={soldOut}
                      className={cn(
                        "min-w-12 rounded-lg border px-3 py-2 text-sm",
                        soldOut
                          ? "cursor-not-allowed border-neutral-200 text-neutral-400 line-through decoration-neutral-400"
                          : item.id === option.id
                            ? "border-neutral-950 bg-neutral-950 text-white"
                            : "border-neutral-200 hover:border-neutral-950",
                      )}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="mt-7">
            <p className="text-sm font-medium">{t.product.qty}</p>
            <div className="mt-3 inline-flex items-center rounded-lg border border-neutral-200">
              <button
                type="button"
                className="grid size-10 place-items-center"
                aria-label={t.product.decrease}
                onClick={() => setQty((current) => Math.max(1, current - 1))}
              >
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center text-sm">{qty}</span>
              <button
                type="button"
                className="grid size-10 place-items-center"
                aria-label={t.product.increase}
                onClick={() => setQty((current) => current + 1)}
              >
                <Plus className="size-4" />
              </button>
            </div>
          </div>

          <Button className="mt-8 h-12 w-full text-sm sm:max-w-sm" onClick={addToCart} disabled={unavailable}>
            {t.product.add}
          </Button>
          <ul className="mt-6 space-y-1 text-sm text-neutral-500">
            <li>{t.trust.original}</li>
            <li>{t.trust.shipping}</li>
            <li>{t.trust.delivery}</li>
          </ul>
        </div>
      </div>
    </Container>
  )
}
