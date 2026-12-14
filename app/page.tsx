import { Suspense } from "react"
import { AllProducts, AllProductsFallback } from "@/components/all-products"
import { HeroSlider } from "@/components/hero-slider"
import { ProductSection } from "@/components/product-section"
import { TrustBar } from "@/components/trust-bar"
import { HomeHotSales } from "@/components/hot-sales/home-section"
import { saleProducts } from "@/lib/catalog"
import { readAddedProducts } from "@/lib/products/public"

export default function HomePage() {
  return (
    <>
      <HeroSlider />
      <TrustBar />
      <Suspense fallback={<AllProductsFallback />}>
        <AllProducts />
      </Suspense>
      <Suspense>
        <HomeSales />
      </Suspense>
      <Suspense>
        <HomeHotSales />
      </Suspense>
    </>
  )
}

async function HomeSales() {
  const sales = saleProducts(await readAddedProducts()).slice(0, 4)
  if (sales.length === 0) return null
  return (
    <div className="bg-[#f5f5f5]">
      <ProductSection titleKey="sales" href="/sales" products={sales} />
    </div>
  )
}
