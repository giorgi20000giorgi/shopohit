import Link from "next/link"
import { Container } from "@/components/container"
import { ProductCard } from "@/components/product-card"
import type { Product } from "@/lib/types"

export function ProductSection({
  title,
  href,
  products,
}: {
  title: string
  href?: string
  products: Product[]
}) {
  if (products.length === 0) return null
  return (
    <section className="py-14 sm:py-16">
      <Container>
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-950">{title}</h2>
          {href && (
            <Link href={href} className="text-sm font-medium text-neutral-700 hover:text-neutral-950">
              ყველას ნახვა
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </Container>
    </section>
  )
}
