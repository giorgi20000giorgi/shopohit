import { formatPostalAddress, type PostalAddress } from "@/lib/logistics/place"

const failedQueries = new Set<string>()
const nominatim = "https://nominatim.openstreetmap.org/search"
const osrm = "https://router.project-osrm.org/route/v1/driving"
const userAgent = "SHOPOHIT/1.0 (store logistics map)"

export type GeoPoint = {
  latitude: number
  longitude: number
  placeId: string
}

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function queue(gapMs: number) {
  let tail = Promise.resolve()
  return function paced<T>(work: () => Promise<T>) {
    const run = tail.then(work, work)
    tail = run.then(
      () => delay(gapMs),
      () => delay(gapMs),
    )
    return run
  }
}

const paceGeocode = queue(1100)
const paceRoute = queue(1100)

function round6(value: number) {
  return Math.round(value * 1e6) / 1e6
}

function asNumber(value: unknown) {
  if (typeof value === "number") return value
  if (typeof value === "string" && value.trim()) return Number(value)
  return Number.NaN
}

function pointOf(latitude: unknown, longitude: unknown): { latitude: number; longitude: number } | null {
  const lat = asNumber(latitude)
  const lng = asNumber(longitude)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  return { latitude: round6(lat), longitude: round6(lng) }
}

function osmPlaceId(row: { osm_type?: unknown; osm_id?: unknown }) {
  const type = row.osm_type
  const id = row.osm_id
  if (type !== "node" && type !== "way" && type !== "relation") return ""
  if (typeof id !== "number" && typeof id !== "string") return ""
  const value = `${type}:${id}`
  return /^[A-Za-z0-9:_-]{1,200}$/.test(value) ? value : ""
}

async function nominatimPoint(query: string, country: string): Promise<GeoPoint | null> {
  const url = new URL(nominatim)
  url.searchParams.set("format", "jsonv2")
  url.searchParams.set("limit", "1")
  url.searchParams.set("q", query)
  if (/^[A-Z]{2}$/.test(country)) url.searchParams.set("countrycodes", country.toLowerCase())
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: {
      Accept: "application/json",
      "Accept-Language": "en",
      "User-Agent": userAgent,
    },
  })
  if (!response.ok) return null
  const body: unknown = await response.json()
  const first = Array.isArray(body) ? body[0] : null
  if (!first || typeof first !== "object") return null
  const row = first as { lat?: unknown; lon?: unknown; osm_type?: unknown; osm_id?: unknown }
  const point = pointOf(row.lat, row.lon)
  if (!point) return null
  return { ...point, placeId: osmPlaceId(row) }
}

export async function geocodeAddress(address: PostalAddress, options?: { rememberFailure?: boolean }): Promise<GeoPoint | null> {
  const query = formatPostalAddress(address)
  if (!query) return null
  if (options?.rememberFailure && failedQueries.has(query)) return null
  const withoutLine2 = address.addressLine2 ? formatPostalAddress({ ...address, addressLine2: "" }) : ""
  const queries = withoutLine2 && withoutLine2 !== query ? [query, withoutLine2] : [query]
  try {
    for (const candidate of queries) {
      const point = await paceGeocode(() => nominatimPoint(candidate, address.country))
      if (point) return point
    }
    if (options?.rememberFailure) failedQueries.add(query)
    return null
  } catch {
    if (options?.rememberFailure) failedQueries.add(query)
    return null
  }
}

export async function locatePlace<T extends { address: PostalAddress; latitude: number | null; longitude: number | null; placeId: string }>(place: T): Promise<T> {
  const geo = await geocodeAddress(place.address)
  if (!geo) return place
  const hasPoint = place.latitude !== null && place.longitude !== null
  return {
    ...place,
    latitude: hasPoint ? place.latitude : geo.latitude,
    longitude: hasPoint ? place.longitude : geo.longitude,
    placeId: place.placeId || geo.placeId,
  }
}

export async function drivingMiles(
  origin: { latitude: number; longitude: number },
  destination: { latitude: number; longitude: number },
): Promise<number | null> {
  try {
    return await paceRoute(async () => {
      const path = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`
      const url = new URL(`${osrm}/${path}`)
      url.searchParams.set("overview", "false")
      const response = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
        headers: { Accept: "application/json", "User-Agent": userAgent },
      })
      if (!response.ok) return null
      const body: unknown = await response.json()
      if (!body || typeof body !== "object" || (body as { code?: unknown }).code !== "Ok") return null
      const routes = (body as { routes?: unknown }).routes
      const route = Array.isArray(routes) ? routes[0] : null
      const meters = route && typeof route === "object" ? (route as { distance?: unknown }).distance : null
      if (typeof meters !== "number" || !Number.isFinite(meters) || meters < 0) return null
      return Math.round((meters / 1609.344) * 100) / 100
    })
  } catch {
    return null
  }
}

export function mileageAmount(miles: number) {
  return Math.round(miles * 76) / 100
}
