"use server"

import { revalidatePath } from "next/cache"
import { clearCustomerAccess } from "@/lib/admin/access-store"
import { requireAdmin } from "@/lib/admin/guard"
import { deleteCustomer, setCustomerBlocked } from "@/lib/auth/customers"

export async function blockCustomer(id: string, blocked: boolean) {
  await requireAdmin("users")
  const ok = await setCustomerBlocked(id, blocked)
  if (ok) revalidatePath("/admin/users")
  return ok
}

export async function removeCustomer(id: string) {
  await requireAdmin("users")
  const ok = await deleteCustomer(id)
  if (ok) {
    await clearCustomerAccess(id)
    revalidatePath("/admin/users")
  }
  return ok
}
