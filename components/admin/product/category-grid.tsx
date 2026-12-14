import Image from "next/image"
import Link from "next/link"
import { categories } from "@/lib/data"
import type { CatalogCategory, StoredProduct } from "@/lib/products/types"

function cover(product: StoredProduct) {
  const color = product.colors[0]
  if (color) return color.images[color.mainImage] || color.images[0] || ""
  if (product.tech) return product.tech.images[product.tech.mainImage] || product.tech.images[0] || ""
  const option = product.options[0]
  if (option) return option.images[option.mainImage] || option.images[0] || ""
  return ""
}

export function CategoryGrid({
  catalog,
  products,
}: {
  catalog: CatalogCategory[]
  products: StoredProduct[]
}) {
  const cards = catalog.flatMap((category) => {
    const items = products.filter((product) => product.categorySlug === category.slug)
    if (items.length === 0) return []
    const image = categories.find((item) => item.slug === category.slug)?.image || cover(items[0])
    return [{ ...category, count: items.length, image }]
  })

  if (cards.length === 0) {
    return <p className="mt-8 text-sm text-neutral-500">ჯერ პროდუქტი არ არის დამატებული.</p>
  }

  return (
    <ul className="mt-6 grid grid-cols-2 gap-3">
      {cards.map((category) => (
        <li key={category.slug}>
          <Link
            href={`/admin/products?category=${encodeURIComponent(category.slug)}`}
            className="flex h-full flex-col overflow-hidden rounded-3xl border border-neutral-200 bg-white transition hover:border-neutral-950 focus-visible:border-neutral-950 focus-visible:outline-none"
          >
            <span className="relative block aspect-[4/3] bg-neutral-100">
              {category.image ? (
                <Image
                  src={category.image}
                  alt=""
                  fill
                  unoptimized={category.image.startsWith("https://")}
                  sizes="(max-width: 768px) 50vw, 360px"
                  className="object-cover"
                />
              ) : null}
            </span>
            <span className="flex flex-1 flex-col gap-1 p-4">
              <span className="text-base font-semibold tracking-tight">{category.name}</span>
              <span className="text-sm text-neutral-500">{category.count} პროდუქტი</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
