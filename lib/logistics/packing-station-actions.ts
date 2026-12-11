"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/admin/guard"
import { writePackingStation } from "@/lib/logistics/packing-station"
import { readPlaceInput } from "@/lib/logistics/place"
import type { ActionState } from "@/lib/countries/types"

export async function savePackingStation(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin("map")
  const parsed = readPlaceInput(formData)
  if ("error" in parsed) return { ok: false, error: parsed.error }
  if (parsed.data.latitude === null || parsed.data.longitude === null) {
    return { ok: false, error: "განედი და გრძედი ჩაწერე." }
  }
  await writePackingStation(parsed.data)
  revalidatePath("/admin/map")
  return { ok: true, error: null }
}
