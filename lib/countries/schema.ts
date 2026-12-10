import type { CountryInput } from "@/lib/countries/types"
import { readPlaceInput } from "@/lib/logistics/place"

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim()
}

function parseRate(value: string) {
  const rate = Number(value.trim().replace(",", "."))
  if (!Number.isFinite(rate) || rate <= 0) return null
  return rate
}

export function readCountryInput(formData: FormData): { data: CountryInput } | { error: string } {
  const name = text(formData, "name")
  const code = text(formData, "code").toUpperCase()
  const languageName = text(formData, "languageName")
  const languageCode = text(formData, "languageCode").toLowerCase()
  const currencyCode = text(formData, "currencyCode").toUpperCase()
  const currencySymbol = text(formData, "currencySymbol")
  const usdRate = parseRate(text(formData, "usdRate"))

  if (!name || !languageName || !currencySymbol) return { error: "შეავსეთ ყველა ველი." }
  if (name.length > 80 || languageName.length > 80) return { error: "სახელი ძალიან გრძელია." }
  if (!/^[A-Z]{2}$/.test(code)) {
    return { error: "ქვეყნის კოდი უნდა იყოს 2 ლათინური ასო, მაგალითად GE." }
  }
  if (!/^[a-z]{2,8}$/.test(languageCode)) {
    return { error: "ენის კოდი უნდა იყოს 2–8 ლათინური ასო, მაგალითად ka." }
  }
  if (!/^[A-Z]{3}$/.test(currencyCode)) {
    return { error: "ვალუტის კოდი უნდა იყოს 3 ლათინური ასო, მაგალითად GEL." }
  }
  if (currencySymbol.length > 4) return { error: "ვალუტის სიმბოლო ძალიან გრძელია." }
  if (usdRate === null) return { error: "კურსი უნდა იყოს დადებითი რიცხვი. მაგალითად 2.70." }

  return {
    data: { name, code, languageName, languageCode, currencyCode, currencySymbol, usdRate },
  }
}

function clipNote(value: string, max: number) {
  return value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max)
}

export function readForwarderInput(formData: FormData) {
  const place = readPlaceInput(formData)
  if ("error" in place) return place
  const info = clipNote(text(formData, "info"), 400)
  const warning = clipNote(text(formData, "warning"), 400)
  const registerLabel = clipNote(text(formData, "registerLabel"), 80)
  const registerUrl = text(formData, "registerUrl")
  if (registerUrl.length > 300) return { error: "რეგისტრაციის ლინკი ძალიან გრძელია." }
  if (registerUrl && !/^https:\/\/[^\s]+$/.test(registerUrl)) {
    return { error: "რეგისტრაციის ლინკი https-ით უნდა იწყებოდეს." }
  }
  return { data: { ...place.data, info, warning, registerUrl, registerLabel } }
}

export function duplicateCountryError(
  countries: { id: string; code: string; languageCode: string }[],
  input: CountryInput,
  selfId?: string,
) {
  const others = countries.filter((country) => country.id !== selfId)
  if (others.some((country) => country.code === input.code)) {
    return "ეს ქვეყნის კოდი უკვე დამატებულია."
  }
  if (others.some((country) => country.languageCode === input.languageCode)) {
    return "ეს ენის კოდი უკვე მიბმულია სხვა ქვეყანაზე."
  }
  return null
}
