"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/admin/guard"
import { categories } from "@/lib/data"
import { priceRuleKey, rulesFromDrafts, type PriceRuleDraft } from "@/lib/products/price-adjust"
import { writePriceRules } from "@/lib/products/price-rules-store"

export async function savePriceRules(drafts: PriceRuleDraft[]) {
  await requireAdmin("prices")
  const allowed = new Set<string>()
  for (const category of categories) {
    allowed.add(category.slug)
    for (const sub of category.subcategories) allowed.add(priceRuleKey(category.slug, sub.slug))
  }
  const parsed = rulesFromDrafts(drafts, allowed)
  if (!parsed.ok) return parsed
  await writePriceRules(parsed.rules)
  revalidatePath("/", "layout")
  revalidatePath("/admin", "layout")
  return { ok: true as const }
}
