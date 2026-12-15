"use server"

import { revalidatePath } from "next/cache"
import { hasAdminCard, readAdminActor, requireAdmin } from "@/lib/admin/guard"
import {
  addHotSale,
  archiveHotSale,
  deleteHotSale,
  finishHotSale,
  hotSaleExpired,
  publicHotSaleItems,
  readHotSales,
  relaunchHotSale,
  startHotSale,
  stopHotSale,
} from "@/lib/hot-sales/store"

function refreshHotSales() {
  revalidatePath("/")
  revalidatePath("/hot-sales")
  revalidatePath("/admin/hot-sales")
}

export async function startHotSaleSession(hours: number) {
  await requireAdmin("hot-sales")
  const result = await startHotSale(hours)
  if (result.ok) refreshHotSales()
  return result
}

export async function stopHotSaleSession() {
  await requireAdmin("hot-sales")
  const result = await stopHotSale()
  refreshHotSales()
  return result
}

export async function createHotSaleItem(formData: FormData) {
  await requireAdmin("hot-sales")
  const photo = formData.get("photo")
  if (!(photo instanceof File)) return { ok: false as const, error: "photo" as const }
  const bytes = Buffer.from(await photo.arrayBuffer())
  const result = await addHotSale({
    name: String(formData.get("name") ?? ""),
    size: String(formData.get("size") ?? ""),
    storeCost: Number(formData.get("storeCost")),
    profit: Number(formData.get("profit")),
    roundUp: formData.get("roundUp") === "true",
    hours: Number(formData.get("hours")),
    photo: bytes,
    photoType: photo.type,
  })
  if (result.ok) refreshHotSales()
  return result
}

export async function relaunchHotSaleItem(input: { id: string; title: string; description: string; price: number; hours: number }) {
  await requireAdmin("hot-sales")
  const result = await relaunchHotSale(input)
  if (result.ok) refreshHotSales()
  return result
}

export async function finishHotSaleItem(id: string) {
  await requireAdmin("hot-sales")
  const result = await finishHotSale(id)
  if (result.ok) refreshHotSales()
  return result
}

export async function archiveHotSaleItem(id: string, archived: boolean) {
  await requireAdmin("hot-sales")
  const result = await archiveHotSale(id, archived)
  if (result.ok) refreshHotSales()
  return result
}

export async function removeHotSaleItem(id: string) {
  await requireAdmin("hot-sales")
  const result = await deleteHotSale(id)
  if (result.ok) refreshHotSales()
  return result
}

export async function hotSaleState() {
  const state = await readHotSales()
  const actor = await readAdminActor()
  if (actor && hasAdminCard(actor, "hot-sales")) {
    return {
      endsAt: state.endsAt,
      items: state.items.map((item) => ({
        ...item,
        stripeFee: Math.round((item.finalPrice * 0.054 + 0.3) * 100) / 100,
      })),
    }
  }
  return {
    items: publicHotSaleItems(state.items).map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description,
      image_url: item.image_url,
      price: item.price,
      status: item.sold ? "sold" : hotSaleExpired(item.expires_at) ? "ended" : "available",
      expires_at: item.expires_at,
      last_launched_at: item.last_launched_at,
      is_archived: item.is_archived,
    })),
  }
}
