import type { PlaceRecord } from "@/lib/logistics/place"

export const PUBLIC_COUNTRY_COOKIE = "shopohit-country"
export const PUBLIC_LANG_COOKIE = "shopohit-lang"
export const ADMIN_COUNTRY_COOKIE = "shopohit-admin-country"

/** Shopper-facing copy on the checkout carrier card. The warehouse address stays off this set. */
export type ForwarderNote = {
  info: string
  warning: string
  registerUrl: string
  registerLabel: string
}

export type Forwarder = PlaceRecord & {
  id: string
} & ForwarderNote

export type Country = {
  id: string
  name: string
  code: string
  languageName: string
  languageCode: string
  visible: boolean
  currencyCode: string
  currencySymbol: string
  /** Units of this currency in 1 USD. USD itself is 1. */
  usdRate: number
  /** When the automatic rate service last wrote usdRate. */
  lastRateUpdated?: string
  forwarders: Forwarder[]
}

export type CountryInput = Omit<Country, "id" | "visible" | "forwarders">

/** Checkout stores the forwarder id plus the shopper's room. The warehouse address is copied onto the order. */
export type ForwarderRoom = {
  forwarderId: string
  roomId: string
}

export type ActionState = {
  ok: boolean
  error: string | null
}

export const initialActionState: ActionState = { ok: false, error: null }
