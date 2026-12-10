"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { getCustomerContact, setCustomerPhone } from "@/lib/auth/customers"
import { forwardersForCheckout } from "@/lib/countries/forwarders"
import { getPublicContext } from "@/lib/countries/context"
import { branchForSource, readBranches } from "@/lib/logistics/branches"
import { placeOrder } from "@/lib/orders/store"
import type { OrderLine } from "@/lib/orders/types"
import { readStoredProducts } from "@/lib/products/store"

export type CheckoutError = "auth" | "contact" | "phone" | "room" | "forwarder" | "empty" | "pickup" | "save"

export type CheckoutLineInput = {
  productId: string
  qty: number
  color: string
  optionLabel: string
}

function text(value: string, max: number) {
  return value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, max)
}

function phoneOrEmpty(value: string) {
  const phone = value.replace(/[^\d+\-() ]/g, "").trim().slice(0, 20)
  if (!phone) return ""
  const digits = phone.replace(/\D/g, "")
  if (digits.length < 6 || digits.length > 15) return null
  return phone
}

export async function confirmCheckout(input: {
  firstName: string
  lastName: string
  email: string
  phone: string
  forwarderId: string
  roomId: string
  lines: CheckoutLineInput[]
}): Promise<{ ok: true; orderIds: string[] } | { ok: false; error: CheckoutError }> {
  const session = await auth()
  const customerId = session?.customerId ?? ""
  if (!customerId || session?.blocked) return { ok: false, error: "auth" }

  const firstName = text(input.firstName, 80)
  const lastName = text(input.lastName, 80)
  const email = text(input.email, 200).toLowerCase()
  const phone = phoneOrEmpty(input.phone)
  const roomId = text(input.roomId, 40)
  if (firstName.length < 1 || lastName.length < 1 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "contact" }
  }
  if (phone === null) return { ok: false, error: "phone" }
  if (!/^[A-Za-z0-9-]{2,40}$/.test(roomId)) return { ok: false, error: "room" }
  if (!Array.isArray(input.lines) || input.lines.length === 0 || input.lines.length > 30) {
    return { ok: false, error: "empty" }
  }

  const [context, branches, products] = await Promise.all([getPublicContext(), readBranches(), readStoredProducts()])
  const allowed = new Set(forwardersForCheckout(context.countries, context.country).map((item) => item.id))
  if (!allowed.has(input.forwarderId)) return { ok: false, error: "forwarder" }

  const byId = new Map(products.map((product) => [product.id, product]))
  const groups = new Map<string, OrderLine[]>()
  for (const raw of input.lines) {
    if (!raw || typeof raw.productId !== "string" || typeof raw.qty !== "number") return { ok: false, error: "empty" }
    if (!Number.isInteger(raw.qty) || raw.qty < 1 || raw.qty > 20) return { ok: false, error: "empty" }
    const product = byId.get(raw.productId)
    const branch = product ? branchForSource(branches, product.source) : null
    if (!product || !branch) return { ok: false, error: "pickup" }
    const line: OrderLine = {
      productId: product.id,
      name: product.name,
      brand: product.brand,
      qty: raw.qty,
      price: product.priceUsd,
      color: text(typeof raw.color === "string" ? raw.color : "", 80),
      optionLabel: text(typeof raw.optionLabel === "string" ? raw.optionLabel : "", 80),
    }
    groups.set(branch.id, [...(groups.get(branch.id) ?? []), line])
  }

  const orderIds: string[] = []
  for (const [branchId, lines] of groups) {
    const placed = await placeOrder({
      customerId,
      branchId,
      forwarderId: input.forwarderId,
      roomId,
      contact: { firstName, lastName, email, phone },
      lines,
    })
    if (!placed.ok) return { ok: false, error: "save" }
    orderIds.push(placed.order.id)
  }

  if (phone) await setCustomerPhone(customerId, phone)
  revalidatePath("/admin/orders")
  return { ok: true, orderIds }
}

export async function checkoutContact() {
  const session = await auth()
  const customerId = session?.blocked ? "" : session?.customerId ?? ""
  if (!customerId) return null
  const saved = await getCustomerContact(customerId)
  const name = saved?.name || session?.user?.name || ""
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return {
    firstName: parts.length > 1 ? parts.slice(0, -1).join(" ") : parts[0] ?? "",
    lastName: parts.length > 1 ? parts[parts.length - 1] : "",
    email: saved?.email || session?.user?.email || "",
    phone: saved?.phone || "",
  }
}
