import { Suspense } from "react"
import { AllProducts, AllProductsFallback } from "@/components/all-products"
import { HeroSlider } from "@/components/hero-slider"
import { ProductSection } from "@/components/product-section"
import { TrustBar } from "@/components/trust-bar"
import { saleProducts } from "@/lib/catalog"

export default function HomePage() {
  const sales = saleProducts().slice(0, 4)

  return (
    <>
      <HeroSlider />
      <TrustBar />
      <Suspense fallback={<AllProductsFallback />}>
        <AllProducts />
      </Suspense>
      <div className="bg-[#f5f5f5]">
        <ProductSection titleKey="sales" href="/sales" products={sales} />
      </div>
    </>
  )
}
