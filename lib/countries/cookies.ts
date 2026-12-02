import { cookies } from "next/headers"
import type { Country } from "@/lib/countries/types"
import { ADMIN_COUNTRY_COOKIE, PUBLIC_COUNTRY_COOKIE, PUBLIC_LANG_COOKIE } from "@/lib/countries/types"

const options = {
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  sameSite: "lax" as const,
}

export async function writePublicCountry(country: Country) {
  const cookieStore = await cookies()
  cookieStore.set(PUBLIC_COUNTRY_COOKIE, country.code, options)
  cookieStore.set(PUBLIC_LANG_COOKIE, country.languageCode, options)
}

export async function writeAdminCountry(country: Country) {
  const cookieStore = await cookies()
  cookieStore.set(ADMIN_COUNTRY_COOKIE, country.code, options)
}

export async function syncCountryCookies(previous: Country, next: Country) {
  const cookieStore = await cookies()
  const publicCode = cookieStore.get(PUBLIC_COUNTRY_COOKIE)?.value
  if (publicCode === previous.code || publicCode === next.code) {
    cookieStore.set(PUBLIC_COUNTRY_COOKIE, next.code, options)
    cookieStore.set(PUBLIC_LANG_COOKIE, next.languageCode, options)
  }
  if (cookieStore.get(ADMIN_COUNTRY_COOKIE)?.value === previous.code) {
    cookieStore.set(ADMIN_COUNTRY_COOKIE, next.code, options)
  }
}
