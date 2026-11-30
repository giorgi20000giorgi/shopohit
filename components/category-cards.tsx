import Image from "next/image"
import Link from "next/link"
import { Container } from "@/components/container"
import { categories } from "@/lib/data"
import { catalogHref } from "@/lib/catalog"

export function CategoryCards() {
  return (
    <section className="py-14 sm:py-16">
      <Container>
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-950">კატეგორიები</h2>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={catalogHref({ category: category.slug })}
              className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#f3f4f6]"
            >
              <Image
                src={category.image}
                alt={category.name}
                fill
                sizes="(min-width: 1280px) 14vw, 50vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <span className="absolute inset-x-3 bottom-3 text-sm font-medium text-white">
                {category.name}
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  )
}
