import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { Container } from "@/components/container"
import { ProductDetail } from "@/components/product-detail"
import { ProductSection } from "@/components/product-section"
import { products } from "@/lib/data"
import { getProduct, relatedProducts } from "@/lib/catalog"
import { readAddedProducts } from "@/lib/products/public"
import type { Product } from "@/lib/types"

type ProductPageProps = {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }))
}

async function findProduct(slug: string): Promise<Product | undefined> {
  return getProduct(slug) ?? (await readAddedProducts()).find((product) => product.slug === slug)
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await findProduct(slug)
  if (!product) return { title: "პროდუქტი" }
  return {
    title: `${product.brand} ${product.name}`,
    description: product.description,
  }
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  )
}

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params
  const product = await findProduct(slug)
  if (!product) notFound()

  return (
    <>
      <ProductDetail key={product.slug} product={product} />
      <div className="border-t border-neutral-200">
        <ProductSection titleKey="similar" products={relatedProducts(product)} />
      </div>
    </>
  )
}

function ProductSkeleton() {
  return (
    <Container className="grid gap-8 py-12 lg:grid-cols-2">
      <div className="aspect-square rounded-3xl bg-[#f4f4f5]" />
      <div className="space-y-4">
        <div className="h-4 w-24 rounded bg-[#f4f4f5]" />
        <div className="h-8 w-2/3 rounded bg-[#f4f4f5]" />
        <div className="h-6 w-24 rounded bg-[#f4f4f5]" />
      </div>
    </Container>
  )
}
