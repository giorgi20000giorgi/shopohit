import type { Country, Forwarder, ForwarderRoom } from "@/lib/countries/types"

export type CheckoutForwarder = Forwarder & {
  countryId: string
  countryCode: string
  countryName: string
}

/** English shows every warehouse. Any other language shows only that country's list. */
export function forwardersForCheckout(
  countries: Country[],
  country: Pick<Country, "id" | "languageCode">,
): CheckoutForwarder[] {
  const list = country.languageCode === "en" ? countries : countries.filter((item) => item.id === country.id)
  return list.flatMap((item) =>
    item.forwarders.map((forwarder) => ({
      ...forwarder,
      countryId: item.id,
      countryCode: item.code,
      countryName: item.name,
    })),
  )
}

/** The address is the one saved in admin. The shopper only supplies a room id. */
export function lockedWarehouse(countries: Country[], choice: ForwarderRoom) {
  const roomId = choice.roomId.trim()
  if (!roomId || roomId.length > 40) return null
  for (const country of countries) {
    const forwarder = country.forwarders.find((item) => item.id === choice.forwarderId)
    if (!forwarder) continue
    return {
      id: forwarder.id,
      name: forwarder.name,
      address: forwarder.address,
      latitude: forwarder.latitude,
      longitude: forwarder.longitude,
      placeId: forwarder.placeId,
      roomId,
    }
  }
  return null
}
