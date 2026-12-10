export type PostalAddress = {
  street: string
  addressLine2: string
  city: string
  state: string
  zipCode: string
  country: string
}

export type PlaceRecord = {
  name: string
  address: PostalAddress
  latitude: number | null
  longitude: number | null
  placeId: string
}

export const emptyAddress = (): PostalAddress => ({
  street: "",
  addressLine2: "",
  city: "",
  state: "",
  zipCode: "",
  country: "",
})

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : ""
}

export function parsePostalAddress(value: unknown): PostalAddress {
  if (typeof value === "string") {
    return { ...emptyAddress(), street: clip(value, 500) }
  }
  if (!value || typeof value !== "object") return emptyAddress()
  const row = value as Record<string, unknown>
  return {
    street: clip(row.street, 120),
    addressLine2: clip(row.addressLine2, 120),
    city: clip(row.city, 80),
    state: clip(row.state, 20).toUpperCase(),
    zipCode: clip(row.zipCode, 12).toUpperCase(),
    country: clip(row.country, 2).toUpperCase(),
  }
}

function parseCoord(value: unknown, min: number, max: number) {
  if (value === null || value === undefined || value === "") return null
  const number = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(number) || number < min || number > max) return null
  return number
}

export function parseGeo(value: unknown): { latitude: number | null; longitude: number | null; placeId: string } {
  const row = value && typeof value === "object" ? (value as Record<string, unknown>) : {}
  const latitude = parseCoord(row.latitude, -90, 90)
  const longitude = parseCoord(row.longitude, -180, 180)
  const placeId = clip(row.placeId, 200)
  return {
    latitude: latitude !== null && longitude !== null ? latitude : null,
    longitude: latitude !== null && longitude !== null ? longitude : null,
    placeId: /^[A-Za-z0-9:_-]{1,200}$/.test(placeId) ? placeId : "",
  }
}

export function formatPostalAddress(address: PostalAddress) {
  const region = [address.state, address.zipCode].filter(Boolean).join(" ")
  return [address.street, address.addressLine2, address.city, region, address.country].filter(Boolean).join(", ")
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim()
}

function coordField(raw: string, min: number, max: number): number | null | "bad" {
  const value = raw.trim().replace(",", ".")
  if (!value) return null
  const number = Number(value)
  if (!Number.isFinite(number) || number < min || number > max) return "bad"
  return number
}

export function readPlaceInput(formData: FormData): { data: PlaceRecord } | { error: string } {
  const name = text(formData, "name")
  const address: PostalAddress = {
    street: text(formData, "street"),
    addressLine2: text(formData, "addressLine2"),
    city: text(formData, "city"),
    state: text(formData, "state").toUpperCase(),
    zipCode: text(formData, "zipCode").toUpperCase(),
    country: text(formData, "country").toUpperCase(),
  }
  const latitude = coordField(text(formData, "latitude"), -90, 90)
  const longitude = coordField(text(formData, "longitude"), -180, 180)
  const placeId = text(formData, "placeId")

  if (!name) return { error: "სახელი ჩაწერე." }
  if (name.length > 80) return { error: "სახელი ძალიან გრძელია." }
  if (!address.street || address.street.length > 120) return { error: "ქუჩა ჩაწერე, მაქსიმუმ 120 სიმბოლო." }
  if (address.addressLine2.length > 120) return { error: "მისამართის მეორე ხაზი ძალიან გრძელია." }
  if (!address.city || address.city.length > 80) return { error: "ქალაქი ჩაწერე." }
  if (!/^[A-Z0-9 .'-]{1,20}$/.test(address.state)) return { error: "შტატი ჩაწერე, მაგალითად DE." }
  if (!/^[A-Z0-9 -]{2,12}$/.test(address.zipCode)) return { error: "ZIP კოდი ჩაწერე, მაგალითად 19702." }
  if (!/^[A-Z]{2}$/.test(address.country)) return { error: "ქვეყნის კოდი უნდა იყოს 2 ასო, მაგალითად US." }
  if (latitude === "bad" || longitude === "bad") return { error: "კოორდინატი რიცხვი უნდა იყოს. განედი −90-დან 90-მდე, გრძედი −180-დან 180-მდე." }
  if ((latitude === null) !== (longitude === null)) return { error: "განედი და გრძედი ერთად ჩაწერე, ან ორივე ცარიელი დატოვე." }
  if (placeId && !/^[A-Za-z0-9:_-]{1,200}$/.test(placeId)) return { error: "Place ID მხოლოდ ლათინურ ასოებს, ციფრებს და ხაზებს იღებს." }

  return {
    data: {
      name,
      address,
      latitude,
      longitude,
      placeId,
    },
  }
}
