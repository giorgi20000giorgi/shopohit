"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/admin/guard"
import { readPlaceInput } from "@/lib/logistics/place"
import { updateBranch } from "@/lib/logistics/branches"
import type { ActionState } from "@/lib/countries/types"

export async function saveBranch(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = String(formData.get("id") ?? "")
  const parsed = readPlaceInput(formData)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const saved = await updateBranch(id, parsed.data)
  if (!saved) return { ok: false, error: "ფილიალი ვერ მოიძებნა." }
  revalidatePath("/admin/branches")
  return { ok: true, error: null }
}
