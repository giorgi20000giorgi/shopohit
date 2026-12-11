"use server"

import { revalidatePath } from "next/cache"
import { saveCustomerAccess } from "@/lib/admin/access-store"
import { isAdminCard } from "@/lib/admin/cards"
import { readAdminActor } from "@/lib/admin/guard"
import { listCustomers } from "@/lib/auth/customers"

export async function saveAdminAccess(customerId: string, cards: string[]) {
  const actor = await readAdminActor()
  if (!actor || actor.role !== "super") return { ok: false as const, error: "უფლებებს მხოლოდ მთავარი ადმინი ცვლის." }
  const customers = await listCustomers()
  if (!customers.some((customer) => customer.id === customerId)) {
    return { ok: false as const, error: "მომხმარებელი ვერ მოიძებნა." }
  }
  const clean = cards.filter(isAdminCard)
  const saved = await saveCustomerAccess(customerId, clean)
  if (!saved) return { ok: false as const, error: "უფლება ვერ შეინახა." }
  revalidatePath("/admin/users")
  revalidatePath("/admin")
  return { ok: true as const, error: null }
}
