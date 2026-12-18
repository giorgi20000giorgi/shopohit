"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { setAccountForwarder, setCustomerPhone } from "@/lib/auth/customers"
import { visibleCountries } from "@/lib/countries/resolve"
import { readCountries } from "@/lib/countries/store"

export type AccountSaveState = {
  ok: boolean
  error: "auth" | "phone" | "forwarder" | "room" | null
}

async function signedInCustomerId() {
  const session = await auth()
  if (session?.blocked) return ""
  return typeof session?.customerId === "string" ? session.customerId : ""
}

export async function saveAccountPhone(_state: AccountSaveState, formData: FormData): Promise<AccountSaveState> {
  const id = await signedInCustomerId()
  if (!id) return { ok: false, error: "auth" }
  const phone = String(formData.get("phone") ?? "")
  const saved = await setCustomerPhone(id, phone)
  if (!saved) return { ok: false, error: "phone" }
  revalidatePath("/account")
  return { ok: true, error: null }
}

export async function saveAccountForwarder(_state: AccountSaveState, formData: FormData): Promise<AccountSaveState> {
  const id = await signedInCustomerId()
  if (!id) return { ok: false, error: "auth" }
  const forwarderId = String(formData.get("forwarderId") ?? "").trim()
  const roomId = String(formData.get("roomId") ?? "").trim()
  if (!/^[A-Za-z0-9-]{2,40}$/.test(roomId)) return { ok: false, error: "room" }
  const countries = visibleCountries(await readCountries())
  const known = countries.some((country) => country.forwarders.some((forwarder) => forwarder.id === forwarderId))
  if (!known) return { ok: false, error: "forwarder" }
  const saved = await setAccountForwarder(id, forwarderId, roomId)
  if (!saved) return { ok: false, error: "forwarder" }
  revalidatePath("/account")
  return { ok: true, error: null }
}
