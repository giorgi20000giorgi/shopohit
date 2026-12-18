"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronDown, ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react"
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

const zoomCopy = {
  ka: { zoom: "სურათის გადიდება", zoomIn: "გადიდება", zoomOut: "შემცირება", prev: "წინა სურათი", next: "შემდეგი სურათი" },
  en: { zoom: "Zoom image", zoomIn: "Zoom in", zoomOut: "Zoom out", prev: "Previous image", next: "Next image" },
  uk: { zoom: "Збільшити зображення", zoomIn: "Збільшити", zoomOut: "Зменшити", prev: "Попереднє зображення", next: "Наступне зображення" },
  uz: { zoom: "Rasmni kattalashtirish", zoomIn: "Kattalashtirish", zoomOut: "Kichiklashtirish", prev: "Oldingi rasm", next: "Keyingi rasm" },
  hy: { zoom: "Մեծացնել նկարը", zoomIn: "Մեծացնել", zoomOut: "Փոքրացնել", prev: "Նախորդ նկար", next: "Հաջորդ նկար" },
  az: { zoom: "Şəkli böyüt", zoomIn: "Böyüt", zoomOut: "Kiçilt", prev: "Əvvəlki şəkil", next: "Növbəti şəkil" },
} as const

const ZOOM_MIN = 1
const ZOOM_MAX = 4
const ZOOM_STEP = 0.5

function clampZoom(value: number) {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(value * 2) / 2))
}

export function ProductDetail({ product }: { product: Product }) {
  const { addItem } = useCart()
  const { t, locale, categories } = useI18n()
  const initialColor = product.variants.find((item) => item.available !== false) ?? product.variants[0]
  const [colorId, setColorId] = useState(initialColor.id)
  const [optionId, setOptionId] = useState(firstOption(initialColor).id)
  const [imageIndex, setImageIndex] = useState(0)
  const [qty, setQty] = useState(1)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const copy = zoomCopy[locale]
  const localized = useMemo(() => localizeProduct(product, locale), [product, locale])
  const category = categories.find((item) => item.slug === product.categorySlug)
  usePageTitle(`${localized.brand} ${localized.name}`)

  const variant = localized.variants.find((item) => item.id === colorId) ?? localized.variants[0]
  const option = variant.options.find((item) => item.id === optionId) ?? variant.options[0]
  const image = variant.images[imageIndex] ?? variant.images[0]
  const widePhoto = product.subcategorySlug === "sunglasses"
  const fittedPhoto = widePhoto || product.subcategorySlug === "bags"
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
    setZoom(1)
    setOffset({ x: 0, y: 0 })
  }

  function openZoom() {
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    setZoomOpen(true)
  }

  function closeZoom() {
    setZoomOpen(false)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    drag.current = null
  }

  function changeZoom(next: number) {
    const value = clampZoom(next)
    setZoom(value)
    if (value === 1) setOffset({ x: 0, y: 0 })
  }

  function showImage(next: number) {
    const count = variant.images.length
    if (count < 2) return
    setImageIndex((next + count) % count)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
  }

  useEffect(() => {
    if (!zoomOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeZoom()
      if (event.key === "+" || event.key === "=") changeZoom(zoom + ZOOM_STEP)
      if (event.key === "-" || event.key === "_") changeZoom(zoom - ZOOM_STEP)
      if (event.key === "ArrowLeft") showImage(imageIndex - 1)
      if (event.key === "ArrowRight") showImage(imageIndex + 1)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [zoomOpen, zoom, imageIndex, variant.images.length])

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
              "relative overflow-hidden rounded-3xl",
              widePhoto ? "aspect-[2/1] bg-[#f3f4f6]" : "aspect-square",
              !widePhoto && (product.subcategorySlug === "bags" ? "bg-white" : "bg-[#f3f4f6]"),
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
                className={fittedPhoto ? "object-contain" : "object-cover"}
              />
            )}
            {image && (
              <button
                type="button"
                onClick={openZoom}
                aria-label={copy.zoom}
                className="absolute right-3 bottom-3 z-10 grid size-10 place-items-center rounded-full bg-white text-neutral-950 shadow-sm ring-1 ring-black/10"
              >
                <Plus className="size-5" />
              </button>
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
                    "relative size-16 max-lg:shrink-0 overflow-hidden rounded-xl ring-offset-2",
                    product.subcategorySlug === "bags" ? "bg-white" : "bg-[#f3f4f6]",
                    index === imageIndex && "ring-2 ring-neutral-950",
                  )}
                  aria-label={t.product.image(index + 1)}
                >
                  <Image src={src} alt="" fill unoptimized={src.startsWith("https://")} sizes="64px" className={fittedPhoto ? "object-contain" : "object-cover"} />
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
      {zoomOpen && image && (
        <div className="fixed inset-0 z-50 bg-white" role="dialog" aria-modal="true" aria-label={copy.zoom}>
          <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
            <button
              type="button"
              aria-label={copy.zoomOut}
              disabled={zoom <= ZOOM_MIN}
              onClick={() => changeZoom(zoom - ZOOM_STEP)}
              className="grid size-10 place-items-center rounded-full bg-white text-neutral-950 ring-1 ring-black/10 disabled:text-neutral-300"
            >
              <Minus className="size-5" />
            </button>
            <button
              type="button"
              aria-label={copy.zoomIn}
              disabled={zoom >= ZOOM_MAX}
              onClick={() => changeZoom(zoom + ZOOM_STEP)}
              className="grid size-10 place-items-center rounded-full bg-white text-neutral-950 ring-1 ring-black/10 disabled:text-neutral-300"
            >
              <Plus className="size-5" />
            </button>
            <button
              type="button"
              aria-label={t.close}
              onClick={closeZoom}
              className="grid size-10 place-items-center rounded-full bg-white text-neutral-950 ring-1 ring-black/10"
            >
              <X className="size-5" />
            </button>
          </div>
          {variant.images.length > 1 && (
            <>
              <button
                type="button"
                aria-label={copy.prev}
                onClick={() => showImage(imageIndex - 1)}
                className="absolute top-1/2 left-3 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white text-neutral-950 ring-1 ring-black/10"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label={copy.next}
                onClick={() => showImage(imageIndex + 1)}
                className="absolute top-1/2 right-3 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white text-neutral-950 ring-1 ring-black/10"
              >
                <ChevronRight className="size-5" />
              </button>
            </>
          )}
          <div
            className={cn("absolute inset-0 overflow-hidden", zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in")}
            onClick={() => {
              if (zoom === 1) changeZoom(2)
            }}
            onPointerDown={(event) => {
              if (zoom <= 1) return
              event.currentTarget.setPointerCapture(event.pointerId)
              drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y }
            }}
            onPointerMove={(event) => {
              if (!drag.current) return
              setOffset({
                x: drag.current.ox + event.clientX - drag.current.x,
                y: drag.current.oy + event.clientY - drag.current.y,
              })
            }}
            onPointerUp={() => {
              drag.current = null
            }}
            onPointerCancel={() => {
              drag.current = null
            }}
          >
            <div
              className="absolute inset-6 sm:inset-12"
              style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}
            >
              <Image
                src={image}
                alt={`${localized.brand} ${localized.name}${showColors ? ` — ${variant.color}` : ""}`}
                fill
                unoptimized={image.startsWith("https://")}
                sizes="100vw"
                className="object-contain"
                draggable={false}
              />
            </div>
          </div>
        </div>
      )}
    </Container>
  )
}
