import type { Order } from "@/lib/orders/types"

export type OrderProgress = "paid" | NonNullable<Order["status"]>

export function orderProgress(order: Pick<Order, "status">): OrderProgress {
  return order.status ?? "paid"
}

export function orderStatusKa(progress: OrderProgress) {
  if (progress === "processing") return "მუშავდება"
  if (progress === "in_transit") return "გზაშია"
  if (progress === "delivered") return "მიტანილია"
  return "გადახდილია"
}

export function parseStoredStatus(value: unknown): Order["status"] {
  if (value === "processing" || value === "in_transit" || value === "delivered") return value
  return undefined
}
