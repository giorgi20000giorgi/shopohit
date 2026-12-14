"use server"

import { revalidatePath } from "next/cache"
import { clearCustomerAccess, saveCustomerAccess } from "@/lib/admin/access-store"
import { isAdminCard } from "@/lib/admin/cards"
import { readAdminActor } from "@/lib/admin/guard"
import { findCustomerByEmail, listCustomers, registerEmailCustomer } from "@/lib/auth/customers"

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

export async function addStaffAdmin(input: { name: string; email: string; password: string; cards: string[] }) {
  const actor = await readAdminActor()
  if (!actor || actor.role !== "super") return { ok: false as const, error: "თანამშრომელს მხოლოდ მთავარი ადმინი ამატებს." }
  const cards = input.cards.filter(isAdminCard)
  if (cards.length === 0) return { ok: false as const, error: "მონიშნე მინიმუმ ერთი ბარათი." }

  let customer = await findCustomerByEmail(input.email)
  if (!customer) {
    const created = await registerEmailCustomer({
      name: input.name,
      email: input.email,
      password: input.password,
    })
    if (created === "invalid") return { ok: false as const, error: "სახელი ან ელფოსტა არასწორია." }
    if (created === "weak") return { ok: false as const, error: "პაროლი უნდა იყოს მინიმუმ 8 სიმბოლო." }
    customer = await findCustomerByEmail(input.email)
  }
  if (!customer) return { ok: false as const, error: "მომხმარებელი ვერ შეიქმნა." }
  if (customer.blocked) return { ok: false as const, error: "ეს ანგარიში დაბლოკილია." }
  return saveAdminAccess(customer.id, cards)
}

export async function revokeAdminAccess(customerId: string) {
  const actor = await readAdminActor()
  if (!actor || actor.role !== "super") return { ok: false as const, error: "წვდომას მხოლოდ მთავარი ადმინი აუქმებს." }
  const customers = await listCustomers()
  if (!customers.some((customer) => customer.id === customerId)) {
    return { ok: false as const, error: "მომხმარებელი ვერ მოიძებნა." }
  }
  await clearCustomerAccess(customerId)
  revalidatePath("/admin/users")
  revalidatePath("/admin")
  return { ok: true as const, error: null }
}
