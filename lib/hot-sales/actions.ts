"use server"

import { requireAdmin } from "@/lib/admin/guard"
import { addHotSale, deleteHotSale, readHotSales, sellHotSale, startHotSale, stopHotSale } from "@/lib/hot-sales/store"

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
  return sellHotSale(id)
}

export async function hotSaleState() {
  return readHotSales()
}
