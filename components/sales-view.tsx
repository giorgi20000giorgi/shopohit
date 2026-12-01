"use client"

import { Container } from "@/components/container"
import { ProductCard } from "@/components/product-card"
import { useI18n, usePageTitle } from "@/components/i18n-provider"

export function SalesView() {
  const { t, products } = useI18n()
  usePageTitle(t.salesPage.title)
  const sale = products
    .filter((product) => product.compareAt && product.compareAt > product.price)
    .sort((a, b) => b.addedAt - a.addedAt)

  return (
    <Container className="py-10 lg:py-14">
      <h1 className="text-3xl font-semibold tracking-tight">{t.salesPage.title}</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-600">{t.salesPage.intro}</p>
      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
        {sale.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </Container>
  )
}
