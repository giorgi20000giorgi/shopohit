import { Suspense, type ReactNode } from "react"
import { StoreFrame } from "@/components/store-frame"
import { I18nProvider } from "@/components/i18n-provider"
import { HeaderFallback } from "@/components/header"
import { getPublicContext } from "@/lib/countries/context"
import { isLocale, type Locale } from "@/lib/i18n"
import { readAddedProducts } from "@/lib/products/public"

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

function storeLocale(languageCode: string): Locale {
  return isLocale(languageCode) ? languageCode : "en"
}

async function LocaleShellInner({ children }: { children: ReactNode }) {
  const [context, added] = await Promise.all([getPublicContext(), readAddedProducts()])

  return (
    <I18nProvider
      locale={storeLocale(context.country.languageCode)}
      countryCode={context.country.code}
      countries={context.visible.map((country) => ({ ...country, forwarders: [] }))}
      added={added}
    >
      <StoreFrame needsDetect={context.needsDetect} persistCode={context.needsPersist ? context.country.code : null}>
        {children}
      </StoreFrame>
    </I18nProvider>
  )
}
