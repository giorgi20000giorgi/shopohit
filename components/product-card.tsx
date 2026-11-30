import Image from "next/image"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Price } from "@/components/price"
import { discountPercent } from "@/lib/catalog"
import type { Product } from "@/lib/types"

export function ProductCard({ product }: { product: Product }) {
  const image = product.variants[0]?.images[0]
  const discount = discountPercent(product.price, product.compareAt)

  return (
    <article>
      <Link href={`/product/${product.slug}`} className="group block">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#f3f4f6]">
          {image && (
            <Image
              src={image}
              alt={`${product.brand} ${product.name}`}
              fill
              sizes="(min-width: 1024px) 25vw, 50vw"
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          )}
          {discount > 0 ? (
            <Badge className="absolute top-3 left-3 bg-red-600 text-white">−{discount}%</Badge>
          ) : product.isNew ? (
            <Badge variant="secondary" className="absolute top-3 left-3 bg-white/95">
              ახალი
            </Badge>
          ) : null}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{product.brand}</p>
        <h3 className="mt-0.5 text-sm font-medium text-neutral-950">{product.name}</h3>
        <Price price={product.price} compareAt={product.compareAt} className="mt-1.5 text-sm" />
        {product.variants.length > 1 && (
          <div className="mt-2 flex items-center gap-1.5">
            {product.variants.map((variant) => (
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
