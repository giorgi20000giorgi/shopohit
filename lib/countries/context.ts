import { cookies, headers } from "next/headers"
import { readCountries } from "@/lib/countries/store"
import {
  defaultPublicCountry,
  geoCountryCode,
  matchVisible,
  resolveAdminCountry,
  visibleCountries,
} from "@/lib/countries/resolve"
import type { Country } from "@/lib/countries/types"
import { ADMIN_COUNTRY_COOKIE, PUBLIC_COUNTRY_COOKIE } from "@/lib/countries/types"

export type PublicContext = {
  countries: Country[]
  visible: Country[]
  country: Country
  needsDetect: boolean
  needsPersist: boolean
}

/** Request-time public country. Call inside <Suspense>. */
export async function getPublicContext(): Promise<PublicContext> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()])
  const countries = await readCountries()
  const visible = visibleCountries(countries)
  if (visible.length === 0) {
    return {
      countries,
      visible,
      country: defaultPublicCountry(countries),
      needsDetect: false,
      needsPersist: false,
    }
  }
  const fromCookie = matchVisible(countries, cookieStore.get(PUBLIC_COUNTRY_COOKIE)?.value)
  if (fromCookie) {
    return { countries, visible, country: fromCookie, needsDetect: false, needsPersist: false }
  }
  const fromGeo = matchVisible(countries, geoCountryCode(headerStore))
  if (fromGeo) {
    return { countries, visible, country: fromGeo, needsDetect: false, needsPersist: true }
  }
  return {
    countries,
    visible,
    country: defaultPublicCountry(countries),
    needsDetect: true,
    needsPersist: false,
  }
}

export type AdminContext = {
  countries: Country[]
  country: Country | null
}

/** Request-time country the admin is working in. Call inside <Suspense>. */
export async function getAdminContext(): Promise<AdminContext> {
  const cookieStore = await cookies()
  const countries = await readCountries()
  return {
    countries,
    country: resolveAdminCountry(countries, cookieStore.get(ADMIN_COUNTRY_COOKIE)?.value),
  }
}
