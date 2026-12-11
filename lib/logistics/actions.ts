"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/admin/guard"
import { addBranch, branchIdentity, updateBranch } from "@/lib/logistics/branches"
import { locatePlace } from "@/lib/logistics/osm"
import { readPlaceInput } from "@/lib/logistics/place"
import type { ActionState } from "@/lib/countries/types"

function identityFromForm(formData: FormData) {
  return branchIdentity(String(formData.get("store") ?? ""), String(formData.get("storeCode") ?? ""))
}

export async function saveBranch(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin("branches")
  const id = String(formData.get("id") ?? "").trim()
  const identity = identityFromForm(formData)
  if ("error" in identity) return { ok: false, error: identity.error }
  const parsed = readPlaceInput(formData)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const located = await locatePlace(parsed.data)
  const saved = await updateBranch(id, { ...located, ...identity })
  if (!saved.ok) return { ok: false, error: saved.error }
  revalidatePath("/admin/branches")
  return { ok: true, error: null }
}

export async function createBranch(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin("branches")
  const identity = identityFromForm(formData)
  if ("error" in identity) return { ok: false, error: identity.error }
  const parsed = readPlaceInput(formData)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  const located = await locatePlace(parsed.data)
  const saved = await addBranch({ ...located, ...identity })
  if (!saved.ok) return { ok: false, error: saved.error }
  revalidatePath("/admin/branches")
  return { ok: true, error: null }
}
