export type AccountViewId = "orders" | "forwarders" | "saved" | "payments" | "profile" | "help"

export type AccountForwarder = {
  id: string
  name: string
  address: string
}

export type AccountProfile = {
  phone: string
  forwarderId: string
  roomId: string
}

const views: AccountViewId[] = ["orders", "forwarders", "saved", "payments", "profile", "help"]

export function isAccountView(value: string | undefined): value is AccountViewId {
  return typeof value === "string" && (views as string[]).includes(value)
}
