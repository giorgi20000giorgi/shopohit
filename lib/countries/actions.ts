"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/admin/guard"
import { syncCountryCookies, writeAdminCountry, writePublicCountry } from "@/lib/countries/cookies"
import { duplicateCountryError, readCountryInput } from "@/lib/countries/schema"
import { readCountries, updateCountries } from "@/lib/countries/store"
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
  await requireAdmin()
  const countries = await readCountries()
  const country = countries.find((item) => item.code === code.toUpperCase())
  if (!country) return
  await writeAdminCountry(country)
  revalidateCountryViews()
}

export async function addCountry(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin()
  const parsed = readCountryInput(formData)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const countries = await readCountries()
  const duplicate = duplicateCountryError(countries, parsed.data)
  if (duplicate) return { ok: false, error: duplicate }

  const country: Country = {
    id: crypto.randomUUID(),
    ...parsed.data,
    visible: true,
  }
  await updateCountries((current) => [...current, country])
  revalidateCountryViews()
  return { ok: true, error: null }
}

export async function updateCountry(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin()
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

export async function setCountryVisibility(formData: FormData) {
  await requireAdmin()
  const id = String(formData.get("id") ?? "")
  const visible = formData.get("visible") === "true"
  await updateCountries((countries) =>
    countries.map((country) => (country.id === id ? { ...country, visible } : country)),
  )
  revalidateCountryViews()
}
