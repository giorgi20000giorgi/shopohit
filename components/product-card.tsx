"use client"

import { useMemo } from "react"
import Image from "next/image"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Price } from "@/components/price"
import { useI18n } from "@/components/i18n-provider"
import { localizeProduct } from "@/lib/i18n"
import { discountPercent } from "@/lib/catalog"
import type { Product } from "@/lib/types"

export function ProductCard({ product }: { product: Product }) {
  const { locale, t } = useI18n()
  const item = useMemo(() => localizeProduct(product, locale), [product, locale])
  const image = item.variants[0]?.images[0]
  const discount = discountPercent(item.price, item.compareAt)

  return (
    <article>
        <Link href={`/product/${item.slug}`} className="group block">
        <div
          className={`relative aspect-square overflow-hidden rounded-2xl ${product.subcategorySlug === "bags" ? "bg-white" : "bg-[#f3f4f6]"}`}
        >
          {image && (
            <Image
              src={image}
              alt={`${item.brand} ${item.name}`}
              fill
              unoptimized={image.startsWith("https://")}
              sizes="(min-width: 1024px) 25vw, 50vw"
              className={
                product.subcategorySlug === "sunglasses" || product.subcategorySlug === "bags"
                  ? "object-contain"
                  : "object-cover transition duration-500 group-hover:scale-[1.03]"
              }
            />
          )}
          {discount > 0 ? (
            <Badge className="absolute top-3 left-3 bg-red-600 text-white">−{discount}%</Badge>
          ) : item.isNew ? (
            <Badge variant="secondary" className="absolute top-3 left-3 bg-white/95">
              {t.badgeNew}
            </Badge>
          ) : null}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{item.brand}</p>
        <h3 className="mt-0.5 text-sm font-medium text-neutral-950">{item.name}</h3>
        <Price price={item.price} compareAt={item.compareAt} className="mt-1.5 text-sm" />
        {item.variants.length > 1 && (
          <div className="mt-2 flex items-center gap-1.5">
            {item.variants.map((variant) => (
              <span
                key={variant.id}
                title={variant.color}
                className="size-3 rounded-full border border-black/10"
                style={{ backgroundColor: variant.colorHex }}
              />
            ))}
          </div>
        )}
      </Link>
    </article>
  )
}
