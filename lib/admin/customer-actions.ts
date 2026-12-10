"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/admin/guard"
import { deleteCustomer, setCustomerBlocked } from "@/lib/auth/customers"

export async function blockCustomer(id: string, blocked: boolean) {
  await requireAdmin()
  const ok = await setCustomerBlocked(id, blocked)
  if (ok) revalidatePath("/admin/users")
  return ok
}

export async function removeCustomer(id: string) {
  await requireAdmin()
  const ok = await deleteCustomer(id)
  if (ok) revalidatePath("/admin/users")
  return ok
}
