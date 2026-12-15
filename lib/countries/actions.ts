"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/admin/guard"
import { syncCountryCookies, writeAdminCountry, writePublicCountry } from "@/lib/countries/cookies"
import { rateForCountry } from "@/lib/products/money"
import { duplicateCountryError, readCountryInput, readForwarderInput } from "@/lib/countries/schema"
import { readCountries, updateCountries } from "@/lib/countries/store"
import { locatePlace } from "@/lib/logistics/osm"
import type { ActionState, Country } from "@/lib/countries/types"

function revalidateCountryViews() {
  revalidatePath("/", "layout")
  revalidatePath("/admin", "layout")
}

export async function selectPublicCountry(code: string) {
  const countries = await readCountries()
  const country = countries.find((item) => item.visible && item.code === code.toUpperCase())
  if (!country) return
  await writePublicCountry(country)
  revalidateCountryViews()
}

export async function applyDetectedCountry(geoCode: string | null) {
  const countries = await readCountries()
  const visible = countries.filter((item) => item.visible)
  if (visible.length === 0) return
  const match = geoCode ? visible.find((item) => item.code === geoCode.toUpperCase()) : undefined
  const country = match ?? visible.find((item) => item.languageCode === "en") ?? visible[0]
  await writePublicCountry(country)
  revalidateCountryViews()
}

export async function selectAdminCountry(code: string) {
  await requireAdmin("countries")
  const countries = await readCountries()
  const country = countries.find((item) => item.code === code.toUpperCase())
  if (!country) return
  await writeAdminCountry(country)
  revalidateCountryViews()
}

export async function addCountry(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin("countries")
  const parsed = readCountryInput(formData)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const countries = await readCountries()
  const duplicate = duplicateCountryError(countries, parsed.data)
  if (duplicate) return { ok: false, error: duplicate }

  const country: Country = {
    id: crypto.randomUUID(),
    ...parsed.data,
    usdRate: rateForCountry({ currencyCode: parsed.data.currencyCode }),
    visible: true,
    forwarders: [],
  }
  await updateCountries((current) => [...current, country])
  revalidateCountryViews()
  return { ok: true, error: null }
}

export async function updateCountry(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin("countries")
  const id = String(formData.get("id") ?? "")
  const parsed = readCountryInput(formData)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const countries = await readCountries()
  const previous = countries.find((country) => country.id === id)
  if (!previous) return { ok: false, error: "ქვეყანა ვერ მოიძებნა." }
  const duplicate = duplicateCountryError(countries, parsed.data, id)
  if (duplicate) return { ok: false, error: duplicate }

  const next: Country = { ...previous, ...parsed.data }
  await updateCountries((current) => current.map((country) => (country.id === id ? next : country)))
  await syncCountryCookies(previous, next)
  revalidateCountryViews()
  return { ok: true, error: null }
}

export async function addForwarder(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin("countries")
  const countryId = String(formData.get("countryId") ?? "")
  const parsed = readForwarderInput(formData)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const countries = await readCountries()
  const country = countries.find((item) => item.id === countryId)
  if (!country) return { ok: false, error: "ქვეყანა ვერ მოიძებნა." }
  if (country.forwarders.length >= 30) return { ok: false, error: "ამ ქვეყანაზე 30 კომპანიაზე მეტს ვერ დაამატებ." }
  if (country.forwarders.some((item) => item.name.toLowerCase() === parsed.data.name.toLowerCase())) {
    return { ok: false, error: "ასეთი სახელის კომპანია უკვე არის." }
  }
  const located = await locatePlace(parsed.data)
  const forwarder = { id: crypto.randomUUID(), ...located }
  await updateCountries((current) =>
    current.map((item) => (item.id === countryId ? { ...item, forwarders: [...item.forwarders, forwarder] } : item)),
  )
  revalidateCountryViews()
  return { ok: true, error: null }
}

export async function updateForwarder(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin("countries")
  const countryId = String(formData.get("countryId") ?? "")
  const forwarderId = String(formData.get("forwarderId") ?? "")
  const parsed = readForwarderInput(formData)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const countries = await readCountries()
  const country = countries.find((item) => item.id === countryId)
  if (!country) return { ok: false, error: "ქვეყანა ვერ მოიძებნა." }
  if (!country.forwarders.some((item) => item.id === forwarderId)) {
    return { ok: false, error: "კომპანია ვერ მოიძებნა." }
  }
  if (country.forwarders.some((item) => item.id !== forwarderId && item.name.toLowerCase() === parsed.data.name.toLowerCase())) {
    return { ok: false, error: "ასეთი სახელის კომპანია უკვე არის." }
  }
  const located = await locatePlace(parsed.data)
  await updateCountries((current) =>
    current.map((item) =>
      item.id === countryId
        ? {
            ...item,
            forwarders: item.forwarders.map((forwarder) =>
              forwarder.id === forwarderId ? { ...forwarder, ...located } : forwarder,
            ),
          }
        : item,
    ),
  )
  revalidateCountryViews()
  return { ok: true, error: null }
}

export async function deleteForwarder(formData: FormData) {
  await requireAdmin("countries")
  const countryId = String(formData.get("countryId") ?? "")
  const forwarderId = String(formData.get("forwarderId") ?? "")
  await updateCountries((current) =>
    current.map((item) =>
      item.id === countryId
        ? { ...item, forwarders: item.forwarders.filter((forwarder) => forwarder.id !== forwarderId) }
        : item,
    ),
  )
  revalidateCountryViews()
}

export async function setCountryVisibility(formData: FormData) {
  await requireAdmin("countries")
  const id = String(formData.get("id") ?? "")
  const visible = formData.get("visible") === "true"
  await updateCountries((countries) =>
    countries.map((country) => (country.id === id ? { ...country, visible } : country)),
  )
  revalidateCountryViews()
}
