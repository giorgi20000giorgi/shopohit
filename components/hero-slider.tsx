"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { Container } from "@/components/container"
import { heroSlides } from "@/lib/data"
import { cn } from "cn"

export function HeroSlider() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % heroSlides.length)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [])

  const slide = heroSlides[index]

  return (
    <section className="relative h-[520px] overflow-hidden bg-neutral-950 sm:h-[600px] lg:h-[680px]">
      {heroSlides.map((item, itemIndex) => (
        <div
          key={item.id}
          className={cn(
            "absolute inset-0 transition-opacity duration-700",
            itemIndex === index ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <Image
            src={item.image}
            alt=""
            fill
            priority={itemIndex === 0}
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/15" />
        </div>
      ))}
      <Container className="relative flex h-full items-center">
        <div className="max-w-xl text-white">
          <p className="text-sm text-white/75">{slide.kicker}</p>
          <h1 className="mt-3 text-4xl leading-[1.1] font-semibold tracking-tight sm:text-5xl">
            {slide.title}
          </h1>
          <p className="mt-4 max-w-md text-base leading-7 text-white/85 sm:text-lg">{slide.subtitle}</p>
          <Link
            href={slide.href}
            className={cn(
              buttonVariants({ size: "lg", variant: "secondary" }),
              "store-light-button mt-8 h-11 px-6",
            )}
          >
            კატალოგის ნახვა
          </Link>
        </div>
      </Container>
      <div className="absolute right-4 bottom-5 flex items-center gap-2 sm:right-6">
        <button
          type="button"
          aria-label="წინა სლაიდი"
          className="grid size-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
          onClick={() => setIndex((current) => (current - 1 + heroSlides.length) % heroSlides.length)}
        >
          <ChevronLeft className="size-4" />
        </button>
        <button
          type="button"
          aria-label="შემდეგი სლაიდი"
          className="grid size-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
          onClick={() => setIndex((current) => (current + 1) % heroSlides.length)}
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
      <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 gap-1.5">
        {heroSlides.map((item, itemIndex) => (
          <button
            key={item.id}
            type="button"
            aria-label={`სლაიდი ${itemIndex + 1}`}
            onClick={() => setIndex(itemIndex)}
            className={cn(
              "h-1.5 rounded-full transition-all",
              itemIndex === index ? "w-6 bg-white" : "w-1.5 bg-white/50",
            )}
          />
        ))}
      </div>
    </section>
  )
}
