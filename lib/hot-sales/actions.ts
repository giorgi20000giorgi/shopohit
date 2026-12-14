"use server"

import { hasAdminCard, readAdminActor, requireAdmin } from "@/lib/admin/guard"
import { addHotSale, claimHotSale, deleteHotSale, hotSaleActive, readHotSales, startHotSale, stopHotSale } from "@/lib/hot-sales/store"

export async function startHotSaleSession(hours: number) {
  await requireAdmin("hot-sales")
  return startHotSale(hours)
}

export async function stopHotSaleSession() {
  await requireAdmin("hot-sales")
  return stopHotSale()
}

export async function createHotSaleItem(formData: FormData) {
  await requireAdmin("hot-sales")
  const photo = formData.get("photo")
  if (!(photo instanceof File)) return { ok: false as const, error: "photo" as const }
  const bytes = Buffer.from(await photo.arrayBuffer())
  return addHotSale({
    name: String(formData.get("name") ?? ""),
    size: String(formData.get("size") ?? ""),
    storeCost: Number(formData.get("storeCost")),
    profit: Number(formData.get("profit")),
    roundUp: formData.get("roundUp") === "true",
    photo: bytes,
    photoType: photo.type,
  })
}

export async function removeHotSaleItem(id: string) {
  await requireAdmin("hot-sales")
  return deleteHotSale(id)
}

export async function buyHotSaleItem(id: string) {
  const state = await readHotSales()
  if (!hotSaleActive(state.endsAt)) return { ok: false as const, error: "closed" as const }
  return claimHotSale(id)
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
    items: state.items.map((item) => ({
      id: item.id,
      title: item.name,
      size: item.size,
      image: item.photo,
      finalPrice: item.finalPrice,
      status: item.sold ? "sold" : "available",
      expiresAt: state.endsAt,
    })),
  }
}
