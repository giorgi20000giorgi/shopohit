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

export type OrderContact = {
  firstName: string
  lastName: string
  email: string
  phone: string
}

export type OrderLine = {
  productId: string
  name: string
  brand: string
  qty: number
  price: number
  /** Store price copied at checkout. Finance uses it after the catalog changes. */
  storeCost?: number
  color: string
  optionLabel: string
  /** Original store page, copied at checkout so it survives catalog deletion. */
  sourceUrl?: string
  /** Small photo copied at checkout, or filled from the catalog for older orders. */
  image?: string
}

export type OrderActor = {
  id: string
  name: string
}

export type Order = {
  id: string
  createdAt: string
  customerId: string
  roomId: string
  contact: OrderContact
  lines: OrderLine[]
  total: number
  paymentIntentId?: string
  clientIp?: string
  userAgent?: string
  termsAcceptedAt?: string
  termsVersion?: string
  customerSignature?: string
  /** Missing status means the order is paid and waiting for pickup. */
  status?: "processing" | "in_transit" | "delivered"
  atPackingStation?: boolean
  deliveryPhoto?: string
  pickedUpBy?: OrderActor
  deliveredBy?: OrderActor
  pickup: RouteStop
  dropoff: RouteStop
}
