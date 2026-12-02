"use client"

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { selectPublicCountry } from "@/lib/countries/actions"
import type { Country } from "@/lib/countries/types"
import {
  getMessages,
  isLocale,
  localizeCategories,
  localizeHero,
  localizePosts,
  localizeProduct,
  localizeProducts,
  type Locale,
  type Messages,
} from "@/lib/i18n"
import type { BlogPost, Category, Product } from "@/lib/types"

type HeroSlide = ReturnType<typeof localizeHero>[number]

type I18nValue = {
  locale: Locale
  countryCode: string
  countries: Country[]
  setCountry: (code: string) => void
  t: Messages
  categories: Category[]
  products: Product[]
  posts: BlogPost[]
  hero: HeroSlide[]
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({
  locale,
  countryCode,
  countries,
  added,
  children,
}: {
  locale: Locale
  countryCode: string
  countries: Country[]
  added: Product[]
  children: ReactNode
}) {
  const router = useRouter()
  const [current, setCurrent] = useState(locale)
  const [activeCode, setActiveCode] = useState(countryCode)

  useEffect(() => {
    setCurrent(locale)
  }, [locale])

  useEffect(() => {
    setActiveCode(countryCode)
  }, [countryCode])

  useEffect(() => {
    document.documentElement.lang = current
  }, [current])

  const value = useMemo<I18nValue>(() => {
    return {
      locale: current,
      countryCode: activeCode,
      countries,
      setCountry: (code) => {
        const country = countries.find((item) => item.code === code)
        if (!country) return
        const next = isLocale(country.languageCode) ? country.languageCode : "en"
        document.documentElement.lang = country.languageCode
        setActiveCode(code)
        setCurrent(next)
        void selectPublicCountry(code).then(() => router.refresh())
      },
      t: getMessages(current),
      categories: localizeCategories(current),
      products: [...added.map((product) => localizeProduct(product, current)), ...localizeProducts(current)],
      posts: localizePosts(current),
      hero: localizeHero(current),
    }
  }, [activeCode, added, countries, current, router])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) throw new Error("useI18n must be used within I18nProvider")
  return context
}

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · SHOPOHIT.COM` : "SHOPOHIT.COM"
  }, [title])
}
