import { CategoryCards } from "@/components/category-cards"
import { HeroSlider } from "@/components/hero-slider"
import { ProductSection } from "@/components/product-section"
import { TrustBar } from "@/components/trust-bar"
import { newestProducts, saleProducts } from "@/lib/catalog"

export default function HomePage() {
  const newest = newestProducts(8)
  const sales = saleProducts().slice(0, 4)

  return (
    <>
      <HeroSlider />
      <TrustBar />
      <CategoryCards />
      <ProductSection title="ახალი დამატებული" href="/catalog" products={newest} />
      <div className="bg-[#f5f5f5]">
        <ProductSection title="აქციები" href="/sales" products={sales} />
      </div>
    </>
  )
}
