import { readCountries, updateCountries } from "@/lib/countries/store"
import { applyBranchGeo, readBranches } from "@/lib/logistics/branches"
import { geocodeAddress } from "@/lib/logistics/osm"
import { formatPostalAddress } from "@/lib/logistics/place"

type GeoPatch = {
  addressKey: string
  latitude: number | null
  longitude: number | null
  placeId: string
}

export async function fillMissingCoordinates() {
  const branches = await readBranches()
  for (const branch of branches) {
    const needsPoint = branch.latitude === null || branch.longitude === null
    const needsPlace = branch.placeId === ""
    if (!needsPoint && !needsPlace) continue
    const geo = await geocodeAddress(branch.address, { rememberFailure: true })
    if (!geo) continue
    await applyBranchGeo(branch.id, formatPostalAddress(branch.address), geo)
  }

  const countries = await readCountries()
  const patches = new Map<string, GeoPatch>()
  for (const country of countries) {
    for (const forwarder of country.forwarders) {
      const needsPoint = forwarder.latitude === null || forwarder.longitude === null
      const needsPlace = forwarder.placeId === ""
      if (!needsPoint && !needsPlace) continue
      const geo = await geocodeAddress(forwarder.address, { rememberFailure: true })
      if (!geo) continue
      const latitude = needsPoint ? geo.latitude : forwarder.latitude
      const longitude = needsPoint ? geo.longitude : forwarder.longitude
      const placeId = needsPlace && geo.placeId ? geo.placeId : forwarder.placeId
      if (latitude === forwarder.latitude && longitude === forwarder.longitude && placeId === forwarder.placeId) continue
      patches.set(forwarder.id, {
        addressKey: formatPostalAddress(forwarder.address),
        latitude,
        longitude,
        placeId,
      })
    }
  }
  if (patches.size === 0) return
  await updateCountries((current) =>
    current.map((country) => ({
      ...country,
      forwarders: country.forwarders.map((forwarder) => {
        const patch = patches.get(forwarder.id)
        if (!patch || formatPostalAddress(forwarder.address) !== patch.addressKey) return forwarder
        if (
          forwarder.latitude === patch.latitude &&
          forwarder.longitude === patch.longitude &&
          forwarder.placeId === patch.placeId
        ) {
          return forwarder
        }
        return {
          ...forwarder,
          latitude: patch.latitude,
          longitude: patch.longitude,
          placeId: patch.placeId,
        }
      }),
    })),
  )
}
