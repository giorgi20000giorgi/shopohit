import { FALLBACK_COUNTRY } from "@/lib/countries/defaults"
import type { Country } from "@/lib/countries/types"

const GEO_HEADERS = [
  "x-vercel-ip-country",
  "cf-ipcountry",
  "cloudfront-viewer-country",
  "x-country-code",
]

export function geoCountryCode(headerStore: { get(name: string): string | null }) {
  for (const name of GEO_HEADERS) {
    const value = headerStore.get(name)?.trim().toUpperCase()
    if (value && /^[A-Z]{2}$/.test(value) && value !== "XX" && value !== "T1") return value
  }
  return null
}

export function visibleCountries(countries: Country[]) {
  return countries.filter((country) => country.visible)
}

export function matchVisible(countries: Country[], code: string | null | undefined) {
  if (!code) return undefined
  const normalized = code.toUpperCase()
  return countries.find((country) => country.visible && country.code === normalized)
}

export function defaultPublicCountry(countries: Country[]) {
  const visible = visibleCountries(countries)
  return (
    visible.find((country) => country.languageCode === "en") ??
    visible[0] ??
    countries.find((country) => country.languageCode === "en") ??
    countries[0] ??
    FALLBACK_COUNTRY
  )
}

export function resolveAdminCountry(countries: Country[], code: string | null | undefined) {
  if (code) {
    const match = countries.find((country) => country.code === code.toUpperCase())
    if (match) return match
  }
  return countries.find((country) => country.code === "GE") ?? countries[0] ?? null
}
