import { Suspense } from "react"
import { connection } from "next/server"
import { AllProducts, AllProductsFallback } from "@/components/all-products"
import { HeroSlider } from "@/components/hero-slider"
import { ProductSection } from "@/components/product-section"
import { SiteBanners } from "@/components/site-banners"
import { TrustBar } from "@/components/trust-bar"
import { HomeHotSales } from "@/components/hot-sales/home-section"
import { readBanners } from "@/lib/banners/store"
import { saleProducts } from "@/lib/catalog"
import { readAddedProducts } from "@/lib/products/public"

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<div className="aspect-video bg-neutral-950" />}>
        <HomeBanner />
      </Suspense>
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

async function HomeBanner() {
  await connection()
  const banners = (await readBanners())
    .filter((banner) => banner.active)
    .map(({ id, file, kind, href, title, titleColor, titlePlace, titleSize, subtitle, subtitleColor, subtitlePlace, subtitleSize, button, buttonColor, buttonBg, buttonPlace, buttonSize }) => ({
      id, file, kind, href, title, titleColor, titlePlace, titleSize, subtitle, subtitleColor, subtitlePlace, subtitleSize, button, buttonColor, buttonBg, buttonPlace, buttonSize,
    }))
  if (banners.length === 0) return <HeroSlider />
  return <SiteBanners banners={banners} />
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
