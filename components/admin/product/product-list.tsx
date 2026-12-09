"use client"

import Image from "next/image"
import Link from "next/link"
import { Pencil } from "lucide-react"
import { useAdminCountry } from "@/components/admin/admin-country"
import { formatUsd, netProfit } from "@/lib/products/markup"
import { formatLocal, rateForCountry, usdToLocal } from "@/lib/products/money"
import type { StoredProduct } from "@/lib/products/types"

function cover(product: StoredProduct) {
  const color = product.colors[0]
  if (color) return color.images[color.mainImage] || color.images[0] || ""
  if (product.tech) return product.tech.images[product.tech.mainImage] || product.tech.images[0] || ""
  const option = product.options[0]
  if (option) return option.images[option.mainImage] || option.images[0] || ""
  return ""
}

export function ProductList({ products }: { products: StoredProduct[] }) {
  const { country } = useAdminCountry()
  const rate = rateForCountry(country)
  const symbol = country?.currencySymbol ?? "$"

  if (products.length === 0) {
    return <p className="mt-8 text-sm text-neutral-500">ჯერ პროდუქტი არ არის დამატებული.</p>
  }

  return (
    <ul className="mt-6 grid gap-4">
      {products.map((product) => {
        const image = cover(product)
        const local = usdToLocal(product.priceUsd, rate)
        return (
          <li key={product.id}>
            <article className="overflow-hidden rounded-3xl border border-neutral-200 bg-white">
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] sm:grid-cols-[8rem_minmax(0,1fr)]">
                <div className="relative min-h-32 bg-neutral-100">
                  {image ? (
                    <Image
                      src={image}
                      alt=""
                      fill
                      unoptimized={image.startsWith("https://")}
                      sizes="128px"
                      className={product.kind === "sunglasses" ? "object-contain" : "object-cover"}
                    />
                  ) : null}
                </div>
                <div className="flex min-w-0 flex-col gap-2 p-3 sm:p-5">
                  <div className="min-w-0">
                    <p className="text-xs text-neutral-500">{product.brand}</p>
                    <h2 className="mt-0.5 truncate text-base font-semibold">{product.name}</h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      {product.categoryName} · {product.subcategoryName}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">{local === null ? "—" : formatLocal(local, symbol)}</p>
                  {typeof product.costUsd === "number" ? (
                    <p className="text-sm text-neutral-700">
                      მაღაზიაში {formatUsd(product.costUsd, true)} · საიტზე {formatUsd(product.priceUsd, false)} · სუფთა მოგება{" "}
                      {formatUsd(netProfit(product.priceUsd, product.costUsd), true)}
                    </p>
                  ) : null}
                  {product.store ? (
                    <p className="rounded-2xl bg-neutral-50 px-3 py-2 text-sm text-neutral-700">
                      {product.store}
                      {product.sourceUrl ? (
                        <>
                          {" · "}
                          <a href={product.sourceUrl} target="_blank" rel="noreferrer" className="font-medium underline">
                            ორიგინალი
                          </a>
                        </>
                      ) : null}
                    </p>
                  ) : product.source ? (
                    <p className="rounded-2xl bg-neutral-50 px-3 py-2 text-sm text-neutral-700">{product.source}</p>
                  ) : null}
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="inline-flex h-10 w-fit items-center gap-1.5 rounded-lg border border-neutral-200 px-3 text-sm font-medium hover:border-neutral-950"
                  >
                    <Pencil className="size-3.5" />
                    რედაქტირება
                  </Link>
                </div>
              </div>
            </article>
          </li>
        )
      })}
    </ul>
  )
}
