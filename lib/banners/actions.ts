"use server"

import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/admin/guard"
import { addBanner, deleteBanner, moveBanner, setBannerActive, updateBannerText } from "@/lib/banners/store"

function refresh() {
  revalidatePath("/")
  revalidatePath("/admin/banners")
}

export async function createBanner(formData: FormData) {
  await requireAdmin("banners")
  const photo = formData.get("file")
  if (!(photo instanceof File) || photo.size === 0) return { ok: false as const, error: "file" as const }
  const result = await addBanner({
    name: formData.get("name"),
    title: formData.get("title"),
    subtitle: formData.get("subtitle"),
    button: formData.get("button"),
    titleColor: formData.get("titleColor"),
    titlePlace: formData.get("titlePlace"),
    titleSize: formData.get("titleSize"),
    subtitleColor: formData.get("subtitleColor"),
    subtitlePlace: formData.get("subtitlePlace"),
    subtitleSize: formData.get("subtitleSize"),
    buttonColor: formData.get("buttonColor"),
    buttonBg: formData.get("buttonBg"),
    buttonPlace: formData.get("buttonPlace"),
    buttonSize: formData.get("buttonSize"),
    href: formData.get("href"),
    bytes: Buffer.from(await photo.arrayBuffer()),
    type: photo.type,
  })
  if (result.ok) refresh()
  return result
}

export async function saveBannerText(id: string, input: { name: string; title: string; subtitle: string; button: string; titleColor: string; titlePlace: string; titleSize: number; subtitleColor: string; subtitlePlace: string; subtitleSize: number; buttonColor: string; buttonBg: string; buttonPlace: string; buttonSize: number; href: string }) {
  await requireAdmin("banners")
  const result = await updateBannerText(id, input)
  if (result.ok) refresh()
  return result
}

export async function toggleBanner(id: string, active: boolean) {
  await requireAdmin("banners")
  const result = await setBannerActive(id, active)
  if (result.ok) refresh()
  return result
}

export async function shiftBanner(id: string, direction: "up" | "down") {
  await requireAdmin("banners")
  const result = await moveBanner(id, direction)
  if (result.ok) refresh()
  return result
}

export async function removeBanner(id: string) {
  await requireAdmin("banners")
  const result = await deleteBanner(id)
  if (result.ok) refresh()
  return result
}
