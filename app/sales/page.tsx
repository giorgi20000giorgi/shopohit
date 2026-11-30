import type { Metadata } from "next"
import { Container } from "@/components/container"
import { ProductCard } from "@/components/product-card"
import { saleProducts } from "@/lib/catalog"

export const metadata: Metadata = {
  title: "აქციები",
}

export default function SalesPage() {
  const products = saleProducts()

  return (
    <Container className="py-10 lg:py-14">
      <h1 className="text-3xl font-semibold tracking-tight">აქციები</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-600">
        შერჩეული პროდუქტები დაბალი ფასით. ფასდაკლება მოქმედებს მანამ, სანამ მარაგი გრძელდება.
      </p>
      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </Container>
  )
}
