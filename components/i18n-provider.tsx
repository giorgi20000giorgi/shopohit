"use client"

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import {
  getMessages,
  localeCookie,
  localizeCategories,
  localizeHero,
  localizePosts,
  localizeProducts,
  type Locale,
  type Messages,
} from "@/lib/i18n"
import type { BlogPost, Category, Product } from "@/lib/types"

type HeroSlide = ReturnType<typeof localizeHero>[number]

type I18nValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: Messages
  categories: Category[]
  products: Product[]
  posts: BlogPost[]
  hero: HeroSlide[]
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [current, setCurrent] = useState(locale)

  useEffect(() => {
    setCurrent(locale)
  }, [locale])

  useEffect(() => {
    document.documentElement.lang = current
  }, [current])

  const value = useMemo<I18nValue>(() => {
    return {
      locale: current,
      setLocale: (next) => {
        document.cookie = `${localeCookie}=${next};path=/;max-age=31536000;SameSite=Lax`
        document.documentElement.lang = next
        setCurrent(next)
      },
      t: getMessages(current),
      categories: localizeCategories(current),
      products: localizeProducts(current),
      posts: localizePosts(current),
      hero: localizeHero(current),
    }
  }, [current])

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
