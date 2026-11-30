"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/container"
import { Price } from "@/components/price"
import { catalogHref, getCategory, optionGroupLabel } from "@/lib/catalog"
import { useCart } from "@/lib/cart"
import type { Product } from "@/lib/types"
import { cn } from "cn"

export function ProductDetail({ product }: { product: Product }) {
  const { addItem } = useCart()
  const category = getCategory(product.categorySlug)
  const [colorId, setColorId] = useState(product.variants[0].id)
  const [optionId, setOptionId] = useState(product.variants[0].options[0].id)
  const [imageIndex, setImageIndex] = useState(0)
  const [qty, setQty] = useState(1)

  const variant = product.variants.find((item) => item.id === colorId) ?? product.variants[0]
  const option = variant.options.find((item) => item.id === optionId) ?? variant.options[0]
  const image = variant.images[imageIndex] ?? variant.images[0]
  const showColors = product.variants.length > 1
  const optionSignatures = new Set(
    product.variants.map((item) => item.options.map((option) => option.id).join("|")),
  )
  const showOptions =
    optionSignatures.size > 1 || product.variants.some((item) => item.options.length > 1)
  const optionLabel = optionGroupLabel(product)

  function selectColor(nextId: string) {
    const next = product.variants.find((item) => item.id === nextId) ?? product.variants[0]
    setColorId(next.id)
    setOptionId(next.options[0].id)
    setImageIndex(0)
  }

  function addToCart() {
    addItem(
      {
        lineId: `${product.id}:${variant.id}:${option.id}`,
        productSlug: product.slug,
        name: product.name,
        brand: product.brand,
        image: variant.images[0],
        color: showColors ? variant.color : "",
        optionLabel: showOptions ? option.label : "",
        price: product.price,
      },
      qty,
    )
  }

  return (
    <Container className="py-8 lg:py-12">
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-neutral-500">
        <Link href="/" className="hover:text-neutral-950">
          მთავარი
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
        <span className="text-neutral-900">{product.name}</span>
      </nav>
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-[#f3f4f6]">
            {image && (
              <Image
                src={image}
                alt={`${product.brand} ${product.name}${showColors ? ` — ${variant.color}` : ""}`}
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            )}
          </div>
          {variant.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {variant.images.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setImageIndex(index)}
                  className={cn(
                    "relative size-16 overflow-hidden rounded-xl bg-[#f3f4f6] ring-offset-2",
                    index === imageIndex && "ring-2 ring-neutral-950",
                  )}
                  aria-label={`სურათი ${index + 1}`}
                >
                  <Image src={src} alt="" fill sizes="64px" className="object-cover" />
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
            {product.brand}
          </Link>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-neutral-950">{product.name}</h1>
          <Price price={product.price} compareAt={product.compareAt} className="mt-4 text-xl" />
          <p className="mt-4 max-w-lg text-sm leading-6 text-neutral-600">{product.description}</p>

          {showColors && (
            <div className="mt-7">
              <p className="text-sm font-medium">
                ფერი <span className="font-normal text-neutral-500">{variant.color}</span>
              </p>
              <div className="mt-3 flex gap-2">
                {product.variants.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.color}
                    aria-pressed={item.id === variant.id}
                    onClick={() => selectColor(item.id)}
                    className={cn(
                      "size-8 rounded-full border border-black/10 ring-offset-2",
                      item.id === variant.id && "ring-2 ring-neutral-950",
                    )}
                    style={{ backgroundColor: item.colorHex }}
                  />
                ))}
              </div>
            </div>
          )}

          {showOptions && (
            <div className="mt-7">
              <p className="text-sm font-medium">{optionLabel}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {variant.options.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOptionId(item.id)}
                    aria-pressed={item.id === option.id}
                    className={cn(
                      "min-w-12 rounded-lg border px-3 py-2 text-sm",
                      item.id === option.id
                        ? "border-neutral-950 bg-neutral-950 text-white"
                        : "border-neutral-200 hover:border-neutral-950",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7">
            <p className="text-sm font-medium">რაოდენობა</p>
            <div className="mt-3 inline-flex items-center rounded-lg border border-neutral-200">
              <button
                type="button"
                className="grid size-10 place-items-center"
                aria-label="შემცირება"
                onClick={() => setQty((current) => Math.max(1, current - 1))}
              >
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center text-sm">{qty}</span>
              <button
                type="button"
                className="grid size-10 place-items-center"
                aria-label="გაზრდა"
                onClick={() => setQty((current) => current + 1)}
              >
                <Plus className="size-4" />
              </button>
            </div>
          </div>

          <Button className="mt-8 h-12 w-full text-sm sm:max-w-sm" onClick={addToCart}>
            კალათაში დამატება
          </Button>
          <ul className="mt-6 space-y-1 text-sm text-neutral-500">
            <li>100% ორიგინალი ამერიკიდან</li>
            <li>უფასო მიტანა თქვენს მიერ არჩეულ გადამზიდამდე აშშ-ში</li>
            <li>გარანტირებული ჩაბარება</li>
          </ul>
        </div>
      </div>
    </Container>
  )
}
