import { io } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { cardsForCustomer } from "@/lib/admin/access-store"
import { type AdminCardId } from "@/lib/admin/cards"
import { ADMIN_COOKIE, validSession } from "@/lib/admin/session"
import { listCustomers } from "@/lib/auth/customers"

export type AdminActor =
  | { role: "super" }
  | { role: "user"; id: string; name: string; cards: AdminCardId[] }

export function hasAdminCard(actor: AdminActor, card: AdminCardId) {
  return actor.role === "super" || actor.cards.includes(card)
}

export function adminStamp(actor: AdminActor) {
  if (actor.role === "super") return { id: "super", name: "მთავარი ადმინი" }
  return { id: actor.id, name: actor.name.slice(0, 120) || "მომხმარებელი" }
}

export async function readAdminActor(): Promise<AdminActor | null> {
  await io()
  const jar = await cookies()
  if (validSession(jar.get(ADMIN_COOKIE)?.value)) return { role: "super" }
  const session = await auth()
  const customerId = session?.blocked ? "" : session?.customerId ?? ""
  if (!customerId) return null
  const customers = await listCustomers()
  const customer = customers.find((item) => item.id === customerId)
  if (!customer || customer.blocked) return null
  const cards = await cardsForCustomer(customer.id)
  if (cards.length === 0) return null
  return { role: "user", id: customer.id, name: customer.name || customer.email || "მომხმარებელი", cards }
}

export async function requireAdmin(card?: AdminCardId) {
  const actor = await readAdminActor()
  if (!actor) {
    const session = await auth()
    if (session?.customerId && !session.blocked) redirect("/account")
    redirect("/admin/login")
  }
  if (card && !hasAdminCard(actor, card)) redirect("/admin")
  return actor
}

export async function requireSuperAdmin() {
  const actor = await requireAdmin()
  if (actor.role !== "super") redirect("/admin")
  return actor
}
