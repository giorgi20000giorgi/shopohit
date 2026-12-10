import type { PostalAddress } from "@/lib/logistics/place"

/** Frozen stop. Later edits to the branch or warehouse do not move a placed order. */
export type RouteStop = {
  id: string
  name: string
  address: PostalAddress
  latitude: number | null
  longitude: number | null
  placeId: string
}

export type Order = {
  id: string
  createdAt: string
  customerId: string
  roomId: string
  pickup: RouteStop
  dropoff: RouteStop
}
