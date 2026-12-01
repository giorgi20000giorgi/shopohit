"use client"

import { useEffect, useMemo, useRef, type ReactNode } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Container } from "@/components/container"
import { ProductCard } from "@/components/product-card"
import { useI18n } from "@/components/i18n-provider"
import { cn } from "cn"

const PAGE_SIZE = 8

export function AllProducts() {
  const { t, products } = useI18n()
  const router = useRouter()
  const searchParams = useSearchParams()
  const sectionRef = useRef<HTMLElement>(null)
  const skipScroll = useRef(true)
  const ordered = useMemo(() => [...products].sort((a, b) => b.addedAt - a.addedAt), [products])
  const pageCount = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE))
  const requested = Number(searchParams.get("page"))
  const page = Number.isInteger(requested) && requested >= 1 && requested <= pageCount ? requested : 1
  const visible = ordered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false
      return
    }
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [page])

  function go(next: number) {
    if (next === page || next < 1 || next > pageCount) return
    const params = new URLSearchParams(searchParams.toString())
    if (next <= 1) params.delete("page")
    else params.set("page", String(next))
    const query = params.toString()
    router.push(query ? `/?${query}` : "/", { scroll: false })
  }

  return (
    <section ref={sectionRef} id="all" className="scroll-mt-32 py-14 sm:py-16 lg:scroll-mt-20">
      <Container>
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-950">{t.sections.all}</h2>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        {pageCount > 1 && (
          <nav aria-label={t.pager.label} className="mt-12 flex items-center justify-center gap-1.5">
            <PageButton label={t.pager.previous} disabled={page === 1} onClick={() => go(page - 1)}>
              <ChevronLeft className="size-4" />
            </PageButton>
            {pageItems(page, pageCount).map((item, index) =>
              item === "gap" ? (
                <span key={`gap-${index}`} aria-hidden className="px-1 text-sm text-neutral-400">
                  …
                </span>
              ) : (
                <PageButton
                  key={item}
                  label={t.pager.page(item)}
                  current={item === page}
                  onClick={() => go(item)}
                >
                  {item}
                </PageButton>
              ),
            )}
            <PageButton label={t.pager.next} disabled={page === pageCount} onClick={() => go(page + 1)}>
              <ChevronRight className="size-4" />
            </PageButton>
          </nav>
        )}
      </Container>
    </section>
  )
}

export function AllProductsFallback() {
  return (
    <section className="py-14 sm:py-16">
      <Container>
        <div className="h-8 w-24 rounded-md bg-[#f3f4f6]" />
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {Array.from({ length: PAGE_SIZE }, (_, index) => (
            <div key={index} className="aspect-square rounded-2xl bg-[#f3f4f6]" />
          ))}
        </div>
      </Container>
    </section>
  )
}

function PageButton({
  label,
  current,
  disabled,
  onClick,
  children,
}: {
  label: string
  current?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={current ? "page" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full text-sm font-medium transition-colors",
        current
          ? "bg-neutral-950 text-white"
          : "text-neutral-800 hover:bg-[#f4f4f5] disabled:pointer-events-none disabled:text-neutral-300",
      )}
    >
      {children}
    </button>
  )
}

function pageItems(current: number, count: number) {
  if (count <= 7) return Array.from({ length: count }, (_, index) => index + 1)
  const pages = [1, count, current - 1, current, current + 1].filter((page) => page >= 1 && page <= count)
  const unique = [...new Set(pages)].sort((a, b) => a - b)
  const items: Array<number | "gap"> = []
  unique.forEach((page, index) => {
    if (index > 0 && page - unique[index - 1] > 1) items.push("gap")
    items.push(page)
  })
  return items
}
