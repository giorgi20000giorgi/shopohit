import { Suspense, type ReactNode } from "react"
import { cookies } from "next/headers"
import { CartDrawer } from "@/components/cart-drawer"
import { Footer } from "@/components/footer"
import { Header, HeaderFallback } from "@/components/header"
import { I18nProvider } from "@/components/i18n-provider"
import { defaultLocale, isLocale, localeCookie, type Locale } from "@/lib/i18n"

export function LocaleShell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ChromeFallback />}>
      <LocaleShellInner>{children}</LocaleShellInner>
    </Suspense>
  )
}

function ChromeFallback() {
  return (
    <>
      <HeaderFallback />
      <main className="flex-1" />
    </>
  )
}

async function LocaleShellInner({ children }: { children: ReactNode }) {
  const value = (await cookies()).get(localeCookie)?.value
  const locale: Locale = isLocale(value) ? value : defaultLocale

  return (
    <I18nProvider locale={locale}>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
    </I18nProvider>
  )
}
