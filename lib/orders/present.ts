import { formatPostalAddress } from "@/lib/logistics/place"
import { orderProgress, type OrderProgress } from "@/lib/orders/status"
import type { Order } from "@/lib/orders/types"

export type MapLine = {
  brand: string
  name: string
  qty: number
  color: string
  optionLabel: string
}

export type MapOrder = {
  id: string
  roomId: string
  progress: "paid" | "processing" | "in_transit"
  atPackingStation: boolean
  lines: MapLine[]
  pickupId: string
  pickupName: string
  pickupAddress: string
  pickupLat: number | null
  pickupLng: number | null
  dropoffId: string
  dropoffName: string
  dropoffAddress: string
  dropoffLat: number | null
  dropoffLng: number | null
}

export type AccountOrder = {
  id: string
  createdAt: string
  progress: OrderProgress
  roomId: string
  dropoffId: string
  dropoffName: string
  dropoffAddress: string
  total: number
  lines: MapLine[]
  deliveryPhoto: string | null
}

function linesOf(order: Order): MapLine[] {
  return order.lines.map((line) => ({
    brand: line.brand,
    name: line.name,
    qty: line.qty,
    color: line.color,
    optionLabel: line.optionLabel,
  }))
}

export function toMapOrder(order: Order): MapOrder | null {
  const progress = orderProgress(order)
  if (progress === "delivered") return null
  const onStore = progress === "paid" || progress === "processing"
  const latitude = onStore ? order.pickup.latitude : order.dropoff.latitude
  const longitude = onStore ? order.pickup.longitude : order.dropoff.longitude
  if (latitude === null || longitude === null) return null
  return {
    id: order.id,
    roomId: order.roomId,
    progress,
    atPackingStation: order.atPackingStation === true,
    lines: linesOf(order),
    pickupId: order.pickup.id,
    pickupName: order.pickup.name,
    pickupAddress: formatPostalAddress(order.pickup.address),
    pickupLat: order.pickup.latitude,
    pickupLng: order.pickup.longitude,
    dropoffId: order.dropoff.id,
    dropoffName: order.dropoff.name,
    dropoffAddress: formatPostalAddress(order.dropoff.address),
    dropoffLat: order.dropoff.latitude,
    dropoffLng: order.dropoff.longitude,
  }
}

export function toAccountOrder(order: Order): AccountOrder {
  return {
    id: order.id,
    createdAt: order.createdAt,
    progress: orderProgress(order),
    roomId: order.roomId,
    dropoffId: order.dropoff.id,
    dropoffName: order.dropoff.name,
    dropoffAddress: formatPostalAddress(order.dropoff.address),
    total: order.total,
    lines: linesOf(order),
    deliveryPhoto: order.deliveryPhoto ?? null,
  }
}
